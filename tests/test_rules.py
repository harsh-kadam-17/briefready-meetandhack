import unittest

from rules import (
    RISK_PRIORITY,
    SCOPE_RULES,
    UNRESOLVED_TEXT,
    apply_scope_rules,
    build_draft_brief,
    deduplicate_questions,
)
from schemas import AssumptionEntry, ConfirmedItem


class RulesTests(unittest.TestCase):
    def test_scope_rules_cover_all_seven_areas(self) -> None:
        expected_areas = {
            "page_count",
            "core_features",
            "content_ownership",
            "target_deadline",
            "responsiveness",
            "revisions",
            "definition_of_done",
        }
        self.assertEqual(set(SCOPE_RULES.keys()), expected_areas)
        self.assertEqual(SCOPE_RULES["page_count"]["risk"], "High")
        self.assertEqual(SCOPE_RULES["core_features"]["risk"], "High")
        self.assertEqual(SCOPE_RULES["content_ownership"]["risk"], "High")
        self.assertEqual(SCOPE_RULES["target_deadline"]["risk"], "High")
        self.assertEqual(SCOPE_RULES["responsiveness"]["risk"], "Medium")
        self.assertEqual(SCOPE_RULES["revisions"]["risk"], "Medium")
        self.assertEqual(SCOPE_RULES["definition_of_done"]["risk"], "Medium")

        for area, spec in SCOPE_RULES.items():
            for key in ("label", "assumption", "risk", "reason", "question"):
                self.assertTrue(spec[key], f"Missing {key} for {area}")

    def test_apply_scope_rules_and_risk_sorting(self) -> None:
        confirmed = [
            ConfirmedItem(
                id="conf-11111111",
                category="Page Count",
                statement="5-page website",
                quote="5-page website",
                scope_area="page_count",
            )
        ]
        demoted = [
            AssumptionEntry(
                id="asm-demoted1",
                assumption="Includes Stripe integration",
                risk="High",
                reason="Unverified quote",
                question="Do you need Stripe?",
                scope_area="core_features",
                source="demoted_llm",
            ),
            AssumptionEntry(
                id="asm-demoted2",
                assumption="Minimal animation polish",
                risk="Low",
                reason="Unverified quote",
                question="Are animations needed?",
                scope_area=None,
                source="demoted_llm",
            ),
        ]

        missing, ledger = apply_scope_rules(confirmed, demoted)

        missing_areas = {item.scope_area for item in missing}
        self.assertNotIn("page_count", missing_areas)
        self.assertEqual(len(missing), 6)
        self.assertEqual(len(ledger), 6 + 2)

        rule_entries = [entry for entry in ledger if entry.source == "rule"]
        demoted_entries = [entry for entry in ledger if entry.source == "demoted_llm"]
        self.assertEqual(len(rule_entries), 6)
        self.assertEqual(len(demoted_entries), 2)

        priorities = [RISK_PRIORITY[entry.risk] for entry in ledger]
        self.assertEqual(priorities, sorted(priorities))

    def test_build_draft_brief_marks_unresolved_fields_to_be_confirmed(self) -> None:
        empty_brief = build_draft_brief([])
        self.assertEqual(empty_brief.project_summary, UNRESOLVED_TEXT)
        self.assertEqual(empty_brief.deliverables, [UNRESOLVED_TEXT])
        self.assertEqual(empty_brief.constraints_and_dates, [UNRESOLVED_TEXT])
        self.assertEqual(empty_brief.content_ownership, UNRESOLVED_TEXT)
        self.assertEqual(empty_brief.responsiveness, UNRESOLVED_TEXT)
        self.assertEqual(empty_brief.revisions, UNRESOLVED_TEXT)
        self.assertEqual(empty_brief.definition_of_done, UNRESOLVED_TEXT)

        partial = [
            ConfirmedItem(
                id="conf-12345678",
                category="Page Count",
                statement="5-page marketing website",
                quote="5-page marketing website",
                scope_area="page_count",
            ),
            ConfirmedItem(
                id="conf-87654321",
                category="Revisions",
                statement="Includes 2 rounds of revisions",
                quote="2 rounds of revisions",
                scope_area="revisions",
            ),
        ]
        partial_brief = build_draft_brief(partial)
        self.assertIn("5-page marketing website", partial_brief.project_summary)
        self.assertEqual(len(partial_brief.deliverables), 1)
        self.assertIn("5-page marketing website", partial_brief.deliverables[0])
        self.assertEqual(partial_brief.constraints_and_dates, [UNRESOLVED_TEXT])
        self.assertEqual(partial_brief.content_ownership, UNRESOLVED_TEXT)
        self.assertEqual(partial_brief.responsiveness, UNRESOLVED_TEXT)
        self.assertIn("2 rounds of revisions", partial_brief.revisions)
        self.assertEqual(partial_brief.definition_of_done, UNRESOLVED_TEXT)

    def test_deduplicate_questions_case_insensitive_preserves_order(self) -> None:
        questions = [
            "What is your target launch date?",
            "  what is your target launch date? ",
            "",
            "How many pages do you need?",
            "HOW MANY PAGES DO YOU NEED?",
            "Who will write the copy?",
        ]
        self.assertEqual(
            deduplicate_questions(questions),
            [
                "What is your target launch date?",
                "How many pages do you need?",
                "Who will write the copy?",
            ],
        )


if __name__ == "__main__":
    unittest.main()
