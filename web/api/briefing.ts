import type { VercelRequest, VercelResponse } from "@vercel/node"
import type Anthropic from "@anthropic-ai/sdk"
import { BRIEFING_SYSTEM, MODEL, getClient, hasKey } from "./_lib/ai"

export const maxDuration = 60

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" })
    return
  }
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
}
