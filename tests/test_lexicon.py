from pathlib import Path
import sys
import unittest

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from lexicon import VAGUE_LEXICON, scan_vague_terms  # noqa: E402


class LexiconTests(unittest.TestCase):
    def test_vague_lexicon_has_all_16_terms(self) -> None:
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
        for term, entry in VAGUE_LEXICON.items():
            self.assertIsInstance(entry, tuple)
            self.assertEqual(len(entry), 2)
            reason, question = entry
            self.assertTrue(reason, f"Missing reason for {term}")
            self.assertTrue(question.endswith("?"), f"Expected question for {term}")

    def test_scan_vague_terms_exact_quote_word_boundaries_and_dedup(self) -> None:
        raw = (
            "We need a MODERN, user-friendly website asap! "
            "Also keep it modern and avoid goods or breakfast false matches."
        )
        results = scan_vague_terms(raw)

        self.assertEqual([item["term"] for item in results], ["modern", "user-friendly", "ASAP"])
        self.assertEqual([item["quote"] for item in results], ["MODERN", "user-friendly", "asap"])
        for item in results:
            self.assertIn(item["quote"], raw)
            self.assertTrue(item["reason"])
            self.assertTrue(item["question"])

    def test_scan_vague_terms_empty_input(self) -> None:
        self.assertEqual(scan_vague_terms(""), [])
        self.assertEqual(scan_vague_terms("   \n\t "), [])


if __name__ == "__main__":
    unittest.main()
