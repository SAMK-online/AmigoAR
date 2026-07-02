# AR Autopilot Web App

This is the React + Vite version of AR Autopilot. It provides the landing page, AR dashboard, CSV upload, action queue, email drafts, and optional AI copilot briefing.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

The app works without an API key. When `ANTHROPIC_API_KEY` is blank, AI features are disabled and deterministic templates remain available.

## Environment

```bash
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-sonnet-4-6
PORT=8787
```

`npm run dev` starts both Vite and the local Express AI server. The server exposes:

- `GET /api/health`
- `POST /api/draft`
- `POST /api/briefing`

## Commands

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## Source Layout

- `src/lib/ar-logic.ts`: CSV validation, aging, priority, and risk scoring.
- `src/lib/email-generator.ts`: deterministic email draft templates.
- `src/lib/ai.ts`: frontend API calls for AI health, drafts, and streaming briefing.
- `src/context/ar-data-context.tsx`: shared app state for invoice data and analysis.
- `src/components/tabs/`: dashboard tab views.
- `server/index.ts`: local Express API server backed by Anthropic when configured.
