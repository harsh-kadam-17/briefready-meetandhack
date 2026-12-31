import re
import unittest

from schemas import ConfirmedItem, UnclearItem
from validator import _normalize, quote_exists_in_text, validate_extractions


class ValidatorTests(unittest.TestCase):
    def test_normalize_collapses_whitespace_and_lowercases(self) -> None:
        self.assertEqual(_normalize("  Hello \n\t  WORLD   Test  "), "hello world test")
        self.assertEqual(_normalize(""), "")
        self.assertEqual(_normalize("   \n\t "), "")

    def test_quote_exists_in_text(self) -> None:
        raw = "We need a 5-page\n  MARKETING   website\twith a contact form."
        self.assertTrue(quote_exists_in_text("5-Page marketing website", raw))
        self.assertTrue(quote_exists_in_text("  with   a   contact   form. ", raw))
        self.assertFalse(quote_exists_in_text("Stripe checkout", raw))
        self.assertFalse(quote_exists_in_text("", raw))
        self.assertFalse(quote_exists_in_text("   ", raw))
        self.assertFalse(quote_exists_in_text("anything", ""))

    def test_validate_extractions_verifies_and_demotes_hallucinations(self) -> None:
        raw = "We need a 5-page website by May 15. Make it modern and fast."
        confirmed = [
            ConfirmedItem(
                id="temp-1",
                category="Page & Screen Scope",
                statement="5-page website requested",
                quote="5-page   website",
                scope_area="page_count",
            ),
            ConfirmedItem(
                id="temp-2",
                category="Revisions",
                statement="Includes 3 rounds of revisions",
                quote="3 rounds of revisions",
                scope_area="revisions",
            ),
        ]
        unclear = [
            UnclearItem(
                id="temp-u1",
                term="modern",
                quote="Make it MODERN",
                reason="Subjective aesthetic term",
                question="Do you have brand guidelines?",
            ),
            UnclearItem(
                id="temp-u2",
                term="ASAP",
                quote="deliver ASAP",
                reason="Hallucinated unclear quote",
                question="What is your exact deadline?",
            ),
        ]

        verified_conf, verified_unc, demoted = validate_extractions(raw, confirmed, unclear)

        self.assertEqual(len(verified_conf), 1)
        self.assertRegex(verified_conf[0].id, r"^conf-[0-9a-f]{8}$")
        self.assertEqual(verified_conf[0].scope_area, "page_count")

        self.assertEqual(len(verified_unc), 1)
        self.assertRegex(verified_unc[0].id, r"^unc-[0-9a-f]{8}$")
        self.assertEqual(verified_unc[0].term, "modern")

        self.assertEqual(len(demoted), 1)
        self.assertRegex(demoted[0].id, r"^asm-[0-9a-f]{8}$")
        self.assertEqual(demoted[0].risk, "High")
        self.assertEqual(demoted[0].source, "demoted_llm")
        self.assertEqual(demoted[0].scope_area, "revisions")
        self.assertEqual(demoted[0].assumption, "Includes 3 rounds of revisions")
        self.assertTrue(len(demoted[0].reason) > 0)
        self.assertTrue(demoted[0].question.endswith("?"))

    def test_generated_ids_are_unique(self) -> None:
        raw = "Page one and page two. Also fast and clean."
        confirmed = [
            ConfirmedItem(id="1", category="Scope", statement="Page one", quote="page one"),
            ConfirmedItem(id="2", category="Scope", statement="Page two", quote="page two"),
        ]
        unclear = [
            UnclearItem(id="1", term="fast", quote="fast", reason="Vague", question="What speed?"),
            UnclearItem(id="2", term="clean", quote="clean", reason="Vague", question="What style?"),
        ]
        verified_conf, verified_unc, demoted = validate_extractions(raw, confirmed, unclear)
        self.assertEqual(len({c.id for c in verified_conf}), 2)
        self.assertEqual(len({u.id for u in verified_unc}), 2)
        self.assertEqual(demoted, [])


if __name__ == "__main__":
    unittest.main()
