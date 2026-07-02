export type Priority = "Escalation" | "High" | "Medium" | "Low" | "Excluded"

export type AgingBucket = "Current" | "1 to 30" | "31 to 60" | "61+" | "Excluded"

export type DraftType =
  | "Friendly reminder"
  | "Firm reminder"
  | "Escalation"
  | "No draft needed"

/** A raw record as parsed from a CSV row (normalized column keys). */
export type RawRow = Record<string, string>

/** A fully analyzed invoice with all derived AR fields. */
export interface Invoice {
  customer_name: string
  contact_name: string
  customer_email: string
  invoice_number: string
  invoice_date: Date
  due_date: Date
  invoice_amount: number
  status: string
  last_followup_date: Date | null
  account_owner: string

  status_normalized: string
  is_open_ar: boolean
  analysis_date: string

  days_until_due: number
  days_overdue: number
  aging_bucket: AgingBucket
  priority: Priority
  suggested_action: string
  draft_type: DraftType
  needs_followup_today: boolean
  priority_rank: number
  risk_score: number
}

export interface ArSummary {
  open_invoice_count: number
  excluded_invoice_count: number
  total_outstanding: number
  overdue_amount: number
  overdue_count: number
  followup_today_count: number
  bucket_amounts: Record<Exclude<AgingBucket, "Excluded">, number>
  priority_counts: Partial<Record<Priority, number>>
}

export interface RiskAccount {
  customer_name: string
  open_invoices: number
  outstanding_amount: number
  oldest_days_overdue: number
  highest_priority: Priority
  followups_due: number
  risk_score: number
}

export interface CustomerRiskDetail extends RiskAccount {
  contact_name: string
  customer_email: string
  account_owner: string
  invoices: Invoice[]
}
