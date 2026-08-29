# SME Compass

AI Business Co-Pilot for SME owners — turn a simple business snapshot into health insights, risks, growth opportunities, and a practical action plan.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (usually `http://localhost:5173`).

## Demo mode

Click **Try Demo Business** to load **Golden Bean Coffee** and walk through the full analysis + Ask SME Compass flow. No API key required — chat uses an intelligent demo mode grounded in calculated metrics.

## Optional live AI

Create a `.env` file:

```bash
VITE_OPENAI_API_KEY=sk-...
```

If the key is missing or the API fails, the app automatically falls back to demo analysis mode.

## Stack

- Vite + React + TypeScript
- Tailwind CSS v4
- Deterministic financial analysis engine (`src/lib/analysis.ts`)
- Rule-based + optional OpenAI chat (`src/lib/ai.ts`)

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start development server |
| `npm run build`| Production build         |
| `npm run preview` | Preview production build |
