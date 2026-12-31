from typing import Dict, List, Sequence, Set, Tuple, TypedDict
import uuid

from schemas import (
    AssumptionEntry,
    ConfirmedItem,
    DraftBrief,
    MissingItem,
    RiskLevel,
    ScopeArea,
)

UNRESOLVED_TEXT = "To be confirmed"

RISK_PRIORITY: Dict[RiskLevel, int] = {
    "High": 0,
    "Medium": 1,
    "Low": 2,
}


class ScopeRuleSpec(TypedDict):
    label: str
    assumption: str
    risk: RiskLevel
    reason: str
    question: str


SCOPE_RULES: Dict[ScopeArea, ScopeRuleSpec] = {
    "page_count": {
        "label": "Page Count & Site Structure",
        "assumption": "Assumed 5-page standard website",
        "risk": "High",
        "reason": "The request does not specify the number of pages or screens, which directly drives design and build effort.",
        "question": "Could you share how many pages or screens you need and what each page should cover?",
    },
    "core_features": {
        "label": "Core Features & Functionality",
        "assumption": "Assumed static pages + basic contact form",
        "risk": "High",
        "reason": "Specific interactive features, integrations, or workflows were not explicitly confirmed.",
        "question": "Which specific features or integrations (for example, forms, CMS, booking, login, or payments) are required for launch?",
    },
    "content_ownership": {
        "label": "Content & Asset Ownership",
        "assumption": "Client provides all copy, logo, and images",
        "risk": "High",
        "reason": "It is not specified who is responsible for writing copy and supplying brand assets or imagery.",
        "question": "Will your team provide all final copy, logos, and images, or would you like content creation included?",
    },
    "target_deadline": {
        "label": "Target Launch Deadline",
        "assumption": "ASAP/Urgent interpreted as 2 weeks from kickoff",
        "risk": "High",
        "reason": "No firm launch date or milestone schedule was stated in the client request.",
        "question": "Do you have a specific target launch date or upcoming event we should plan toward?",
    },
    "responsiveness": {
        "label": "Device & Responsive Support",
        "assumption": "Responsive desktop/tablet/mobile included",
        "risk": "Medium",
        "reason": "Supported devices, breakpoints, and browser compatibility requirements were not explicitly confirmed.",
        "question": "Which devices and screen sizes (desktop, tablet, mobile) are highest priority for testing and sign-off?",
    },
    "revisions": {
        "label": "Revision Rounds & Feedback",
        "assumption": "One consolidated round of revisions included",
        "risk": "Medium",
        "reason": "The number of included revision cycles and approval process were not stated.",
        "question": "How many rounds of revisions do you anticipate, and who will provide consolidated feedback?",
    },
    "definition_of_done": {
        "label": "Definition of Done & Handoff",
        "assumption": "Complete on live deployment, no ongoing maintenance",
        "risk": "Medium",
        "reason": "Final acceptance criteria, deployment ownership, and post-launch support expectations were not specified.",
        "question": "What does final completion look like for you (live deployment, staging sign-off, or source handoff), and do you need ongoing maintenance?",
    },
}


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


def apply_scope_rules(
    confirmed: Sequence[ConfirmedItem],
    demoted_assumptions: Sequence[AssumptionEntry],
) -> Tuple[List[MissingItem], List[AssumptionEntry]]:
    """Identify missing mandatory scope areas and produce a risk-sorted assumption ledger."""
    covered_areas: Set[ScopeArea] = {
        item.scope_area for item in confirmed if item.scope_area is not None
    }

    missing: List[MissingItem] = []
    rule_assumptions: List[AssumptionEntry] = []

    for scope_area, rule in SCOPE_RULES.items():
        if scope_area in covered_areas:
            continue

        missing.append(
            MissingItem(
                id=_new_id("miss"),
                scope_area=scope_area,
                label=rule["label"],
                reason=rule["reason"],
            )
        )
        rule_assumptions.append(
            AssumptionEntry(
                id=_new_id("asm"),
                assumption=rule["assumption"],
                risk=rule["risk"],
                reason=rule["reason"],
                question=rule["question"],
                scope_area=scope_area,
                source="rule",
            )
        )

    ledger = sorted(
        [*rule_assumptions, *demoted_assumptions],
        key=lambda entry: RISK_PRIORITY[entry.risk],
    )
    return missing, ledger


def build_draft_brief(confirmed: Sequence[ConfirmedItem]) -> DraftBrief:
    """Build a DraftBrief strictly from quote-verified confirmed items, marking gaps 'To be confirmed'."""
    if not confirmed:
        return DraftBrief(
            project_summary=UNRESOLVED_TEXT,
            deliverables=[UNRESOLVED_TEXT],
            constraints_and_dates=[UNRESOLVED_TEXT],
            content_ownership=UNRESOLVED_TEXT,
            responsiveness=UNRESOLVED_TEXT,
            revisions=UNRESOLVED_TEXT,
            definition_of_done=UNRESOLVED_TEXT,
        )

    by_area: Dict[ScopeArea, List[str]] = {}
    deliverables: List[str] = []
    constraints_and_dates: List[str] = []
    summary_parts: List[str] = []

    for item in confirmed:
        entry_text = f"{item.statement} (\"{item.quote}\")"
        summary_parts.append(item.statement)

        if item.scope_area is not None:
            by_area.setdefault(item.scope_area, []).append(entry_text)

        if item.scope_area in ("page_count", "core_features"):
            deliverables.append(entry_text)
        elif item.scope_area == "target_deadline":
            constraints_and_dates.append(entry_text)
        elif item.scope_area is None:
            lowered_cat = item.category.lower()
            if any(token in lowered_cat for token in ("date", "deadline", "budget", "constraint", "timeline")):
                constraints_and_dates.append(entry_text)
            else:
                deliverables.append(entry_text)

    def _area_or_tbc(area: ScopeArea) -> str:
        values = by_area.get(area)
        return " | ".join(values) if values else UNRESOLVED_TEXT

    return DraftBrief(
        project_summary="; ".join(summary_parts) if summary_parts else UNRESOLVED_TEXT,
        deliverables=deliverables if deliverables else [UNRESOLVED_TEXT],
        constraints_and_dates=constraints_and_dates if constraints_and_dates else [UNRESOLVED_TEXT],
        content_ownership=_area_or_tbc("content_ownership"),
        responsiveness=_area_or_tbc("responsiveness"),
        revisions=_area_or_tbc("revisions"),
        definition_of_done=_area_or_tbc("definition_of_done"),
    )


def deduplicate_questions(questions: List[str]) -> List[str]:
    """Deduplicate client questions case-insensitively while preserving order."""
    seen: Set[str] = set()
    result: List[str] = []
    for question in questions:
        cleaned = question.strip()
        if not cleaned:
            continue
        key = " ".join(cleaned.lower().split())
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result
