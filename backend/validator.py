from typing import Any, Dict, List, Sequence, Tuple, Union
import uuid

from schemas import AssumptionEntry, ConfirmedItem, UnclearItem


def _normalize(text: str) -> str:
    """Lowercase text and collapse all whitespace runs into single spaces."""
    if not text:
        return ""
    return " ".join(text.lower().split())


def _new_id(prefix: str) -> str:
    """Generate a short unique identifier with the given prefix."""
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


def _build_demotion_question(statement: str) -> str:
    """Build a polite clarifying question for an unverified confirmed claim."""
    cleaned = statement.strip().rstrip(".?!")
    if not cleaned:
        return "Could you clarify and confirm this requirement in your request?"
    lowered_first = cleaned[0].lower() + cleaned[1:] if len(cleaned) > 1 else cleaned.lower()
    return f"Could you please confirm whether \"{lowered_first}\" is an explicit requirement for this project?"


def quote_exists_in_text(quote: str, raw_text: str) -> bool:
    """Return True if quote appears in raw_text after case-insensitive whitespace normalization."""
    normalized_quote = _normalize(quote)
    normalized_text = _normalize(raw_text)
    if not normalized_quote or not normalized_text:
        return False
    return normalized_quote in normalized_text


def validate_extractions(
    raw_text: str,
    llm_confirmed: Sequence[Union[ConfirmedItem, Dict[str, Any]]],
    llm_unclear: Sequence[Union[UnclearItem, Dict[str, Any]]],
) -> Tuple[List[ConfirmedItem], List[UnclearItem], List[AssumptionEntry]]:
    """Verify extracted quotes against raw_text and demote ungrounded confirmed claims.

    Confirmed items whose quote cannot be matched in raw_text are removed from
    confirmed and converted into high-risk AssumptionEntry records with
    source="demoted_llm". Unclear items without a matching quote are dropped.
    """
    verified_confirmed: List[ConfirmedItem] = []
    verified_unclear: List[UnclearItem] = []
    demoted_assumptions: List[AssumptionEntry] = []

    for raw_item in llm_confirmed:
        item = (
            raw_item
            if isinstance(raw_item, ConfirmedItem)
            else ConfirmedItem.model_validate(raw_item)
        )
        if quote_exists_in_text(item.quote, raw_text):
            verified_confirmed.append(item.model_copy(update={"id": _new_id("conf")}))
        else:
            demoted_assumptions.append(
                AssumptionEntry(
                    id=_new_id("asm"),
                    assumption=item.statement,
                    risk="High",
                    reason=(
                        f"Unverified claim in '{item.category}': the cited quote "
                        "was not found verbatim in the client request, so it was "
                        "demoted to prevent a silent assumption."
                    ),
                    question=_build_demotion_question(item.statement),
                    scope_area=item.scope_area,
                    source="demoted_llm",
                )
            )

    for raw_item in llm_unclear:
        item = (
            raw_item
            if isinstance(raw_item, UnclearItem)
            else UnclearItem.model_validate(raw_item)
        )
        if quote_exists_in_text(item.quote, raw_text):
            verified_unclear.append(item.model_copy(update={"id": _new_id("unc")}))

    return verified_confirmed, verified_unclear, demoted_assumptions
