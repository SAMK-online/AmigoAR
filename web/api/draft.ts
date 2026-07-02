import type { VercelRequest, VercelResponse } from "@vercel/node"
import type Anthropic from "@anthropic-ai/sdk"
import { DRAFT_SYSTEM, MODEL, draftPrompt, getClient, hasKey, type DraftInvoice } from "./_lib/ai"

export const maxDuration = 30

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" })
    return
  }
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
    res.status(200).json({ body: text, source: `AI (${message.model})` })
  } catch (err) {
    console.error("draft error", err)
    res.status(502).json({ error: "generation_failed" })
  }
}
