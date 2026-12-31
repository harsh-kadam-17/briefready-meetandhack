import re
from typing import Dict, List, Set, Tuple

VAGUE_LEXICON: Dict[str, Tuple[str, str]] = {
    "modern": (
        "'Modern' is subjective and spans everything from minimalist layouts to heavy interactive animations.",
        "Could you share 2–3 reference websites that reflect the 'modern' look and feel you have in mind?",
    ),
    "simple": (
        "'Simple' describes desired ease of use rather than actual technical scope or excluded functionality.",
        "When you say 'simple', which exact pages and features must be included in v1, and what can stay out of scope?",
    ),
    "clean": (
        "'Clean' is a visual preference without concrete layout, typography, or whitespace guidelines.",
        "Do you have existing brand guidelines or visual examples that show the 'clean' style you prefer?",
    ),
    "quickly": (
        "'Quickly' implies urgency without establishing an agreed launch date or review turnaround.",
        "What target launch date are you aiming for, and how quickly will your team be able to review drafts?",
    ),
    "ASAP": (
        "'ASAP' does not define a specific calendar deadline or realistic milestone schedule.",
        "What is your ideal launch date, and is there a fixed event or deadline driving that timeline?",
    ),
    "urgent": (
        "'Urgent' signals high priority without specifying a target date or acceptable scope trade-offs.",
        "What exact date do you need this live by, and would you be open to a phased launch if needed?",
    ),
    "fast": (
        "'Fast' could mean a short delivery timeline, high page-load performance targets, or both.",
        "When you say 'fast', are you referring to the delivery timeline, site speed/performance targets, or both?",
    ),
    "scalable": (
        "'Scalable' can mean adding future pages, handling high traffic spikes, or building custom backend architecture.",
        "What growth or traffic volume do you anticipate over the next 12 months that the site should support?",
    ),
    "secure": (
        "'Secure' ranges from standard HTTPS and form validation to authentication, audits, or compliance standards.",
        "Beyond standard HTTPS and basic security best practices, are there specific compliance or authentication requirements?",
    ),
    "user-friendly": (
        "'User-friendly' is a broad UX goal without defined user flows, device priorities, or accessibility standards.",
        "Which key user actions matter most to your visitors, and are there accessibility standards (e.g., WCAG AA) we should meet?",
    ),
    "professional": (
        "'Professional' depends heavily on your industry, audience expectations, and brand voice.",
        "Who is your target audience, and could you share a couple of sites that feel 'professional' for your brand?",
    ),
    "affordable": (
        "'Affordable' does not communicate a concrete budget ceiling to guide scope and feature trade-offs.",
        "Do you have a target budget range in mind so we can recommend the right scope for it?",
    ),
    "good": (
        "'Good' lacks measurable acceptance criteria for design, copy, or performance sign-off.",
        "What specific outcomes or goals will tell you the new website is doing a 'good' job after launch?",
    ),
    "nice": (
        "'Nice' is a subjective descriptor that cannot be objectively verified during final approval.",
        "Could you share 1–2 examples of sites or designs you consider 'nice' so we align on visual direction?",
    ),
    "soon": (
        "'Soon' leaves the target delivery window open to different interpretations.",
        "Which specific week or date are you hoping to launch by when you say 'soon'?",
    ),
    "best": (
        "'Best' implies an undefined benchmark without clear priorities across cost, speed, or flexibility.",
        "Which priorities matter most for choosing the 'best' approach (budget, speed to launch, or ease of future updates)?",
    ),
}

_CANONICAL_TERMS: Dict[str, str] = {term.lower(): term for term in VAGUE_LEXICON}
_VAGUE_PATTERN = re.compile(
    r"\b(" + "|".join(re.escape(term) for term in sorted(VAGUE_LEXICON, key=len, reverse=True)) + r")\b",
    re.IGNORECASE,
)


def scan_vague_terms(raw_text: str) -> List[dict]:
    """Scan raw_text for vague lexicon terms using case-insensitive word boundaries."""
    if not raw_text or not raw_text.strip():
        return []

    matches: List[dict] = []
    seen_terms: Set[str] = set()

    for match in _VAGUE_PATTERN.finditer(raw_text):
        exact_quote = match.group(0)
        lowered = exact_quote.lower()
        if lowered in seen_terms:
            continue

        seen_terms.add(lowered)
        canonical_term = _CANONICAL_TERMS[lowered]
        reason, question = VAGUE_LEXICON[canonical_term]
        matches.append(
            {
                "term": canonical_term,
                "quote": exact_quote,
                "reason": reason,
                "question": question,
            }
        )

    return matches
