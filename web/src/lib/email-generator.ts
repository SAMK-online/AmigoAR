import type { Invoice } from "./types"

export interface EmailDraftResult {
  body: string
  source: string
}

function currency(value: number): string {
  if (Number.isNaN(value)) return "$0.00"
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function dateText(value: Date | null): string {
  if (!value) return ""
  return value.toISOString().slice(0, 10)
}

function firstName(fullName: string): string {
  const parts = String(fullName ?? "").trim().split(/\s+/).filter(Boolean)
  return parts.length ? parts[0] : "there"
}

/**
 * Deterministic, review-ready template draft. Mirrors the Streamlit prototype's
 * three tones. No external service required.
 */
export function generateTemplateDraft(invoice: Invoice): string {
  const draftType = invoice.draft_type
  if (draftType === "No draft needed") return "No draft needed"

  const first = firstName(invoice.contact_name || "there")
  const customer = invoice.customer_name || "your organization"
  const number = invoice.invoice_number || "the invoice"
  const amount = currency(invoice.invoice_amount)
  const due = dateText(invoice.due_date)
  const daysOverdue = Math.trunc(invoice.days_overdue || 0)
  const owner = invoice.account_owner || "Accounts Receivable"

  if (draftType === "Friendly reminder") {
    return (
      `Subject: Friendly reminder: Invoice ${number}\n\n` +
      `Hi ${first},\n\n` +
      `I hope you are doing well. Our records show invoice ${number} ` +
      `for ${amount}, due on ${due}, is ${daysOverdue} days past due.\n\n` +
      "Could you confirm payment timing or let us know if anything is needed " +
      "from our team to process this invoice?\n\n" +
      `Thank you,\n${owner}`
    )
  }

  if (draftType === "Firm reminder") {
    return (
      `Subject: Payment follow-up needed: Invoice ${number}\n\n` +
      `Hi ${first},\n\n` +
      `We are following up on invoice ${number} for ${amount}, originally ` +
      `due on ${due}. This balance is now ${daysOverdue} days overdue for ` +
      `${customer}.\n\n` +
      "Please prioritize payment or reply with the expected payment date. If " +
      "there is a billing issue, send the details so we can resolve it quickly.\n\n" +
      `Regards,\n${owner}`
    )
  }

  return (
    `Subject: Escalation: Overdue invoice ${number}\n\n` +
    `Hi ${first},\n\n` +
    `Invoice ${number} for ${amount} remains open for ${customer}. ` +
    `It was due on ${due} and is now ${daysOverdue} days overdue.\n\n` +
    "We need to align on immediate payment status, a confirmed payment date, or " +
    "a resolution path for any billing blocker. Please respond with an update " +
    "so our AR team can close the loop.\n\n" +
    `Regards,\n${owner}`
  )
}

export function generateEmailDraft(invoice: Invoice): EmailDraftResult {
  const template = generateTemplateDraft(invoice)
  if (template === "No draft needed") {
    return { body: template, source: "None" }
  }
  return { body: template, source: "Template" }
}
