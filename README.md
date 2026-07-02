# AR Autopilot

AR Autopilot is a private product prototype for healthcare accounts receivable teams. It turns invoice data into an executive aging view, a prioritized follow-up queue, customer-level risk intelligence, and review-ready collection workflows.

This repository is a product showcase, not an open-source starter kit.

## Product Vision

Accounts receivable teams lose time moving between spreadsheets, billing exports, aging reports, and manual follow-up notes. AR Autopilot brings those pieces into one workflow: understand the portfolio, identify the accounts that matter most, and act on follow-ups with clear, auditable logic.

## Core Capabilities

- Invoice aging dashboard with `Current`, `1 to 30`, `31 to 60`, and `61+` views.
- Risk-ranked accounts based on overdue age, invoice value, priority, and follow-up urgency.
- Clickable dashboard metrics that drill directly into the invoices behind each number.
- Customer risk sheet with contact details, open invoices, oldest overdue balance, follow-up status, and suggested actions.
- Action queue for every open receivable, ordered by urgency and priority.
- Review-ready email drafts for friendly reminders, firm reminders, and escalation outreach.
- AI copilot briefing that summarizes the portfolio and recommends what the team should chase first.
- CSV export for operational handoff to finance, billing, or account-management teams.
- Automatic exclusion of paid, closed, and non-open invoices from active AR metrics.

## AI-Assisted Workflow

AR Autopilot keeps the core accounting logic deterministic while using AI for human-facing work:

- Daily AR briefing: a concise summary of portfolio risk and recommended actions.
- Email rewrite support: turns deterministic templates into polished follow-up drafts.
- Graceful fallback: template drafts remain available when AI services are disabled.

The result is a workflow where analysts can trust the numbers and still move faster on communication-heavy work.

## Healthcare AR Focus

The prototype is tailored for healthcare revenue operations, including:

- Multi-specialty provider groups.
- Ambulatory surgery centers.
- Behavioral health networks.
- Diagnostic imaging groups.
- Physical therapy and rehabilitation organizations.
- Home health and specialty-care billing teams.

## Aging And Priority Logic

- `Current`: due today or in the future.
- `1 to 30`: 1-30 days overdue.
- `31 to 60`: 31-60 days overdue.
- `61+`: 61 or more days overdue.
- `Low`: current or 1-7 days overdue.
- `Medium`: 8-30 days overdue.
- `High`: 31-60 days overdue.
- `Escalation`: 61+ days overdue or invoice amount above `$10,000`.

Overdue invoices need follow-up when no recent follow-up exists or the last follow-up is at least 7 days old. Current invoices never appear as follow-up due today.

## Product Surfaces

- Landing page presenting the product narrative and value proposition.
- Dashboard metrics for total outstanding, overdue amount, overdue invoice count, and follow-ups due today.
- Aging tab for bucket-level review and invoice filtering.
- Risk tab for top accounts and detailed customer drilldowns.
- Action queue tab for operational follow-up execution.
- Email drafts tab for customer-ready communications.
- AI copilot tab for portfolio-level decision support.
- Excluded tab for paid, closed, or otherwise inactive invoices.

## Portfolio Use Case

AR Autopilot demonstrates how AI can augment finance operations without replacing auditable business rules. The system is designed around a practical AR analyst workflow: ingest invoice data, score risk, prioritize work, generate communication, and export the queue for team execution.

## Deployment

The `web/` app deploys to Vercel as a static Vite build plus three serverless functions (`web/api/health.ts`, `web/api/draft.ts`, `web/api/briefing.ts`) that proxy the Anthropic API. Set the project's Root Directory to `web` and configure `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`) as an environment variable. Without a key, the deployed app still works end to end using deterministic templates instead of AI-generated content.
