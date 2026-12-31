from dataclasses import dataclass
import re
import time
from typing import Dict, List, Optional, Pattern, Set, Tuple

from schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    AssumptionEntry,
    ConfirmedItem,
    DraftBrief,
    MetaInfo,
    MissingItem,
    RiskLevel,
    ScopeArea,
    UnclearItem,
)

TBD_TEMPLATE = "TBD — not specified in client request (confirm before starting)."


@dataclass(frozen=True)
class ConfirmedRule:
    category: str
    scope_area: Optional[ScopeArea]
    pattern: Pattern[str]
    label: str


@dataclass(frozen=True)
class UnclearRule:
    term: str
    pattern: Pattern[str]
    risk: RiskLevel
    reason: str
    assumption: str
    question: str
    scope_area: Optional[ScopeArea] = None


@dataclass(frozen=True)
class MissingScopeRule:
    scope_area: ScopeArea
    label: str
    risk: RiskLevel
    reason: str
    assumption: str
    question: str


CONFIRMED_RULES: Tuple[ConfirmedRule, ...] = (
    ConfirmedRule(
        category="Page & Screen Scope",
        scope_area="page_count",
        pattern=re.compile(
            r"\b(?:\d+\s*(?:-\s*\d+\s*)?(?:pages?|screens?|views?|sections?)|"
            r"single[- ]page|one[- ]page|landing page|multi[- ]page)\b",
            re.IGNORECASE,
        ),
        label="Explicit page or screen scope mentioned",
    ),
    ConfirmedRule(
        category="Core Features",
        scope_area="core_features",
        pattern=re.compile(
            r"\b(?:contact form|signup|sign[- ]up|login|auth(?:entication)?|"
            r"dashboard|blog|cms|e-?commerce|checkout|shopping cart|payment|"
            r"stripe|booking|calendar|search|filter|admin panel|analytics|"
            r"newsletter|api integration|user profile)\b",
            re.IGNORECASE,
        ),
        label="Specific feature or integration requested",
    ),
    ConfirmedRule(
        category="Content Ownership",
        scope_area="content_ownership",
        pattern=re.compile(
            r"\b(?:(?:we|client|i|you|our team|your team)(?:'ll| will)?\s+"
            r"(?:provide|supply|write|handle|send|deliver|create)\s+"
            r"(?:all\s+|the\s+)?(?:copy|text|content|images|photos|videos|assets|branding|logo)|"
            r"(?:copy|content|brand guidelines|assets)\s+(?:is|are)\s+(?:ready|provided|supplied))\b",
            re.IGNORECASE,
        ),
        label="Content or asset ownership stated",
    ),
    ConfirmedRule(
        category="Target Deadline",
        scope_area="target_deadline",
        pattern=re.compile(
            r"\b(?:(?:by|before|due|launch(?:ing)?(?:\s+on)?|deadline(?:\s+is)?)\s+"
            r"(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}"
            r"|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?"
            r"|monday|tuesday|wednesday|thursday|friday|saturday|sunday"
            r"|end of (?:the )?(?:week|month|quarter)"
            r"|\d+\s+(?:days?|weeks?|months?))|"
            r"(?:in|within)\s+\d+\s+(?:days?|weeks?|months?))\b",
            re.IGNORECASE,
        ),
        label="Concrete timeline or target date specified",
    ),
    ConfirmedRule(
        category="Responsiveness & Devices",
        scope_area="responsiveness",
        pattern=re.compile(
            r"\b(?:mobile[- ]first|desktop and mobile|mobile and desktop|"
            r"desktop,\s*tablet,?\s*(?:and\s*)?mobile|ios and android|"
            r"cross[- ]browser|breakpoints?)\b",
            re.IGNORECASE,
        ),
        label="Target devices or breakpoints specified",
    ),
    ConfirmedRule(
        category="Revisions",
        scope_area="revisions",
        pattern=re.compile(
            r"\b(?:(?:\d+|one|two|three|four|five|unlimited)\s+(?:rounds?\s+of\s+)?revisions?|"
            r"revision\s+(?:rounds?|cycles?|limit))\b",
            re.IGNORECASE,
        ),
        label="Revision allowance stated",
    ),
    ConfirmedRule(
        category="Definition of Done",
        scope_area="definition_of_done",
        pattern=re.compile(
            r"\b(?:deployed to|hosted on|live on|staging|production|"
            r"handoff|handover|source code|figma files|acceptance criteria|"
            r"qa sign[- ]off|lighthouse)\b",
            re.IGNORECASE,
        ),
        label="Delivery or launch criteria specified",
    ),
    ConfirmedRule(
        category="Platform & Stack",
        scope_area=None,
        pattern=re.compile(
            r"\b(?:react|next\.?js|webflow|wordpress|shopify|tailwind|fastapi|vue|svelte)\b",
            re.IGNORECASE,
        ),
        label="Technology or platform preference mentioned",
    ),
    ConfirmedRule(
        category="Budget",
        scope_area=None,
        pattern=re.compile(r"\$\s*\d[\d,]*(?:\.\d{2})?\s*k?\b|\b\d+k\s+budget\b", re.IGNORECASE),
        label="Budget figure stated",
    ),
)

UNCLEAR_RULES: Tuple[UnclearRule, ...] = (
    UnclearRule(
        term="Unclear timeline urgency",
        pattern=re.compile(
            r"\b(?:asap|soon|as soon as possible|quickly|urgent(?:ly)?|right away)\b",
            re.IGNORECASE,
        ),
        risk="High",
        reason="Urgency words do not establish an agreed launch date or milestone schedule.",
        assumption="Client expects delivery within days rather than a standard multi-week schedule.",
        question="What is your exact target launch date, and are there any hard external milestones driving it?",
        scope_area="target_deadline",
    ),
    UnclearRule(
        term="Open-ended scope ('etc.' / 'and more')",
        pattern=re.compile(
            r"\b(?:etc\.?|and more|and so on|similar features?|stuff like that|things like that)\b",
            re.IGNORECASE,
        ),
        risk="High",
        reason="Open-ended phrasing leaves the exact feature list unbounded and invites scope creep.",
        assumption="Only the explicitly named items are included, while the client may expect additional features.",
        question="Could you list every specific page and feature required for v1 so nothing is implied by 'etc.'?",
        scope_area="core_features",
    ),
    UnclearRule(
        term="Unquantified scope ('a few' / 'several')",
        pattern=re.compile(
            r"\b(?:a few|several|some|couple of)\s+(?:pages?|screens?|features?|sections?|revisions?)\b",
            re.IGNORECASE,
        ),
        risk="Medium",
        reason="Approximate counts create mismatched expectations for effort and pricing.",
        assumption="Count is at the low end (2-3 items), whereas the client may expect more.",
        question="How many exact pages, sections, or revision rounds do you want included in this scope?",
        scope_area="page_count",
    ),
    UnclearRule(
        term="Vague simplicity ('simple' / 'basic')",
        pattern=re.compile(
            r"\b(?:simple|basic|minimal|lightweight)\b",
            re.IGNORECASE,
        ),
        risk="Medium",
        reason="'Simple' describes perceived UX, not technical complexity, edge cases, or integrations.",
        assumption="Standard static implementation without custom workflows, auth, or third-party integrations.",
        question="When you say 'simple', what specific actions must a user be able to complete, and what can be left out of v1?",
        scope_area="core_features",
    ),
    UnclearRule(
        term="Reference-only requirement ('similar to' / 'like')",
        pattern=re.compile(
            r"\b(?:similar to|just like|inspired by)\b",
            re.IGNORECASE,
        ),
        risk="Medium",
        reason="Comparing to another product does not clarify which behaviors, visuals, or features are in scope.",
        assumption="Only high-level layout inspiration is requested rather than full feature parity.",
        question="Which specific layouts or interactions from that reference do you want to adopt, and which are out of scope?",
        scope_area="core_features",
    ),
    UnclearRule(
        term="Unqualified 'responsive'",
        pattern=re.compile(r"\bresponsive\b", re.IGNORECASE),
        risk="Medium",
        reason="'Responsive' alone does not specify supported viewports, mobile-first priority, or browser matrix.",
        assumption="Standard desktop and modern mobile viewport adaptation without dedicated tablet or legacy browser QA.",
        question="Which devices and screen sizes (desktop, tablet, mobile) are highest priority for launch?",
        scope_area="responsiveness",
    ),
    UnclearRule(
        term="Subjective visual direction ('modern' / 'clean')",
        pattern=re.compile(
            r"\b(?:modern|clean|sleek|fresh|stunning|make it pop|user[- ]friendly|seamless|intuitive)\b",
            re.IGNORECASE,
        ),
        risk="Low",
        reason="Subjective adjectives cannot be objectively verified during final sign-off.",
        assumption="Standard contemporary layout conventions will satisfy brand expectations.",
        question="Do you have existing brand guidelines or 2-3 visual examples that represent the look and feel you want?",
        scope_area="definition_of_done",
    ),
    UnclearRule(
        term="Unspecified AI or automation",
        pattern=re.compile(
            r"\b(?:ai[- ]powered|smart|automated|automation)\b",
            re.IGNORECASE,
        ),
        risk="High",
        reason="AI and automation features vary widely in latency, accuracy, cost, and integration effort.",
        assumption="Basic rule-based automation rather than custom model training or external paid APIs.",
        question="What exact input, output, and trigger behavior is expected for the automated/AI functionality?",
        scope_area="core_features",
    ),
)

MISSING_SCOPE_RULES: Tuple[MissingScopeRule, ...] = (
    MissingScopeRule(
        scope_area="page_count",
        label="Page or Screen Count",
        risk="High",
        reason="No exact number or list of pages/screens was stated.",
        assumption="Assumed a small brochure site (1-5 pages) unless additional screens are specified.",
        question="How many distinct pages or screens are needed, and what are their names?",
    ),
    MissingScopeRule(
        scope_area="core_features",
        label="Core Features & Functionality",
        risk="High",
        reason="Required interactive features, forms, or integrations were not explicitly listed.",
        assumption="Assumed informational pages only with no custom backend workflows or third-party integrations.",
        question="What specific interactive features (forms, logins, payments, CMS, etc.) must work at launch?",
    ),
    MissingScopeRule(
        scope_area="content_ownership",
        label="Content & Asset Ownership",
        risk="High",
        reason="It is unclear who is responsible for writing copy, sourcing images, and providing brand assets.",
        assumption="Assumed the client will supply final copy, logo, and imagery before build starts.",
        question="Will you provide all final text copy, images, and brand assets, or do you need content creation included?",
    ),
    MissingScopeRule(
        scope_area="target_deadline",
        label="Target Launch Deadline",
        risk="High",
        reason="No specific delivery date or timeline constraint was provided.",
        assumption="Assumed a flexible timeline with no fixed external launch event.",
        question="When do you need this live, and when can kickoff and feedback reviews happen?",
    ),
    MissingScopeRule(
        scope_area="responsiveness",
        label="Device & Browser Support",
        risk="Medium",
        reason="Target devices, mobile breakpoints, and browser support expectations were not specified.",
        assumption="Assumed standard desktop and mobile responsiveness on current evergreen browsers.",
        question="Which devices, breakpoints, and browsers must be tested before launch?",
    ),
    MissingScopeRule(
        scope_area="revisions",
        label="Revisions & Feedback Rounds",
        risk="Medium",
        reason="The number of included revision rounds and approval turnaround time are unstated.",
        assumption="Assumed two consolidated rounds of revisions during design/build.",
        question="How many revision rounds are expected, and who gives final approval?",
    ),
    MissingScopeRule(
        scope_area="definition_of_done",
        label="Definition of Done & Handoff",
        risk="Medium",
        reason="Launch criteria, hosting/deployment responsibility, and final deliverables were not defined.",
        assumption="Assumed completion means deploying to your hosting account and handing over source files.",
        question="What defines 'done' for this project (staging sign-off, live deployment, source handoff, documentation)?",
    ),
)

RISK_ORDER: Dict[RiskLevel, int] = {"High": 0, "Medium": 1, "Low": 2}
REFERENCE_COMPARISON_PATTERN = re.compile(
    r"\b(?:similar to|just like|inspired by)\s+[A-Za-z0-9._-]+",
    re.IGNORECASE,
)


def _split_sentences(text: str) -> List[str]:
    parts = re.split(r"(?<=[.!?])\s+|\n+", text.strip())
    return [part.strip() for part in parts if part.strip()]


def _find_quote(sentences: List[str], pattern: Pattern[str], fallback_text: str) -> str:
    for sentence in sentences:
        if pattern.search(sentence):
            return sentence
    match = pattern.search(fallback_text)
    if match:
        start = max(0, match.start() - 40)
        end = min(len(fallback_text), match.end() + 40)
        return fallback_text[start:end].strip()
    return fallback_text[:120].strip()


def _dedupe_questions(entries: List[AssumptionEntry], unclear_items: List[UnclearItem]) -> List[str]:
    prioritized: List[Tuple[int, str]] = []
    for entry in entries:
        prioritized.append((RISK_ORDER[entry.risk], entry.question))
    for item in unclear_items:
        prioritized.append((1, item.question))

    prioritized.sort(key=lambda pair: pair[0])
    seen: Set[str] = set()
    questions: List[str] = []
    for _, question in prioritized:
        if question not in seen:
            seen.add(question)
            questions.append(question)
    return questions


def _build_draft_brief(
    sentences: List[str],
    confirmed: List[ConfirmedItem],
) -> DraftBrief:
    by_area: Dict[ScopeArea, List[str]] = {}
    extra_constraints: List[str] = []

    for item in confirmed:
        if item.scope_area is not None:
            by_area.setdefault(item.scope_area, []).append(item.quote)
        elif item.category in {"Platform & Stack", "Budget"}:
            extra_constraints.append(f"{item.category}: {item.quote}")

    summary_lead = sentences[0] if sentences else ""
    if len(summary_lead) > 220:
        summary_lead = summary_lead[:217].rstrip() + "..."
    project_summary = (
        f"Client request summary: \"{summary_lead}\" "
        f"({len(confirmed)} confirmed item(s); unconfirmed areas are marked TBD)."
    )

    deliverables: List[str] = []
    deliverables.extend(by_area.get("page_count", []))
    deliverables.extend(by_area.get("core_features", []))
    if not deliverables:
        deliverables = ["TBD — core pages and feature deliverables not yet confirmed."]

    constraints_and_dates: List[str] = []
    constraints_and_dates.extend(by_area.get("target_deadline", []))
    constraints_and_dates.extend(extra_constraints)
    if not constraints_and_dates:
        constraints_and_dates = ["TBD — no firm target deadline or constraints confirmed."]

    def _area_text(area: ScopeArea) -> str:
        quotes = by_area.get(area)
        return " | ".join(quotes) if quotes else TBD_TEMPLATE

    return DraftBrief(
        project_summary=project_summary,
        deliverables=deliverables,
        constraints_and_dates=constraints_and_dates,
        content_ownership=_area_text("content_ownership"),
        responsiveness=_area_text("responsiveness"),
        revisions=_area_text("revisions"),
        definition_of_done=_area_text("definition_of_done"),
    )


def analyze_request(request: AnalyzeRequest) -> AnalyzeResponse:
    """Run deterministic rule-based extraction to surface confirmed facts and silent assumptions."""
    start_time = time.perf_counter()
    text = request.raw_text
    sentences = _split_sentences(text)
    confirmed_scan_text = REFERENCE_COMPARISON_PATTERN.sub("", text)

    confirmed: List[ConfirmedItem] = []
    confirmed_areas: Set[ScopeArea] = set()

    for rule in CONFIRMED_RULES:
        match = rule.pattern.search(confirmed_scan_text)
        if not match:
            continue
        quote = _find_quote(sentences, rule.pattern, text)
        confirmed.append(
            ConfirmedItem(
                id=f"conf_{len(confirmed) + 1}",
                category=rule.category,
                statement=f"{rule.label} ({match.group(0).strip()}).",
                quote=quote,
                scope_area=rule.scope_area,
            )
        )
        if rule.scope_area is not None:
            confirmed_areas.add(rule.scope_area)

    unclear: List[UnclearItem] = []
    assumption_ledger: List[AssumptionEntry] = []

    for rule in UNCLEAR_RULES:
        if rule.scope_area == "responsiveness" and "responsiveness" in confirmed_areas:
            continue
        match = rule.pattern.search(text)
        if not match:
            continue
        quote = _find_quote(sentences, rule.pattern, text)
        matched_phrase = match.group(0).strip()
        unclear.append(
            UnclearItem(
                id=f"unc_{len(unclear) + 1}",
                term=f"{rule.term}: '{matched_phrase}'",
                quote=quote,
                reason=rule.reason,
                question=rule.question,
            )
        )
        assumption_ledger.append(
            AssumptionEntry(
                id=f"asm_{len(assumption_ledger) + 1}",
                assumption=rule.assumption,
                risk=rule.risk,
                reason=rule.reason,
                question=rule.question,
                scope_area=rule.scope_area,
                source="rule",
            )
        )

    missing: List[MissingItem] = []
    for scope_rule in MISSING_SCOPE_RULES:
        if scope_rule.scope_area in confirmed_areas:
            continue
        missing.append(
            MissingItem(
                id=f"miss_{len(missing) + 1}",
                scope_area=scope_rule.scope_area,
                label=scope_rule.label,
                reason=scope_rule.reason,
            )
        )
        assumption_ledger.append(
            AssumptionEntry(
                id=f"asm_{len(assumption_ledger) + 1}",
                assumption=scope_rule.assumption,
                risk=scope_rule.risk,
                reason=scope_rule.reason,
                question=scope_rule.question,
                scope_area=scope_rule.scope_area,
                source="rule",
            )
        )

    client_questions = _dedupe_questions(assumption_ledger, unclear)
    draft_brief = _build_draft_brief(sentences, confirmed)
    processing_ms = max(0, int((time.perf_counter() - start_time) * 1000))

    return AnalyzeResponse(
        confirmed=confirmed,
        unclear=unclear,
        missing=missing,
        assumption_ledger=assumption_ledger,
        client_questions=client_questions,
        draft_brief=draft_brief,
        meta=MetaInfo(
            fallback_used=False,
            input_char_count=request.original_char_count,
            was_truncated=request.was_truncated,
            processing_ms=processing_ms,
        ),
    )
