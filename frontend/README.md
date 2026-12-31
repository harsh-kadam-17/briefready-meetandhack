# BriefReady Frontend — "No Silent Assumptions"

React (Vite) + TypeScript + Tailwind CSS frontend for **BriefReady** (Team 404-Not Found).

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Connecting to the FastAPI Backend

Copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:8000
```

The frontend calls `POST ${VITE_API_URL}/analyze` with the exact backend request contract from `backend/schemas.py`:

```json
{
  "raw_text": "Build a modern website quickly."
}
```

And renders the exact `AnalyzeResponse` schema (`confirmed`, `unclear`, `missing`, `assumption_ledger`, `client_questions`, `draft_brief`, `meta`).

> Note: FastAPI's `ALLOWED_ORIGINS` defaults to `http://localhost:5173`. If opening via `127.0.0.1:5173`, add it to `ALLOWED_ORIGINS` in `backend/.env`.

When `VITE_API_URL` is unset, BriefReady runs in deterministic Demo Mode seeded with the exact PS Example backend JSON contract.
If `VITE_API_URL` is set and unreachable, an inline error banner offers a one-click **Try Local Demo** fallback — never a blank screen.

## Production Build

```bash
npm run build
```
