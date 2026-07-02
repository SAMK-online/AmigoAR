import Anthropic from "@anthropic-ai/sdk"

export const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6"

export const hasKey = () => Boolean(process.env.ANTHROPIC_API_KEY)

// Construct lazily so the function still boots (template-only mode) with no key set.
let cachedClient: Anthropic | null = null
export function getClient(): Anthropic {
  if (!cachedClient) cachedClient = new Anthropic()
  return cachedClient
}

export const DRAFT_SYSTEM = `You are an accounts-receivable collections specialist writing on behalf of a
healthcare billing team. You draft concise, professional, review-ready dunning emails.

Rules:
- Preserve every invoice number, date, and dollar amount exactly as given.
- Match the requested tone precisely (friendly / firm / escalation).
- Never invent facts, patient/medical details, legal threats, or payment terms not provided.
- Output the email only: a "Subject:" line, a blank line, then the body. No preamble, no notes.`

export interface DraftInvoice {
  customer_name?: string
  contact_name?: string
  invoice_number?: string
  invoice_amount?: number
  due_date?: string
  days_overdue?: number
  aging_bucket?: string
  account_owner?: string
}

export function draftPrompt(invoice: DraftInvoice, tone: string): string {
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

export const BRIEFING_SYSTEM = `You are an accounts-receivable strategist advising a healthcare revenue-operations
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
