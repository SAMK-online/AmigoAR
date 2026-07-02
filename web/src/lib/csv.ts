import Papa from "papaparse"
import type { Invoice } from "./types"

/** Parse CSV text into raw row objects with string values. */
export function parseCsv(text: string): Record<string, unknown>[] {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  })
  return result.data.filter(
    (row) => Object.values(row).some((v) => String(v ?? "").trim() !== "")
  )
}

const EXPORT_COLUMNS: Array<{ key: keyof Invoice | "email_draft" | "draft_source"; label: string }> =
  [
    { key: "customer_name", label: "customer_name" },
    { key: "contact_name", label: "contact_name" },
    { key: "customer_email", label: "customer_email" },
    { key: "invoice_number", label: "invoice_number" },
    { key: "invoice_date", label: "invoice_date" },
    { key: "due_date", label: "due_date" },
    { key: "invoice_amount", label: "invoice_amount" },
    { key: "status", label: "status" },
    { key: "last_followup_date", label: "last_followup_date" },
    { key: "account_owner", label: "account_owner" },
    { key: "days_until_due", label: "days_until_due" },
    { key: "days_overdue", label: "days_overdue" },
    { key: "aging_bucket", label: "aging_bucket" },
    { key: "priority", label: "priority" },
    { key: "suggested_action", label: "suggested_action" },
    { key: "needs_followup_today", label: "needs_followup_today" },
    { key: "draft_type", label: "draft_type" },
    { key: "risk_score", label: "risk_score" },
    { key: "email_draft", label: "email_draft" },
    { key: "draft_source", label: "draft_source" },
  ]

function isoDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return value == null ? "" : String(value)
}

/** Serialize the action queue (with drafts) to a CSV string for download. */
export function actionQueueToCsv(
  rows: Array<Invoice & { email_draft: string; draft_source: string }>
): string {
  const records = rows.map((row) => {
    const record: Record<string, unknown> = {}
    for (const { key, label } of EXPORT_COLUMNS) {
      const value = (row as unknown as Record<string, unknown>)[key]
      record[label] =
        value instanceof Date ? isoDate(value) : value ?? ""
    }
    return record
  })
  return Papa.unparse(records, {
    columns: EXPORT_COLUMNS.map((c) => c.label),
  })
}
