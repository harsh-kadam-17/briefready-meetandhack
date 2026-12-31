import json
import os
import re
from typing import Any, Dict, List

from lexicon import VAGUE_LEXICON, scan_vague_terms

try:
    from google import genai
    from google.genai import types
except ImportError:
    genai = None  # type: ignore[assignment]
    types = None  # type: ignore[assignment]

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"

SYSTEM_PROMPT = """You are a strict scope auditor, NOT a helpful copywriter.

Analyze the client's raw request and extract ONLY what is explicitly stated:
- deliverables
- features
- constraints
- dates
- responsibilities
- vague_terms

Strict anti-hallucination rules:
1. Include an exact `quote` copied verbatim from the user's raw_text for every item.
2. NEVER invent, guess, or assume page counts, timelines, budgets, tech stacks, or revision limits.
3. Map confirmed items to the matching `scope_area` ONLY when clearly supported by the quote:
   "page_count", "core_features", "content_ownership", "target_deadline", "responsiveness", "revisions", "definition_of_done" — otherwise set `scope_area` to null.
4. For ambiguous, subjective, or open-ended wording, add an entry to `unclear` with a brief reason and a polite client-ready clarifying question.

Return strict JSON matching this exact shape (no extra keys, no markdown):
{
  "confirmed": [
    {
      "category": "...",
      "statement": "...",
      "quote": "...",
      "scope_area": null
    }
  ],
  "unclear": [
    {
      "term": "...",
      "quote": "...",
      "reason": "...",
      "question": "..."
    }
  ]
}"""

_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*\n?(.*?)\n?```$", re.DOTALL | re.IGNORECASE)


def _clean_json_response(text: str) -> dict:
    """Strip optional markdown code fences and parse JSON into a dictionary."""
    if not text or not text.strip():
        raise ValueError("Empty response from LLM.")

    cleaned = text.strip()
    fence_match = _CODE_FENCE_RE.match(cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    parsed: Any = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("LLM JSON response must be an object.")
    return parsed


def deterministic_lexicon_scan(raw_text: str) -> List[dict]:
    """Scan raw_text for vague terms via lexicon.scan_vague_terms."""
    return scan_vague_terms(raw_text)


def extract_with_llm(raw_text: str) -> dict:
    """Extract confirmed scope items and unclear terms using the Google GenAI SDK."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_key_here":
        raise RuntimeError("GEMINI_API_KEY is not configured; using deterministic fallback.")

    if genai is None or types is None:
        raise RuntimeError("google-genai SDK is not installed; using deterministic fallback.")

    model_name = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model=model_name,
        contents=raw_text,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            temperature=0.0,
            response_mime_type="application/json",
        ),
    )

    parsed = _clean_json_response(getattr(response, "text", "") or "")
    confirmed = parsed.get("confirmed", [])
    unclear = parsed.get("unclear", [])
    if not isinstance(confirmed, list) or not isinstance(unclear, list):
        raise ValueError("LLM JSON must contain list fields 'confirmed' and 'unclear'.")

    return {
        "confirmed": confirmed,
        "unclear": unclear,
    }


__all__ = [
    "DEFAULT_GEMINI_MODEL",
    "SYSTEM_PROMPT",
    "VAGUE_LEXICON",
    "_clean_json_response",
    "deterministic_lexicon_scan",
    "extract_with_llm",
]
