import "dotenv/config"
import express from "express"
import Anthropic from "@anthropic-ai/sdk"

const PORT = Number(process.env.PORT ?? 8787)
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6"

const app = express()
app.use(express.json({ limit: "2mb" }))

const hasKey = () => Boolean(process.env.ANTHROPIC_API_KEY)

// Construct lazily so the server still boots (template-only mode) with no key set.
let cachedClient: Anthropic | null = null
function getClient(): Anthropic {
  if (!cachedClient) cachedClient = new Anthropic()
  return cachedClient
}

/** Reports whether the AI layer is configured, so the UI can degrade gracefully. */
app.get("/api/health", (_req, res) => {
  res.json({ ai: hasKey(), model: MODEL })
})

const DRAFT_SYSTEM = `You are an accounts-receivable collections specialist writing on behalf of a
healthcare billing team. You draft concise, professional, review-ready dunning emails.

Rules:
- Preserve every invoice number, date, and dollar amount exactly as given.
- Match the requested tone precisely (friendly / firm / escalation).
- Never invent facts, patient/medical details, legal threats, or payment terms not provided.
- Output the email only: a "Subject:" line, a blank line, then the body. No preamble, no notes.`

interface DraftInvoice {
  customer_name?: string
  contact_name?: string
  invoice_number?: string
  invoice_amount?: number
  due_date?: string
  days_overdue?: number
  aging_bucket?: string
  account_owner?: string
}

function draftPrompt(invoice: DraftInvoice, tone: string): string {
  return [
    `Write a ${tone} accounts-receivable follow-up email for this overdue healthcare invoice.`,
    "",
    `Customer: ${invoice.customer_name ?? ""}`,
    `Contact: ${invoice.contact_name ?? ""}`,
    `Invoice: ${invoice.invoice_number ?? ""}`,
    `Amount: $${Number(invoice.invoice_amount ?? 0).toFixed(2)}`,
    `Due date: ${invoice.due_date ?? ""}`,
    `Days overdue: ${invoice.days_overdue ?? 0}`,
    `Aging bucket: ${invoice.aging_bucket ?? ""}`,
    `Sign as: ${invoice.account_owner ?? "Accounts Receivable"}`,
  ].join("\n")
}

app.post("/api/draft", async (req, res) => {
  if (!hasKey()) {
    res.status(503).json({ error: "no_api_key" })
    return
  }
  const invoice: DraftInvoice = req.body?.invoice ?? {}
  const tone: string = String(req.body?.tone ?? "firm")
  try {
    const message = await getClient().messages.create({
      model: MODEL,
      max_tokens: 1024,
      output_config: { effort: "low" },
      system: DRAFT_SYSTEM,
      messages: [{ role: "user", content: draftPrompt(invoice, tone) }],
    } as Anthropic.MessageCreateParamsNonStreaming)
    const text = message.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim()
    res.json({ body: text, source: `AI (${message.model})` })
  } catch (err) {
    console.error("draft error", err)
    res.status(502).json({ error: "generation_failed" })
  }
})

const BRIEFING_SYSTEM = `You are an accounts-receivable strategist advising a healthcare revenue-operations
team. Given a portfolio snapshot, produce a short, decision-ready daily briefing.

Format with these markdown sections and nothing else:
## Situation
2-3 sentences on the overall AR position and biggest risks.
## Do first today
A numbered list (max 5) of specific, prioritized actions naming the customers and dollar
amounts that matter most. Each item is one sentence.
## Watch
1-2 sentences on emerging risk to monitor.

Be specific and quantitative. Never invent data beyond what is provided.`

app.post("/api/briefing", async (req, res) => {
  if (!hasKey()) {
    res.status(503).json({ error: "no_api_key" })
    return
  }

  res.setHeader("Content-Type", "text/event-stream")
  res.setHeader("Cache-Control", "no-cache, no-transform")
  res.setHeader("Connection", "keep-alive")
  res.flushHeaders?.()

  const payload = JSON.stringify(req.body ?? {}, null, 2)
  try {
    const stream = getClient().messages.stream({
      model: MODEL,
      max_tokens: 1400,
      output_config: { effort: "medium" },
      system: BRIEFING_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Here is today's AR portfolio snapshot as JSON:\n\n${payload}\n\nWrite the briefing.`,
        },
      ],
    } as Anthropic.MessageStreamParams)

    stream.on("text", (delta) => {
      res.write(`data: ${JSON.stringify(delta)}\n\n`)
    })
    await stream.finalMessage()
    res.write("event: done\ndata: {}\n\n")
    res.end()
  } catch (err) {
    console.error("briefing error", err)
    res.write(`event: error\ndata: ${JSON.stringify(String(err))}\n\n`)
    res.end()
  }
})

app.listen(PORT, () => {
  console.log(
    `AR Autopilot AI server on http://localhost:${PORT} — AI ${
      hasKey() ? "enabled" : "disabled (set ANTHROPIC_API_KEY)"
    }, model ${MODEL}`
  )
})
