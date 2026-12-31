import re
from typing import Dict, List, Tuple

VAGUE_LEXICON: Dict[str, Tuple[str, str]] = {
    "modern": (
        "'Modern' is subjective and means different things across industries and brands.",
        "Could you share 2-3 reference websites whose visual style feels 'modern' to you?",
    ),
    "simple": (
        "'Simple' describes desired feel rather than technical complexity or excluded features.",
        "When you say 'simple', which exact features are essential for launch and what can be left out?",
    ),
    "clean": (
        "'Clean' is a subjective aesthetic preference without concrete layout or typography criteria.",
        "Do you have existing brand guidelines or examples that show the 'clean' layout you have in mind?",
    ),
    "quickly": (
        "'Quickly' expresses urgency without defining a target launch date or review turnaround.",
        "What exact date would you like to launch, and how quickly can your team review drafts?",
    ),
    "ASAP": (
        "'ASAP' does not establish an agreed delivery date or milestone schedule.",
        "What is your hard target date for launch, and is there a specific event driving that timeline?",
    ),
    "urgent": (
        "'Urgent' signals high priority without specifying actual deadlines or scope trade-offs.",
        "Which launch date is required, and are you open to a phased v1 release to hit it?",
    ),
    "fast": (
        "'Fast' can refer to either delivery timeline or page performance targets (such as Core Web Vitals).",
        "By 'fast', do you mean an accelerated delivery date, specific page-speed targets, or both?",
    ),
    "scalable": (
        "'Scalable' could mean supporting future pages, high traffic, CMS workflows, or custom architecture.",
        "What growth or traffic volume do you expect over the next 12 months that the site should support?",
    ),
    "secure": (
        "'Secure' spans basic HTTPS/headers up to compliance audits, authentication, or penetration testing.",
        "Beyond standard HTTPS and form validation, are there specific security or compliance requirements (e.g., SOC 2, HIPAA, GDPR)?",
    ),
    "user-friendly": (
        "'User-friendly' is a broad UX goal without measurable flows or accessibility criteria.",
        "Are there specific user journeys or accessibility standards (such as WCAG AA) we should prioritize?",
    ),
    "professional": (
        "'Professional' is subjective and depends on your target audience and brand tone.",
        "Who is your primary audience, and what tone or brand references best represent 'professional' to them?",
    ),
    "affordable": (
        "'Affordable' does not define an actual budget ceiling to guide scope and trade-offs.",
        "Do you have a target budget range in mind so we can tailor the scope accordingly?",
    ),
    "good": (
        "'Good' lacks objective acceptance criteria for design, copy, or performance sign-off.",
        "What specific outcomes or metrics will tell you the finished site is doing a 'good' job?",
    ),
    "nice": (
        "'Nice' is a subjective descriptor that cannot be verified objectively at handoff.",
        "Could you point to a couple of examples that capture the look and feel you consider 'nice'?",
    ),
    "soon": (
        "'Soon' leaves the launch window open to conflicting interpretations.",
        "Which calendar week or target date are you aiming for when you say 'soon'?",
    ),
    "best": (
        "'Best' implies an undefined standard or benchmark without clear evaluation criteria.",
        "What criteria matter most to you when choosing the 'best' approach (speed, cost, flexibility, or ease of editing)?",
    ),
}

_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")


def _extract_quote_for_span(raw_text: str, start: int, end: int) -> str:
    """Return the verbatim sentence or clause containing the matched span."""
    offset = 0
    for segment in _SENTENCE_SPLIT_RE.split(raw_text):
        seg_start = raw_text.find(segment, offset)
        if seg_start == -1:
            continue
        seg_end = seg_start + len(segment)
        offset = seg_end
        if seg_start <= start and end <= seg_end:
            stripped = segment.strip()
            if stripped:
                return stripped
    return raw_text[start:end]


def deterministic_lexicon_scan(raw_text: str) -> List[dict]:
    """Scan raw_text for vague lexicon terms using case-insensitive word boundaries."""
    if not raw_text or not raw_text.strip():
        return []

    findings: List[dict] = []
    for term, (reason, question) in VAGUE_LEXICON.items():
        pattern = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
        match = pattern.search(raw_text)
        if not match:
            continue

        findings.append(
            {
                "term": match.group(0),
                "quote": _extract_quote_for_span(raw_text, match.start(), match.end()),
                "reason": reason,
                "question": question,
            }
        )

    return findings


def extract_with_llm(raw_text: str) -> dict:
    """Placeholder stub for future LLM extraction integration (Gemini/OpenAI)."""
    raise RuntimeError("LLM provider not configured yet; using deterministic fallback.")
