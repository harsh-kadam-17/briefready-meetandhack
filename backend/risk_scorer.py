import re
from typing import Dict, List, Tuple

from schemas import AssumptionEntry, RiskLevel, UnclearItem

RISK_ORDER: Dict[RiskLevel, int] = {
    "High": 0,
    "Medium": 1,
    "Low": 2,
}

_PUNCT_RE = re.compile(r"[^\w\s]")


def _comparison_key(text: str) -> str:
    """Normalize text for case-insensitive, punctuation-free duplicate detection."""
    stripped = _PUNCT_RE.sub(" ", text)
    return " ".join(stripped.lower().split())


def _clean_question(question: str) -> str:
    """Format a question so it is cleanly spaced, capitalized, and ends with '?'."""
    normalized = " ".join(question.strip().split())
    if not normalized:
        return ""

    cleaned = normalized.rstrip(".!;:,- ")
    if not cleaned:
        return ""

    if not cleaned.endswith("?"):
        cleaned = f"{cleaned}?"

    if cleaned[0].islower():
        cleaned = cleaned[0].upper() + cleaned[1:]

    return cleaned


def _cleanliness_score(raw_question: str) -> Tuple[int, int, int, int]:
    """Score raw question cleanliness so the most polished duplicate wins."""
    stripped = raw_question.strip()
    collapsed = " ".join(stripped.split())
    return (
        1 if stripped.endswith("?") else 0,
        1 if stripped[:1].isupper() else 0,
        1 if stripped == collapsed else 0,
        -abs(len(stripped) - len(collapsed)),
    )


def sort_assumption_ledger(ledger: List[AssumptionEntry]) -> List[AssumptionEntry]:
    """Sort assumptions strictly High -> Medium -> Low while preserving order within each level."""
    return sorted(ledger, key=lambda entry: RISK_ORDER.get(entry.risk, 99))


def prioritize_client_questions(
    ledger: List[AssumptionEntry],
    unclear: List[UnclearItem],
) -> List[str]:
    """Collect, prioritize (High -> Medium -> Low -> Unclear), and deduplicate client questions."""
    sorted_ledger = sort_assumption_ledger(ledger)
    raw_candidates = [entry.question for entry in sorted_ledger] + [
        item.question for item in unclear
    ]

    ordered_keys: List[str] = []
    best_by_key: Dict[str, Tuple[Tuple[int, int, int, int], str]] = {}

    for raw in raw_candidates:
        cleaned = _clean_question(raw)
        if not cleaned:
            continue
        key = _comparison_key(cleaned)
        if not key:
            continue

        score = _cleanliness_score(raw)
        if key not in best_by_key:
            ordered_keys.append(key)
            best_by_key[key] = (score, cleaned)
        else:
            existing_score, _ = best_by_key[key]
            if score > existing_score:
                best_by_key[key] = (score, cleaned)

    return [best_by_key[key][1] for key in ordered_keys]
