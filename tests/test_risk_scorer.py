from pathlib import Path
import sys
import unittest

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from risk_scorer import (  # noqa: E402
    RISK_ORDER,
    prioritize_client_questions,
    sort_assumption_ledger,
)
from schemas import AssumptionEntry, UnclearItem  # noqa: E402


class RiskScorerTests(unittest.TestCase):
    def test_risk_order_constant(self) -> None:
        self.assertEqual(RISK_ORDER, {"High": 0, "Medium": 1, "Low": 2})

    def test_sort_assumption_ledger_preserves_order_within_risk(self) -> None:
        entries = [
            AssumptionEntry(
                id="asm-low-1",
                assumption="Low 1",
                risk="Low",
                reason="r",
                question="Low question 1?",
                source="rule",
            ),
            AssumptionEntry(
                id="asm-med-1",
                assumption="Med 1",
                risk="Medium",
                reason="r",
                question="Med question 1?",
                source="rule",
            ),
            AssumptionEntry(
                id="asm-high-1",
                assumption="High 1",
                risk="High",
                reason="r",
                question="High question 1?",
                source="rule",
            ),
            AssumptionEntry(
                id="asm-med-2",
                assumption="Med 2",
                risk="Medium",
                reason="r",
                question="Med question 2?",
                source="demoted_llm",
            ),
            AssumptionEntry(
                id="asm-high-2",
                assumption="High 2",
                risk="High",
                reason="r",
                question="High question 2?",
                source="demoted_llm",
            ),
        ]

        sorted_entries = sort_assumption_ledger(entries)
        self.assertEqual(
            [e.id for e in sorted_entries],
            ["asm-high-1", "asm-high-2", "asm-med-1", "asm-med-2", "asm-low-1"],
        )

    def test_prioritize_client_questions_order_dedup_and_clean_format(self) -> None:
        ledger = [
            AssumptionEntry(
                id="asm-1",
                assumption="Low",
                risk="Low",
                reason="r",
                question="Do you have brand colors.",
                source="rule",
            ),
            AssumptionEntry(
                id="asm-2",
                assumption="High",
                risk="High",
                reason="r",
                question="  what is your target launch date  ",
                source="rule",
            ),
            AssumptionEntry(
                id="asm-3",
                assumption="Medium",
                risk="Medium",
                reason="r",
                question="How many revision rounds do you need?",
                source="rule",
            ),
        ]
        unclear = [
            UnclearItem(
                id="unc-1",
                term="ASAP",
                quote="ASAP",
                reason="r",
                question="What is your target launch date?",
            ),
            UnclearItem(
                id="unc-2",
                term="modern",
                quote="modern",
                reason="r",
                question="Could you share 2-3 reference websites!",
            ),
            UnclearItem(
                id="unc-3",
                term="empty",
                quote="empty",
                reason="r",
                question="   ",
            ),
        ]

        questions = prioritize_client_questions(ledger, unclear)
        self.assertEqual(
            questions,
            [
                "What is your target launch date?",
                "How many revision rounds do you need?",
                "Do you have brand colors?",
                "Could you share 2-3 reference websites?",
            ],
        )
        for q in questions:
            self.assertTrue(q.endswith("?"))
            self.assertTrue(q[0].isupper())


if __name__ == "__main__":
    unittest.main()
