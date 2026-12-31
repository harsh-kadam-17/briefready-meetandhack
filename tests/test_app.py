import time
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from rules import RISK_PRIORITY, UNRESOLVED_TEXT
from schemas import AnalyzeResponse


class BriefReadyApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)

    def test_health_and_cors(self) -> None:
        response = self.client.get(
            "/health",
            headers={"Origin": "http://localhost:5173"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"status": "ok", "service": "briefready-api"},
        )
        self.assertEqual(
            response.headers.get("access-control-allow-origin"),
            "http://localhost:5173",
        )

    def test_empty_and_whitespace_return_400_custom_error(self) -> None:
        for bad_input in ("", "   ", "\n\t  "):
            response = self.client.post("/analyze", json={"raw_text": bad_input})
            self.assertEqual(response.status_code, 400)
            self.assertEqual(
                response.json(),
                {"error": "Please paste a client request to analyze."},
            )

    def test_fallback_mode_on_modern_quickly_prompt(self) -> None:
        prompt = "Build a modern website quickly."
        response = self.client.post("/analyze", json={"raw_text": prompt})
        self.assertEqual(response.status_code, 200)

        parsed = AnalyzeResponse.model_validate(response.json())
        self.assertTrue(parsed.meta.fallback_used)
        self.assertEqual(parsed.meta.input_char_count, len(prompt))
        self.assertFalse(parsed.meta.was_truncated)

        unclear_terms = {item.term.lower() for item in parsed.unclear}
        self.assertEqual(unclear_terms, {"modern", "quickly"})
        self.assertEqual(len(parsed.missing), 7)
        self.assertEqual(len(parsed.assumption_ledger), 7)
        self.assertEqual(parsed.draft_brief.project_summary, UNRESOLVED_TEXT)
        self.assertEqual(parsed.draft_brief.deliverables, [UNRESOLVED_TEXT])

        priorities = [RISK_PRIORITY[entry.risk] for entry in parsed.assumption_ledger]
        self.assertEqual(priorities, sorted(priorities))

    def test_5000_char_truncation_sets_was_truncated(self) -> None:
        long_text = "Build a modern website quickly. " + ("a" * 5100)
        response = self.client.post("/analyze", json={"raw_text": long_text})
        self.assertEqual(response.status_code, 200)

        parsed = AnalyzeResponse.model_validate(response.json())
        self.assertTrue(parsed.meta.was_truncated)
        self.assertEqual(parsed.meta.input_char_count, len(long_text))

    def test_llm_success_merges_and_validates_anti_hallucination(self) -> None:
        raw = "We need a 5-page website that looks modern and clean."
        mocked_llm_output = {
            "confirmed": [
                {
                    "category": "Page Count",
                    "statement": "5-page website requested",
                    "quote": "5-page website",
                    "scope_area": "page_count",
                },
                {
                    "category": "Revisions",
                    "statement": "Includes 3 rounds of revisions",
                    "quote": "3 rounds of revisions",
                    "scope_area": "revisions",
                },
            ],
            "unclear": [
                {
                    "term": "modern",
                    "quote": "looks modern and clean",
                    "reason": "Duplicate term from LLM",
                    "question": "LLM modern question?",
                },
                {
                    "term": "sleek",
                    "quote": "not in text",
                    "reason": "Hallucinated unclear item",
                    "question": "What does sleek mean?",
                },
            ],
        }

        with patch("main.extract_with_llm", return_value=mocked_llm_output):
            response = self.client.post("/analyze", json={"raw_text": raw})

        self.assertEqual(response.status_code, 200)
        parsed = AnalyzeResponse.model_validate(response.json())
        self.assertFalse(parsed.meta.fallback_used)
        self.assertEqual(len(parsed.confirmed), 1)
        self.assertEqual(parsed.confirmed[0].scope_area, "page_count")

        # 'modern' and 'clean' from deterministic scan; duplicate LLM 'modern' deduped; hallucinated 'sleek' dropped
        self.assertEqual({u.term.lower() for u in parsed.unclear}, {"modern", "clean"})

        # 'revisions' confirmed claim was hallucinated -> demoted to assumption ledger + still missing
        demoted = [a for a in parsed.assumption_ledger if a.source == "demoted_llm"]
        self.assertEqual(len(demoted), 1)
        self.assertEqual(demoted[0].risk, "High")

    def test_llm_timeout_triggers_fallback(self) -> None:
        def slow_llm(_: str) -> dict:
            time.sleep(0.2)
            return {"confirmed": [], "unclear": []}

        with patch("main.LLM_TIMEOUT_SECONDS", 0.05), patch("main.extract_with_llm", side_effect=slow_llm):
            response = self.client.post("/analyze", json={"raw_text": "Build a modern website."})

        self.assertEqual(response.status_code, 200)
        parsed = AnalyzeResponse.model_validate(response.json())
        self.assertTrue(parsed.meta.fallback_used)
        self.assertEqual({u.term.lower() for u in parsed.unclear}, {"modern"})


if __name__ == "__main__":
    unittest.main()
