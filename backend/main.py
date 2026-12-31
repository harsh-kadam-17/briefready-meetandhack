import asyncio
import os
import time
from typing import Any, Dict, List, Set

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from llm_service import deterministic_lexicon_scan, extract_with_llm
from rules import apply_scope_rules, build_draft_brief, deduplicate_questions
from schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ConfirmedItem,
    EMPTY_INPUT_ERROR,
    MAX_INPUT_CHARS,
    MetaInfo,
    UnclearItem,
)
from validator import validate_extractions

load_dotenv()

DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"


def _parse_allowed_origins(raw_origins: str) -> List[str]:
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or [DEFAULT_ALLOWED_ORIGINS]


def _parse_timeout_seconds(raw_value: str) -> float:
    try:
        parsed = float(raw_value)
        return parsed if parsed > 0 else 15.0
    except ValueError:
        return 15.0


ALLOWED_ORIGINS = _parse_allowed_origins(os.getenv("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS))
LLM_TIMEOUT_SECONDS = _parse_timeout_seconds(os.getenv("LLM_TIMEOUT_SECONDS", "15"))

app = FastAPI(
    title="BriefReady",
    description="No Silent Assumptions — Client request scope & assumption analyzer.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Return a clean HTTP 400 error payload when request validation fails."""
    return JSONResponse(
        status_code=400,
        content={"error": EMPTY_INPUT_ERROR},
    )


def _with_default_id(item: Any) -> Any:
    if isinstance(item, dict) and not item.get("id"):
        return {**item, "id": "temp"}
    return item


def _merge_unclear_items(
    lexicon_hits: List[Dict[str, Any]],
    llm_unclear: List[UnclearItem],
) -> List[UnclearItem]:
    """Merge deterministic lexicon hits and LLM unclear items, deduplicated by term."""
    merged: List[UnclearItem] = []
    seen_terms: Set[str] = set()

    for hit in lexicon_hits:
        item = UnclearItem.model_validate(_with_default_id(hit))
        key = item.term.strip().lower()
        if key and key not in seen_terms:
            seen_terms.add(key)
            merged.append(item)

    for item in llm_unclear:
        key = item.term.strip().lower()
        if key and key not in seen_terms:
            seen_terms.add(key)
            merged.append(item)

    return merged


@app.get("/health")
def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "ok", "service": "briefready-api"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_brief(payload: AnalyzeRequest) -> AnalyzeResponse:
    """Analyze a client request using LLM extraction with deterministic fallback."""
    start_time = time.perf_counter()
    raw_text = payload.raw_text

    llm_confirmed: List[ConfirmedItem] = []
    llm_unclear: List[UnclearItem] = []
    fallback_used = False

    try:
        llm_result = await asyncio.wait_for(
            asyncio.to_thread(extract_with_llm, raw_text),
            timeout=LLM_TIMEOUT_SECONDS,
        )
        if not isinstance(llm_result, dict):
            raise ValueError("LLM result must be a dictionary.")

        raw_confirmed = llm_result.get("confirmed", [])
        raw_unclear = llm_result.get("unclear", [])
        if not isinstance(raw_confirmed, list) or not isinstance(raw_unclear, list):
            raise ValueError("LLM result fields 'confirmed' and 'unclear' must be lists.")

        llm_confirmed = [
            item if isinstance(item, ConfirmedItem) else ConfirmedItem.model_validate(_with_default_id(item))
            for item in raw_confirmed
        ]
        llm_unclear = [
            item if isinstance(item, UnclearItem) else UnclearItem.model_validate(_with_default_id(item))
            for item in raw_unclear
        ]
    except Exception:
        fallback_used = True
        llm_confirmed = []
        llm_unclear = []

    lexicon_hits = deterministic_lexicon_scan(raw_text)
    merged_unclear = _merge_unclear_items(lexicon_hits, llm_unclear)

    verified_confirmed, verified_unclear, demoted_assumptions = validate_extractions(
        raw_text,
        llm_confirmed,
        merged_unclear,
    )
    missing, ledger = apply_scope_rules(verified_confirmed, demoted_assumptions)

    combined_questions = [entry.question for entry in ledger] + [
        item.question for item in verified_unclear
    ]
    client_questions = deduplicate_questions(combined_questions)
    draft_brief = build_draft_brief(verified_confirmed)

    processing_ms = max(0, int((time.perf_counter() - start_time) * 1000))

    return AnalyzeResponse(
        confirmed=verified_confirmed,
        unclear=verified_unclear,
        missing=missing,
        assumption_ledger=ledger,
        client_questions=client_questions,
        draft_brief=draft_brief,
        meta=MetaInfo(
            fallback_used=fallback_used,
            input_char_count=payload.original_char_count,
            was_truncated=payload.was_truncated or len(raw_text) == MAX_INPUT_CHARS,
            processing_ms=processing_ms,
        ),
    )
