# AR Autopilot

AR Autopilot is an AI-assisted accounts receivable prototype for healthcare revenue operations. It turns invoice CSVs into aging metrics, risk-ranked account views, a prioritized follow-up queue, review-ready email drafts, and an optional AI copilot briefing.

The repository contains two runnable experiences:

- `web/`: the polished React + Vite app with landing page, dashboard, CSV upload, deterministic templates, and optional Anthropic-powered AI copilot endpoints.
- `app.py`: the original Streamlit prototype with the same core AR aging and email-draft workflow, plus optional OpenAI draft polishing.

## Features

- CSV upload or bundled sample invoice data.
- Aging buckets: `Current`, `1 to 30`, `31 to 60`, `61+`.
- Priority labels: `Low`, `Medium`, `High`, `Escalation`.
- Exclusion handling for paid, closed, or otherwise non-open invoices.
- Follow-up-today logic based on overdue status and last follow-up date.
- Reviewable friendly, firm, and escalation email drafts.
- Action queue CSV export.
- Optional AI briefing and email rewrite support in the React app.

## React/Vite App

```bash
cd web
npm install
cp .env.example .env
npm run dev
```

Open the local Vite URL shown in the terminal. The app runs without an API key and falls back to deterministic email templates.

To enable AI features in the React app, set `ANTHROPIC_API_KEY` in `web/.env`. The local Express server reads this value and exposes `/api/health`, `/api/draft`, and `/api/briefing`.

Useful commands:

```bash
cd web
npm run build
npm run lint
npm run preview
```

## Streamlit Prototype

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```

The Streamlit app loads `data/sample_invoices.csv` by default. You can also upload a CSV from the sidebar.

To enable optional OpenAI draft polishing in the Streamlit app, set `OPENAI_API_KEY`. `OPENAI_MODEL` can override the default model. Template drafts are always available without a key.

## CSV Schema

Required columns:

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

Supported open AR statuses are `Open`, `Unpaid`, and `Pending`. Other statuses are shown as excluded and are not counted in outstanding AR metrics.

## Aging And Priority Rules

- `Current`: due today or in the future.
- `1 to 30`: 1-30 days overdue.
- `31 to 60`: 31-60 days overdue.
- `61+`: 61 or more days overdue.
- `Low`: current or 1-7 days overdue.
- `Medium`: 8-30 days overdue.
- `High`: 31-60 days overdue.
- `Escalation`: 61+ days overdue or invoice amount above `$10,000`.

An overdue invoice needs follow-up today when `last_followup_date` is blank or at least 7 days before the selected analysis date. Current invoices never need follow-up today.

## Git Hygiene

Do not commit real `.env` files, API keys, `node_modules`, build output, local Playwright logs, Python caches, or local assistant settings. Safe examples are committed as `.env.example` and `web/.env.example`.

For GitHub, use this project directory as the repository root. The parent directory is a separate Git worktree and contains unrelated personal files.
