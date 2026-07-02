import type {
  AgingBucket,
  ArSummary,
  CustomerRiskDetail,
  Invoice,
  Priority,
  RawRow,
  RiskAccount,
} from "./types"

export const REQUIRED_COLUMNS = [
  "customer_name",
  "contact_name",
  "customer_email",
  "invoice_number",
  "invoice_date",
  "due_date",
  "invoice_amount",
  "status",
  "last_followup_date",
  "account_owner",
] as const

const OPEN_STATUSES = new Set(["open", "unpaid", "pending"])

export const AGING_BUCKETS: Array<Exclude<AgingBucket, "Excluded">> = [
  "Current",
  "1 to 30",
  "31 to 60",
  "61+",
]

export const PRIORITY_ORDER: Record<Priority, number> = {
  Escalation: 4,
  High: 3,
  Medium: 2,
  Low: 1,
  Excluded: 0,
}

const DAY_MS = 24 * 60 * 60 * 1000

export function normalizeColumnName(column: string): string {
  return String(column).trim().toLowerCase().replace(/ /g, "_").replace(/-/g, "_")
}

export function normalizeRows(rows: Record<string, unknown>[]): RawRow[] {
  return rows.map((row) => {
    const normalized: RawRow = {}
    for (const [key, value] of Object.entries(row)) {
      normalized[normalizeColumnName(key)] =
        value == null ? "" : String(value)
    }
    return normalized
  })
}

/** Parse a date-only string into a UTC-midnight Date, or null when blank/invalid. */
function parseDate(value: string): Date | null {
  const text = (value ?? "").trim()
  if (!text || text.toLowerCase() === "nat") return null
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) {
    const d = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3]))
    return Number.isNaN(d.getTime()) ? null : d
  }
  const parsed = new Date(text)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/** Midnight-UTC normalization for consistent whole-day differences. */
export function toUtcMidnight(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / DAY_MS)
}

function parseAmount(value: string): number {
  const cleaned = String(value ?? "")
    .replace(/\$/g, "")
    .replace(/,/g, "")
    .trim()
  return cleaned === "" ? NaN : Number(cleaned)
}

function agingBucket(daysOverdue: number): Exclude<AgingBucket, "Excluded"> {
  if (daysOverdue <= 0) return "Current"
  if (daysOverdue <= 30) return "1 to 30"
  if (daysOverdue <= 60) return "31 to 60"
  return "61+"
}

function priorityFor(
  daysOverdue: number,
  amount: number,
  isOpenAr: boolean
): Priority {
  if (!isOpenAr) return "Excluded"
  if (daysOverdue >= 61 || amount > 10_000) return "Escalation"
  if (daysOverdue >= 31) return "High"
  if (daysOverdue >= 8) return "Medium"
  return "Low"
}

function suggestedAction(inv: {
  is_open_ar: boolean
  days_overdue: number
  priority: Priority
}): string {
  if (!inv.is_open_ar) return "Excluded from AR calculations"
  if (inv.days_overdue <= 0) {
    if (inv.priority === "Escalation")
      return "Monitor high-dollar invoice before due date"
    return "No follow-up needed before due date"
  }
  if (inv.priority === "Escalation")
    return "Escalate to account owner and send executive reminder"
  if (inv.days_overdue <= 7) return "Send friendly reminder"
  if (inv.days_overdue <= 30) return "Send firm reminder"
  return "Notify account owner and send firm reminder"
}

function draftTypeFor(inv: {
  is_open_ar: boolean
  days_overdue: number
  priority: Priority
}): Invoice["draft_type"] {
  if (!inv.is_open_ar || inv.days_overdue <= 0) return "No draft needed"
  if (inv.priority === "Escalation") return "Escalation"
  if (inv.days_overdue <= 7) return "Friendly reminder"
  return "Firm reminder"
}

/**
 * Validate + analyze raw CSV rows into scored invoices.
 * Throws Error (with a user-facing message) on schema or data problems,
 * mirroring the Streamlit prototype's ValueError contract.
 */
export function analyzeInvoices(
  rawRows: Record<string, unknown>[],
  analysisDate: Date
): Invoice[] {
  if (!rawRows || rawRows.length === 0) {
    throw new Error("The CSV does not contain any invoice rows.")
  }

  const rows = normalizeRows(rawRows)
  const columns = new Set(Object.keys(rows[0] ?? {}))
  const missing = REQUIRED_COLUMNS.filter((c) => !columns.has(c))
  if (missing.length > 0) {
    throw new Error(
      `The CSV is missing required column(s): ${missing.join(", ")}. ` +
        `Required columns are: ${REQUIRED_COLUMNS.join(", ")}.`
    )
  }

  const asOf = toUtcMidnight(analysisDate)
  const asOfIso = asOf.toISOString().slice(0, 10)
  const followupCutoff = new Date(asOf.getTime() - 7 * DAY_MS)

  const invoices: Invoice[] = rows.map((row, index) => {
    const csvRow = index + 2 // header + 1-based

    const invoiceDate = parseDate(row.invoice_date)
    if (!invoiceDate)
      throw new Error(
        `Column 'invoice_date' contains invalid or blank dates. Check CSV row(s): ${csvRow}.`
      )
    const dueDate = parseDate(row.due_date)
    if (!dueDate)
      throw new Error(
        `Column 'due_date' contains invalid or blank dates. Check CSV row(s): ${csvRow}.`
      )

    const followupRaw = (row.last_followup_date ?? "").trim()
    const lastFollowup = parseDate(followupRaw)
    if (followupRaw !== "" && !lastFollowup)
      throw new Error(
        `Column 'last_followup_date' contains invalid dates. Blank values are allowed. Check CSV row(s): ${csvRow}.`
      )

    const amount = parseAmount(row.invoice_amount)
    if (Number.isNaN(amount))
      throw new Error(
        `Column 'invoice_amount' contains invalid values. Check CSV row(s): ${csvRow}.`
      )

    const statusNormalized = String(row.status ?? "").trim().toLowerCase()
    const isOpenAr = OPEN_STATUSES.has(statusNormalized)

    const daysUntilDue = daysBetween(toUtcMidnight(dueDate), asOf)
    const rawOverdue = daysBetween(asOf, toUtcMidnight(dueDate))
    const daysOverdue = isOpenAr ? Math.max(rawOverdue, 0) : 0

    const priority = priorityFor(daysOverdue, amount, isOpenAr)
    const base = { is_open_ar: isOpenAr, days_overdue: daysOverdue, priority }

    const bucket: AgingBucket = isOpenAr ? agingBucket(daysOverdue) : "Excluded"
    const priorityRank = PRIORITY_ORDER[priority] ?? 0
    const needsFollowupToday =
      isOpenAr &&
      daysOverdue > 0 &&
      (lastFollowup == null || toUtcMidnight(lastFollowup) <= followupCutoff)

    const riskScore =
      priorityRank * 100 +
      Math.max(daysOverdue, 0) +
      Math.round((amount / 1000) * 10) / 10 +
      (needsFollowupToday ? 1 : 0) * 10

    return {
      customer_name: row.customer_name ?? "",
      contact_name: row.contact_name ?? "",
      customer_email: row.customer_email ?? "",
      invoice_number: row.invoice_number ?? "",
      invoice_date: invoiceDate,
      due_date: dueDate,
      invoice_amount: amount,
      status: row.status ?? "",
      last_followup_date: lastFollowup,
      account_owner: row.account_owner ?? "",

      status_normalized: statusNormalized,
      is_open_ar: isOpenAr,
      analysis_date: asOfIso,

      days_until_due: daysUntilDue,
      days_overdue: daysOverdue,
      aging_bucket: bucket,
      priority,
      suggested_action: suggestedAction(base),
      draft_type: draftTypeFor(base),
      needs_followup_today: needsFollowupToday,
      priority_rank: priorityRank,
      risk_score: riskScore,
    }
  })

  return invoices.sort(
    byDesc(
      (i) => (i.is_open_ar ? 1 : 0),
      (i) => i.priority_rank,
      (i) => i.days_overdue,
      (i) => i.invoice_amount
    )
  )
}

/** Multi-key descending comparator. */
function byDesc<T>(...keys: Array<(item: T) => number>) {
  return (a: T, b: T): number => {
    for (const key of keys) {
      const diff = key(b) - key(a)
      if (diff !== 0) return diff
    }
    return 0
  }
}

export function openArView(invoices: Invoice[]): Invoice[] {
  return invoices.filter((i) => i.is_open_ar)
}

export function excludedView(invoices: Invoice[]): Invoice[] {
  return invoices.filter((i) => !i.is_open_ar)
}

export function summarizeInvoices(invoices: Invoice[]): ArSummary {
  const open = openArView(invoices)
  const overdue = open.filter((i) => i.days_overdue > 0)

  const bucketAmounts = {
    Current: 0,
    "1 to 30": 0,
    "31 to 60": 0,
    "61+": 0,
  } as Record<Exclude<AgingBucket, "Excluded">, number>
  for (const inv of open) {
    if (inv.aging_bucket !== "Excluded") {
      bucketAmounts[inv.aging_bucket] += inv.invoice_amount
    }
  }

  const priorityCounts: Partial<Record<Priority, number>> = {}
  for (const inv of open) {
    priorityCounts[inv.priority] = (priorityCounts[inv.priority] ?? 0) + 1
  }

  return {
    open_invoice_count: open.length,
    excluded_invoice_count: invoices.length - open.length,
    total_outstanding: sum(open.map((i) => i.invoice_amount)),
    overdue_amount: sum(overdue.map((i) => i.invoice_amount)),
    overdue_count: overdue.length,
    followup_today_count: open.filter((i) => i.needs_followup_today).length,
    bucket_amounts: bucketAmounts,
    priority_counts: priorityCounts,
  }
}

export function buildActionQueue(invoices: Invoice[]): Invoice[] {
  return openArView(invoices).sort(
    byDesc(
      (i) => (i.needs_followup_today ? 1 : 0),
      (i) => i.priority_rank,
      (i) => i.days_overdue,
      (i) => i.invoice_amount
    )
  )
}

export function topRiskAccounts(invoices: Invoice[], limit = 5): RiskAccount[] {
  const open = openArView(invoices)
  if (open.length === 0) return []

  const groups = new Map<string, Invoice[]>()
  for (const inv of open) {
    const arr = groups.get(inv.customer_name) ?? []
    arr.push(inv)
    groups.set(inv.customer_name, arr)
  }

  const rankToPriority = Object.fromEntries(
    Object.entries(PRIORITY_ORDER).map(([p, r]) => [r, p as Priority])
  ) as Record<number, Priority>

  const accounts: RiskAccount[] = [...groups.entries()].map(
    ([customer, rows]) => {
      const highestRank = Math.max(...rows.map((r) => r.priority_rank))
      return {
        customer_name: customer,
        open_invoices: rows.length,
        outstanding_amount: sum(rows.map((r) => r.invoice_amount)),
        oldest_days_overdue: Math.max(...rows.map((r) => r.days_overdue)),
        highest_priority: rankToPriority[highestRank],
        followups_due: rows.filter((r) => r.needs_followup_today).length,
        risk_score: sum(rows.map((r) => r.risk_score)),
      }
    }
  )

  return accounts
    .sort(
      byDesc(
        (a) => PRIORITY_ORDER[a.highest_priority] ?? 0,
        (a) => a.oldest_days_overdue,
        (a) => a.outstanding_amount
      )
    )
    .slice(0, limit)
}

/** Full risk detail for a single customer: aggregate stats plus every open invoice, oldest first. */
export function customerRiskDetail(
  invoices: Invoice[],
  customerName: string
): CustomerRiskDetail | null {
  const rows = openArView(invoices).filter((i) => i.customer_name === customerName)
  if (rows.length === 0) return null

  const rankToPriority = Object.fromEntries(
    Object.entries(PRIORITY_ORDER).map(([p, r]) => [r, p as Priority])
  ) as Record<number, Priority>
  const highestRank = Math.max(...rows.map((r) => r.priority_rank))

  const sorted = [...rows].sort(byDesc((r) => r.priority_rank, (r) => r.days_overdue))
  const contact = sorted[0]

  return {
    customer_name: customerName,
    contact_name: contact.contact_name,
    customer_email: contact.customer_email,
    account_owner: contact.account_owner,
    open_invoices: rows.length,
    outstanding_amount: sum(rows.map((r) => r.invoice_amount)),
    oldest_days_overdue: Math.max(...rows.map((r) => r.days_overdue)),
    highest_priority: rankToPriority[highestRank],
    followups_due: rows.filter((r) => r.needs_followup_today).length,
    risk_score: sum(rows.map((r) => r.risk_score)),
    invoices: sorted,
  }
}

function sum(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0)
}
