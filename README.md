# BriefReady — No Silent Assumptions

**BriefReady** turns a raw, vague client project request into a quote-verified, editable draft brief—while exposing every common assumption the tool refused to guess. Instead of silently inventing defaults like *"5-page site"* or *"2-week deadline"*, BriefReady keeps unverified scope strictly marked **To be confirmed** and logs blocked guesses inside an auditable **Assumption Ledger**.

Built by **Team 404-Not Found** for the **MeetAndHack Hackathon (Round 2 Final Submission)**.

## Live Deployment

Both the frontend and backend are live and connected in production:

* **Live Web App (Vercel):** `https://briefready-meetandhack.vercel.app/`
* **Backend API (Render):** `https://briefready-backend-d9gc.onrender.com`
* **API Health Check:** `https://briefready-backend-d9gc.onrender.com/health`

## Why BriefReady?

Most AI brief generators optimize for looking complete. When given a vague request like *"Build a modern website quickly."*, they silently invent page counts, timelines, and content ownership. Freelancers treat those guesses as commitments, leading to scope creep and mismatched expectations.

BriefReady enforces a strict rule: **Only exact, quote-backed facts enter the brief.** Everything else stays **To be confirmed**.

## Core Features (Shipped)

* **Pinned Input & Sample Presets:** Keeps the original client wording visible after analysis, with one-click sample requests (including *"Build a modern website quickly."*).
* **3-Column Quote-Backed Triage:**
  * **Confirmed:** Explicitly stated by the client with an **exact verbatim quote**.
  * **Unclear:** Vague terms (e.g., *"modern"*, *"quickly"*) flagged with quote and reason.
  * **Missing:** Unaddressed website scope areas (pages, features, content owner, deadline, responsiveness, revisions, Definition of Done).
* **Assumption Ledger (Excluded from Brief):** Warning panel exposing common silent defaults the tool refused to adopt, paired with **High / Medium** risk ratings and clarifying questions.
* **Interactive Challenge Button:** Clicking **Challenge** on any Assumption Ledger item converts it into a **Missing** item and injects its clarifying question directly into the client questions list (idempotent—no duplicates on repeated clicks).
* **Inline-Editable Draft Brief & Checklist:** Confirmed-only project summary, deliverables checklist with `To be confirmed` tags, and risk-prioritised client questions.
* **One-Click Copy Exports:** Separate **Copy Brief**, **Copy Checklist**, and **Copy Questions** buttons with instant feedback.
* **Zero-Friction Design:** No login, no database, and no external integrations required.

## Architecture & How It Works

```text
Raw Client Request (React UI on Vercel)
        │
        ▼
  POST /analyze (FastAPI on Render)
        │
        ├─► 1. LLM Extraction (Gemini API — single structured JSON call)
        ├─► 2. Verbatim Quote Validator (deterministic substring check)
        ├─► 3. Vague-Word Lexicon (regex scan for fuzzy terms)
        ├─► 4. Website Checklist & Rule-Based Assumption Ledger
        └─► 5. Risk Scorer (High → Medium prioritisation)
        │
        ▼
Editable Brief + Assumption Ledger + Copyable Client Questions
```

**LLM proposes. Deterministic rules verify.** Even if the LLM attempts to paraphrase or hallucinate a detail, the Quote Validator rejects any `Confirmed` claim whose quote does not exist verbatim in the original input. If the LLM API fails or times out, the backend falls back to deterministic lexicon + checklist analysis so the app stays responsive.

## Tech Stack

* **Frontend:** React, Vite, Tailwind CSS, TypeScript (**Deployed on Vercel**)
* **Backend:** Python 3.10+, FastAPI, Pydantic, Uvicorn, `python-dotenv`, Regex (**Deployed on Render**)
* **AI Model:** Google Gemini API (structured JSON extraction)

## Deployment Configuration (Production)

Both services are deployed directly from this monorepo:

* **Backend (Render):**
  * Root directory: `backend/`
  * Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
  * Environment variables: `GEMINI_API_KEY` (stored securely in Render), `ALLOWED_ORIGINS` (`https://briefready-meetandhack.vercel.app`)
* **Frontend (Vercel):**
  * Root directory: `frontend/`
  * Framework preset: Vite
  * Environment variable: `VITE_API_URL` (`https://briefready-backend-d9gc.onrender.com`)

## Repository Structure

```text
briefready-meetandhack/
├── backend/
│   ├── main.py              # FastAPI app, CORS setup, GET /health & POST /analyze
│   ├── schemas.py           # Pydantic request/response models & input validation
│   ├── llm_service.py       # Single structured JSON Gemini API extraction call
│   ├── validator.py         # Deterministic verbatim quote verification
│   ├── lexicon.py           # Regex-based vague-word detector
│   ├── rules.py             # Website scope checklist & Assumption Ledger rules
│   ├── risk_scorer.py       # Risk sorting & question prioritisation
│   ├── requirements.txt     # Python dependencies
│   └── .env.example         # Environment variable template
└── frontend/
    ├── src/                 # React components, api.ts, types, and UI state
    ├── package.json
    └── .env.example         # VITE_API_URL template
```

## Local Setup (Run in Under 2 Minutes)

### Prerequisites

* **Python 3.10+**
* **Node.js 18+** & npm
* A **Google Gemini API Key**

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/briefready-meetandhack.git
cd briefready-meetandhack
```

### 2. Backend Setup (`http://127.0.0.1:8000`)

```bash
cd backend
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and add your key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
ALLOWED_ORIGINS=http://localhost:5173
```

Start the backend server:

```bash
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup (`http://localhost:5173`)

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Ensure `frontend/.env` points to your local backend:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend dev server:

```bash
npm run dev
```

## API Reference

### `GET /health`

Returns server status to confirm the backend is running.

### `POST /analyze`

**Request:**

```json
{
  "raw_text": "Build a modern website quickly."
}
```

**Response:** Returns `raw_text`, `triage` (`confirmed`, `unclear`, `missing`), `assumption_ledger`, `draft_brief`, `client_questions`, and `meta`.

## Testing & Reliability Checklist

Tested cold in an incognito browser session:

| Test Case | Input / Action | Expected Behavior | Status |
| :--- | :--- | :--- | :--- |
| Empty input | Submit blank textarea | Clean inline validation message; no crash | ✅ Pass |
| PS example | `"Build a modern website quickly."` | Confirmed: website; Unclear: modern, quickly; 5 Ledger assumptions | ✅ Pass |
| Noisy / gibberish | `"asdfgh 12345"` | No hallucinated Confirmed facts; missing areas flagged TBC | ✅ Pass |
| Repeated analyze | Click Analyze twice in a row | Button disabled during load; clean state reset | ✅ Pass |
| Repeated Challenge | Click **Challenge** multiple times | Moves item to Missing once; zero duplicate questions | ✅ Pass |
| Copy exports | Brief, Checklist, Questions | Clean formatted text copied with confirmation toast | ✅ Pass |

## Changes from Round 1 Proposal

* **Compressed Build Window:** Combined Rounds 2 and 3 into one 48-hour final build following the updated hackathon schedule.
* **Finalized Stack:** Locked the frontend to **React + Vite + Tailwind CSS** and backend to **FastAPI** (instead of Streamlit) for smoother inline brief editing and interactive Challenge button state updates.
* **Rate-Limiting Scope:** Kept infrastructure lightweight (no Redis/auth/database) and relied on input validation, button double-click locks, and deterministic fallback handling when Gemini API limits or errors occur.

## Roadmap (Next 3 Planned Builds)

1. **Multi-Domain JSON Checklists:** Add rule-based checklists and Assumption Ledgers for mobile apps, branding, and video projects without changing the core engine.
2. **Multi-Turn Client Reply Resolution:** Allow freelancers to paste client answers back in to automatically convert `To be confirmed` tags into quote-backed `Confirmed` facts.
3. **Direct Markdown & PDF Export:** Generate a clean, client-ready scope document directly from the edited brief and confirmed checklist.

## Team 404-Not Found

| Name | Role | Responsibilities |
| :--- | :--- | :--- |
| **Harsh Kadam** (Lead) | Backend & Validation | `/analyze` API, Quote Validator, deterministic rules, deployment |
| **Sonu Sen** | AI & Prompt Logic | Structured Gemini JSON extraction, vague-word lexicon, risk scoring |
| **Aarya Ingavale** | Frontend & UI/UX | Editable Brief UI, Challenge button loop, one-click Copy exports |
| **Alakshya Salvi** | QA, Testing & Pitch | Edge-case testing, documentation, final product PDF & demo |
