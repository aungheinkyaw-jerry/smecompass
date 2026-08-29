# SME Compass

AI Business Co-Pilot for SME owners — turn a simple business snapshot into health insights, risks, growth opportunities, a practical action plan, and a dedicated Business Copilot chat.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (usually `http://localhost:5173`).

## Demo mode

Click **Try Demo Business** to load **Golden Bean Coffee**, review Insights, then open **Business Copilot**. No API key required — chat uses an intelligent demo mode grounded in calculated metrics.

## Optional live AI

Create a `.env` file (server-side key — not exposed to the browser):

```bash
OPENAI_API_KEY=sk-...
```

The Vite `/api/chat` middleware uses this key. If missing or the API fails, the app falls back to demo mode.

## Stack

- Vite + React + TypeScript
- Tailwind CSS v4
- Deterministic financial analysis engine (`src/lib/analysis.ts`)
- Business Copilot service layer (`src/services/`) with user-scoped conversation history in localStorage
- Demo user session until real auth is added

## Scripts

| Command           | Description              |
|-------------------|--------------------------|
| `npm run dev`     | Start development server |
| `npm run build`   | Production build         |
| `npm run preview` | Preview production build |
