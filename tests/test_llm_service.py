import unittest

from llm_service import VAGUE_LEXICON, deterministic_lexicon_scan, extract_with_llm
from validator import quote_exists_in_text


class LlmServiceTests(unittest.TestCase):
    def test_vague_lexicon_contains_all_required_terms(self) -> None:
        expected = {
            "modern",
            "simple",
            "clean",
            "quickly",
            "ASAP",
            "urgent",
            "fast",
            "scalable",
            "secure",
            "user-friendly",
            "professional",
            "affordable",
            "good",
            "nice",
            "soon",
            "best",
        }
        self.assertEqual(set(VAGUE_LEXICON.keys()), expected)
        for term, pair in VAGUE_LEXICON.items():
            self.assertIsInstance(pair, tuple)
            self.assertEqual(len(pair), 2)
            reason, question = pair
            self.assertTrue(reason, f"Empty reason for {term}")
            self.assertTrue(question.endswith("?"), f"Expected question for {term}")

    def test_deterministic_lexicon_scan_word_boundaries_and_verbatim_quotes(self) -> None:
        raw = (
            "We need a Modern, user-friendly website asap.\n"
            "Keep it affordable and fast, and avoid goods or breakfast false positives."
        )
        results = deterministic_lexicon_scan(raw)
        matched_terms = {item["term"].lower() for item in results}

        self.assertEqual(
            matched_terms,
            {"modern", "user-friendly", "asap", "affordable", "fast"},
        )
        self.assertNotIn("good", matched_terms)

        for item in results:
            self.assertIn("term", item)
            self.assertIn("quote", item)
            self.assertIn("reason", item)
            self.assertIn("question", item)
            self.assertTrue(quote_exists_in_text(item["quote"], raw))

    def test_deterministic_lexicon_scan_empty_input(self) -> None:
        self.assertEqual(deterministic_lexicon_scan(""), [])
        self.assertEqual(deterministic_lexicon_scan("   \n "), [])

    def test_extract_with_llm_raises_expected_runtime_error(self) -> None:
        with self.assertRaises(RuntimeError) as ctx:
            extract_with_llm("Build a 5-page website")
        self.assertEqual(
            str(ctx.exception),
            "LLM provider not configured yet; using deterministic fallback.",
        )


if __name__ == "__main__":
    unittest.main()
