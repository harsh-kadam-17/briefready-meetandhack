from typing import List, Literal, Optional

from pydantic import BaseModel, PrivateAttr, model_validator

MAX_INPUT_CHARS = 5000
EMPTY_INPUT_ERROR = "Please paste a client request to analyze."

RiskLevel = Literal["High", "Medium", "Low"]

ScopeArea = Literal[
    "page_count",
    "core_features",
    "content_ownership",
    "target_deadline",
    "responsiveness",
    "revisions",
    "definition_of_done",
]


class AnalyzeRequest(BaseModel):
    """Incoming client request payload to analyze for explicit scope and silent assumptions."""

    raw_text: str
    _original_char_count: int = PrivateAttr(default=0)
    _was_truncated: bool = PrivateAttr(default=False)

    @model_validator(mode="after")
    def validate_and_cap_raw_text(self) -> "AnalyzeRequest":
        if not self.raw_text.strip():
            raise ValueError(EMPTY_INPUT_ERROR)

        self._original_char_count = len(self.raw_text)
        if self._original_char_count > MAX_INPUT_CHARS:
            self.raw_text = self.raw_text[:MAX_INPUT_CHARS]
            self._was_truncated = True
        else:
            self._was_truncated = False
        return self

    @property
    def original_char_count(self) -> int:
        return self._original_char_count

    @property
    def was_truncated(self) -> bool:
        return self._was_truncated


class ConfirmedItem(BaseModel):
    id: str
    category: str
    statement: str
    quote: str
    scope_area: Optional[ScopeArea] = None


class UnclearItem(BaseModel):
    id: str
    term: str
    quote: str
    reason: str
    question: str


class MissingItem(BaseModel):
    id: str
    scope_area: ScopeArea
    label: str
    reason: str


class AssumptionEntry(BaseModel):
    id: str
    assumption: str
    risk: RiskLevel
    reason: str
    question: str
    scope_area: Optional[ScopeArea] = None
    source: Literal["rule", "demoted_llm"]


class DraftBrief(BaseModel):
    project_summary: str
    deliverables: List[str]
    constraints_and_dates: List[str]
    content_ownership: str
    responsiveness: str
    revisions: str
    definition_of_done: str


class MetaInfo(BaseModel):
    fallback_used: bool
    input_char_count: int
    was_truncated: bool
    processing_ms: int


class AnalyzeResponse(BaseModel):
    confirmed: List[ConfirmedItem]
    unclear: List[UnclearItem]
    missing: List[MissingItem]
    assumption_ledger: List[AssumptionEntry]
    client_questions: List[str]
    draft_brief: DraftBrief
    meta: MetaInfo
