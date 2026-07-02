# AR Autopilot — Submission

## Video script (~80 seconds)

Record this as a single screen capture at `localhost:5173`. Sample data is bundled, so nothing needs to be uploaded — just click through in order. Suggested narration is below each shot; adjust pacing to how you talk.

| Time | Screen action | Narration |
|---|---|---|
| 0:00–0:08 | Land on `/` (marketing page). Let the hero sit for a beat. | "This is AR Autopilot — an AI copilot for healthcare accounts receivable. It turns a raw invoice CSV into an aging dashboard, a prioritized follow-up queue, and ready-to-send emails." |
| 0:08–0:18 | Click **Launch live demo**. Dashboard loads with sample data. Pan across the stat cards and aging-bucket row. | "It loads with realistic sample data instantly, no setup. Every invoice is scored against the same aging and priority rules, every time." |
| 0:18–0:28 | Click the **61+ AR** stat card. Show the URL updating and the table filtering to just those invoices. Click the **Filtered ×** chip to clear it. | "Every number on the dashboard is clickable — click into any bucket and see exactly which invoices are behind it." |
| 0:28–0:44 | Switch to the **AI Copilot** tab. Click **Generate briefing** and let it stream. | "The AI Copilot reads the whole portfolio — aging, risk, the follow-up queue — and streams a prioritized plan for the day, powered by Claude." |
| 0:44–0:56 | Switch to **Action Queue**. Toggle a priority filter, then click **Export queue CSV**. | "The action queue ranks every open invoice by priority and urgency, and exports straight to CSV for the team." |
| 0:56–1:10 | Switch to **Email Drafts**. Open a draft, change the tone selector, click **Rewrite with AI**. | "Every draft starts from a deterministic template, and can be rewritten by Claude in a friendly, firm, or escalation tone in one click." |
| 1:10–1:20 | Toggle dark mode. End on the dashboard or scroll back to the landing page. | "Fully responsive, dark-mode ready, and built to keep working even without an API key — templates take over automatically." |

**Recording tips**
- Keep the browser window at a standard desktop width (~1440px) so the layout doesn't wrap awkwardly.
- Use the bundled sample data — don't upload a CSV on camera, it adds dead time.
- If the AI Copilot briefing is slow to start, cut to it mid-stream rather than waiting live.

---

## Write-up: tools used to build it

**Frontend** — React 19 + TypeScript on Vite. Routing is handled by React Router (the landing page and every dashboard tab — Aging, Risk, Action Queue, Email Drafts, Excluded — are real, deep-linkable, bookmarkable URLs). UI components are shadcn/ui built on Radix primitives, styled with Tailwind CSS v4 using a custom design-token theme (terracotta/navy/ink palette, Cormorant Garamond for editorial headlines, Inter for UI text). The aging chart is built with Recharts; CSV parsing and export use PapaParse; icons are lucide-react.

**Backend** — A small Express server that proxies requests to the Anthropic API, so the API key never reaches the browser. It exposes three endpoints: `/api/health` (reports whether AI is configured), `/api/draft` (generates a single email draft in a chosen tone), and `/api/briefing` (streams the AI Copilot's daily plan via Server-Sent Events).

**AI** — Anthropic's Claude (Sonnet 4.6) via the official `@anthropic-ai/sdk`. It powers two features: a streamed daily briefing that reads the live aging/risk/follow-up data and tells the team what to chase first, and on-demand rewriting of collections emails in friendly, firm, or escalation tone. The app is designed to degrade gracefully — with no API key configured, everything still works off deterministic templates instead of failing.

**Core logic** — All aging, priority, and follow-up rules (bucket thresholds, escalation criteria, risk scoring) are pure TypeScript, ported 1:1 from an original Streamlit/pandas prototype (`app.py`, still in the repo) so both versions share identical business rules.

**Design process** — Built iteratively with Claude Code (Anthropic's agentic coding CLI): starting from the Streamlit prototype, through a full React/TypeScript rewrite, to real routing, AI integration, and a from-scratch editorial visual identity applied consistently across every screen via shared CSS design tokens.

---

## Links

- **Video:** _[add link]_
- **Live demo:** _[add link]_
- **Repository:** _[add link]_
