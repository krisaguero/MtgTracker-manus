import copy
import json
import math
import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from update_precon_radar_ledger import FeedError, extract_feed, update_file


VALID = {
    "lastUpdated": "2026-12-16T08:41:00-07:00",
    "posture": "Upgrade selectively",
    "rulesetVersion": "CFP-2026.4",
    "budgetRules": {"defaultDailySpend": 0, "maxDeliveredBudget": 15, "pennyWatchCeiling": 1, "budgetUpgradeCeiling": 3, "preferredFinish": "Cheapest Nonfoil"},
    "mechanicsAndRules": [{"id": "m1", "name": "Flow", "type": "New Mechanic", "status": "Unconfirmed", "impactedPrecons": ["Deck"]}],
    "victories": [{"date": "2026-12-16", "type": "Test", "title": "Title", "description": "Description"}],
    "trackedCards": [
        {"cardName": f"Card {index}", "collectorNumber": f"SET #{index}", "finish": "nonfoil", "targetPrecons": ["Deck"], "firstSeenDate": "2026-12-16", "reportsMentioned": 1, "firstPrice": 0.1, "latestPrice": 0.2, "status": "Buy for play", "notes": "Note"}
        for index in range(1, 19)
    ],
}


def document(feed=VALID, heading="Section 5: Live JSON Feed (precon-radar-ledger.json)"):
    return f"Apps Script\n{heading}\n{json.dumps(feed, allow_nan=True)}\nSection 6: trailing text\n"


class LedgerTests(unittest.TestCase):
    def test_extracts_actual_heading_not_similar_earlier_text(self):
        text = "Section 5: Live JSON Feed (precon-radar-ledger.json)\nnot json\n" + document()
        self.assertEqual(extract_feed(text)["lastUpdated"], VALID["lastUpdated"])

    def test_parses_actual_current_public_feed(self):
        path = Path(__file__).parents[2] / "client/public/data/precon-radar-ledger.json"
        feed = extract_feed("Section 5: Live JSON Feed (precon-radar-ledger.json)\n" + path.read_text())
        self.assertTrue(feed["lastUpdated"])
        self.assertEqual(len(feed["trackedCards"]), 18)

    def test_rejects_wrong_tracked_card_count_and_duplicate_printing(self):
        too_few = copy.deepcopy(VALID)
        too_few["trackedCards"] = too_few["trackedCards"][:-1]
        with self.assertRaises(FeedError):
            extract_feed(document(too_few))

        duplicates = copy.deepcopy(VALID)
        duplicates["trackedCards"][1] = copy.deepcopy(duplicates["trackedCards"][0])
        with self.assertRaises(FeedError):
            extract_feed(document(duplicates))

    def test_allows_schema_optional_mechanic_fields(self):
        feed = copy.deepcopy(VALID)
        feed["mechanicsAndRules"][0].update({
            "sourceSet": "SET",
            "projectedRelease": "2027-01-01",
            "effectiveDate": "2026-12-16",
            "rulesText": "Draw a card.",
            "changes": {"added": ["Card"], "summary": "Text"},
            "strategicNotes": "Note",
        })
        self.assertEqual(extract_feed(document(feed))["mechanicsAndRules"][0]["changes"]["added"], ["Card"])

    def test_rejects_invalid_shape_timestamp_optional_nested_and_numbers(self):
        cases = [
            {**VALID, "trackedCards": "nope"},
            {**VALID, "lastUpdated": "not-a-time"},
        ]
        for key, value in (("sourceSet", None), ("changes", {"bad": {"nested": True}}), ("impactedPrecons", [""])):
            bad = copy.deepcopy(VALID)
            bad["mechanicsAndRules"][0][key] = value
            cases.append(bad)
        for budget_key, value in (("defaultDailySpend", math.inf), ("maxDeliveredBudget", -1), ("pennyWatchCeiling", math.nan)):
            bad = copy.deepcopy(VALID)
            bad["budgetRules"][budget_key] = value
            cases.append(bad)
        bad = copy.deepcopy(VALID)
        bad["trackedCards"][0]["latestPrice"] = -0.01
        cases.append(bad)
        for bad in cases:
            with self.assertRaises(FeedError):
                extract_feed(document(bad))

    def test_rejects_nonfinite_json_constant(self):
        with self.assertRaises(FeedError):
            extract_feed(document().replace("0, \"maxDeliveredBudget\"", "NaN, \"maxDeliveredBudget\""))

    def test_newer_only_writes_and_stale_or_equal_preserves(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "feed.json"
            self.assertTrue(update_file(document(), target))
            original = target.read_text()
            for timestamp in ("2026-12-16T08:41:00Z", "2026-12-16T08:40:59-07:00"):
                candidate = {**VALID, "lastUpdated": timestamp}
                self.assertFalse(update_file(document(candidate), target))
                self.assertEqual(target.read_text(), original)
            newer = {**VALID, "lastUpdated": "2026-12-16T08:42:00-07:00"}
            self.assertTrue(update_file(document(newer), target))
            self.assertEqual(json.loads(target.read_text())["lastUpdated"], newer["lastUpdated"])

    def test_bad_source_preserves_existing_file(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "feed.json"
            update_file(document(), target)
            original = target.read_bytes()
            with self.assertRaises(FeedError):
                update_file("Section 5: Live JSON Feed (precon-radar-ledger.json)\n{\"lastUpdated\": \"bad\"}", target)
            self.assertEqual(target.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
