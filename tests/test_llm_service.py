import os
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import llm_service  # noqa: E402
from llm_service import (  # noqa: E402
    SYSTEM_PROMPT,
    VAGUE_LEXICON,
    _clean_json_response,
    deterministic_lexicon_scan,
    extract_with_llm,
)
from validator import quote_exists_in_text  # noqa: E402


class LlmServiceTests(unittest.TestCase):
    def test_system_prompt_contains_auditor_and_schema_rules(self) -> None:
        self.assertIn("strict scope auditor", SYSTEM_PROMPT.lower())
        self.assertIn("quote", SYSTEM_PROMPT)
        for area in (
            "page_count",
            "core_features",
            "content_ownership",
            "target_deadline",
            "responsiveness",
            "revisions",
            "definition_of_done",
        ):
            self.assertIn(area, SYSTEM_PROMPT)

    def test_clean_json_response_strips_markdown_fences(self) -> None:
        fenced = '```json\n{"confirmed": [], "unclear": []}\n```'
        self.assertEqual(_clean_json_response(fenced), {"confirmed": [], "unclear": []})

        plain_fence = '```\n{"confirmed": [{"quote": "5 pages"}], "unclear": []}\n```'
        self.assertEqual(
            _clean_json_response(plain_fence),
            {"confirmed": [{"quote": "5 pages"}], "unclear": []},
        )

        with self.assertRaises(ValueError):
            _clean_json_response("[]")

    def test_deterministic_lexicon_scan_delegates_to_lexicon(self) -> None:
        raw = "We need a Modern, user-friendly website asap."
        results = deterministic_lexicon_scan(raw)
        self.assertEqual([r["term"] for r in results], ["modern", "user-friendly", "ASAP"])
        for item in results:
            self.assertTrue(quote_exists_in_text(item["quote"], raw))
        self.assertEqual(len(VAGUE_LEXICON), 16)

    def test_extract_with_llm_raises_when_api_key_missing_or_placeholder(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                extract_with_llm("Build a 5-page website")

        with patch.dict(os.environ, {"GEMINI_API_KEY": "your_key_here"}, clear=True):
            with self.assertRaises(RuntimeError):
                extract_with_llm("Build a 5-page website")

    def test_extract_with_llm_calls_google_genai_sdk_and_parses_json(self) -> None:
        mock_response = SimpleNamespace(
            text='```json\n{"confirmed": [{"category": "Page Count", "statement": "5 pages", "quote": "5 pages", "scope_area": "page_count"}], "unclear": []}\n```'
        )
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = mock_response
        mock_genai = MagicMock()
        mock_genai.Client.return_value = mock_client
        mock_types = MagicMock()
        mock_types.GenerateContentConfig.side_effect = lambda **kwargs: kwargs

        with (
            patch.dict(os.environ, {"GEMINI_API_KEY": "real-test-key", "GEMINI_MODEL": "gemini-2.5-flash"}, clear=True),
            patch.object(llm_service, "genai", mock_genai),
            patch.object(llm_service, "types", mock_types),
        ):
            result = extract_with_llm("We need a website with 5 pages.")

        mock_genai.Client.assert_called_once_with(api_key="real-test-key")
        call_kwargs = mock_client.models.generate_content.call_args.kwargs
        self.assertEqual(call_kwargs["model"], "gemini-2.5-flash")
        self.assertEqual(call_kwargs["contents"], "We need a website with 5 pages.")
        self.assertEqual(call_kwargs["config"]["response_mime_type"], "application/json")
        self.assertLessEqual(call_kwargs["config"]["temperature"], 0.1)
        self.assertEqual(len(result["confirmed"]), 1)
        self.assertEqual(result["unclear"], [])


if __name__ == "__main__":
    unittest.main()
