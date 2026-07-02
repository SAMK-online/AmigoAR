# AR Autopilot Product Spec

## Product Goal

AR Autopilot helps an accounts receivable team turn invoice CSVs into an aging dashboard, a prioritized follow-up queue, and draft customer emails that are ready for human review.

## Workflow

1. Load the bundled sample CSV or upload a CSV.
2. Select an analysis date for repeatable demos.
3. Review executive AR metrics and aging bucket totals.
4. Inspect risk by customer and invoice.
5. Review the action queue and generated email drafts.
6. Export the full action queue as CSV.

## Data Schema

Required CSV columns:

- `customer_name`
- `contact_name`
- `customer_email`
- `invoice_number`
- `invoice_date`
- `due_date`
- `invoice_amount`
- `status`
- `last_followup_date`
- `account_owner`

Column names are normalized by trimming whitespace, lowercasing, and replacing spaces or hyphens with underscores.

## Aging Logic

- `days_until_due` is `due_date - analysis_date`.
- `days_overdue` is `max(analysis_date - due_date, 0)` for open AR invoices.
- `Current`: 0 days overdue.
- `1 to 30`: 1-30 days overdue.
- `31 to 60`: 31-60 days overdue.
- `61+`: 61 or more days overdue.
- Status values other than `Open`, `Unpaid`, or `Pending` are excluded from AR calculations and shown separately.

## Priority Rules

- `Low`: not overdue or 1-7 days overdue.
- `Medium`: 8-30 days overdue.
- `High`: 31-60 days overdue.
- `Escalation`: 61+ days overdue or `invoice_amount > 10000`.

High-dollar current invoices are marked `Escalation` for visibility but do not need follow-up until overdue.

## Follow-Up Rule

Overdue invoices need follow-up today when `last_followup_date` is blank or at least 7 days before the analysis date. Current invoices never need follow-up today.

## UI Sections

- Executive summary band with overdue amount, outstanding amount, and follow-up count.
- Metric row for total outstanding, overdue amount, overdue count, and follow-ups today.
- Aging tab with bucket chart and invoice-level aging table.
- Risk tab with top 5 highest-risk accounts and priority breakdown.
- Action Queue tab with priority filters, follow-up filter, and CSV export.
- Email Drafts tab with reviewable drafts for overdue invoices.
- Excluded tab for paid, closed, or otherwise non-open invoices.

## Email Generation

The app generates template-based drafts for:

- Friendly reminder.
- Firm reminder.
- Escalation.

When `OPENAI_API_KEY` is present and the sidebar option is enabled, the app attempts to polish drafts with the OpenAI Responses API. `OPENAI_MODEL` can override the model; otherwise the app uses `gpt-5.5`. OpenAI errors are non-blocking and fall back to templates.

## Export Behavior

The CSV export includes the action queue with original invoice fields, generated aging fields, priority, suggested action, follow-up status, draft type, email draft, and draft source.

## Acceptance Criteria

- The bundled sample loads without upload.
- The sample includes Current, 1 to 30, 31 to 60, and 61+ aging buckets.
- The sample includes high-dollar escalation and recently followed-up invoices.
- Malformed CSVs with missing required columns show a clear Streamlit error.
- Template drafts generate when no OpenAI API key is configured.
- The full action queue exports as CSV with generated fields.
