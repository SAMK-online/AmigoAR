import "dotenv/config"
import express from "express"
import type Anthropic from "@anthropic-ai/sdk"
import {
  BRIEFING_SYSTEM,
  DRAFT_SYSTEM,
  MODEL,
  draftPrompt,
  getClient,
  hasKey,
  type DraftInvoice,
} from "../api/_lib/ai"

const PORT = Number(process.env.PORT ?? 8787)

const app = express()
app.use(express.json({ limit: "2mb" }))

/** Reports whether the AI layer is configured, so the UI can degrade gracefully. */
app.get("/api/health", (_req, res) => {
  res.json({ ai: hasKey(), model: MODEL })
})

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
