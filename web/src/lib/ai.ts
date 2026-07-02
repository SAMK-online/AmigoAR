import type { ArSummary, Invoice, RiskAccount } from "./types"

export type DraftTone = "friendly" | "firm" | "escalation"

export interface AiHealth {
  ai: boolean
  model: string
}

/** Probe whether the AI server is reachable and configured with an API key. */
export async function checkAiHealth(): Promise<AiHealth> {
  try {
    const res = await fetch("/api/health")
    if (!res.ok) return { ai: false, model: "" }
    return (await res.json()) as AiHealth
  } catch {
    return { ai: false, model: "" }
  }
}

export interface AiDraftResult {
  body: string
  source: string
}

/** Generate a single review-ready collections email with AI. Throws on failure. */
export async function generateAiDraft(
  invoice: Invoice,
  tone: DraftTone
): Promise<AiDraftResult> {
  const res = await fetch("/api/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tone,
      invoice: {
        customer_name: invoice.customer_name,
        contact_name: invoice.contact_name,
        invoice_number: invoice.invoice_number,
        invoice_amount: invoice.invoice_amount,
        due_date: invoice.due_date.toISOString().slice(0, 10),
        days_overdue: invoice.days_overdue,
        aging_bucket: invoice.aging_bucket,
        account_owner: invoice.account_owner,
      },
    }),
  })
  if (!res.ok) {
    const reason = res.status === 503 ? "AI is not configured on the server." : "AI draft failed."
    throw new Error(reason)
  }
  return (await res.json()) as AiDraftResult
}

export interface BriefingPayload {
  analysis_date: string
  summary: {
    total_outstanding: number
    overdue_amount: number
    overdue_count: number
    followup_today_count: number
    bucket_amounts: ArSummary["bucket_amounts"]
  }
  top_risk_accounts: RiskAccount[]
  follow_ups_due: Array<{
    customer_name: string
    invoice_number: string
    invoice_amount: number
    days_overdue: number
    priority: string
  }>
}

/**
 * Stream an AR strategist briefing from AI. Calls `onDelta` for each text
 * chunk. Resolves when the stream completes; rejects on transport/server error.
 */
export async function streamBriefing(
  payload: BriefingPayload,
  onDelta: (text: string) => void,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch("/api/briefing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  })
  if (!res.ok || !res.body) {
    throw new Error(res.status === 503 ? "AI is not configured on the server." : "Briefing failed.")
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    const frames = buffer.split("\n\n")
    buffer = frames.pop() ?? ""
    for (const frame of frames) {
      const lines = frame.split("\n")
      if (lines.some((l) => l.startsWith("event: error"))) {
        throw new Error("The AI briefing stream errored.")
      }
      const dataLine = lines.find((l) => l.startsWith("data: "))
      if (!dataLine) continue
      const raw = dataLine.slice("data: ".length)
      try {
        const text = JSON.parse(raw)
        if (typeof text === "string") onDelta(text)
      } catch {
        // Ignore non-text control frames (e.g. the done sentinel).
      }
    }
  }
}
