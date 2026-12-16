import json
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
    "trackedCards": [{"cardName": "Card", "collectorNumber": "SET #1", "finish": "nonfoil", "targetPrecons": ["Deck"], "firstSeenDate": "2026-12-16", "reportsMentioned": 1, "firstPrice": 0.1, "latestPrice": 0.2, "status": "Buy for play", "notes": "Note"}],
}


def document(feed=VALID, heading="Section 5: Live JSON Feed (precon-radar-ledger.json)"):
    return f"Apps Script\n{heading}\n{json.dumps(feed)}\nSection 6: trailing text\n"


class LedgerTests(unittest.TestCase):
    def test_extracts_actual_heading_not_similar_earlier_text(self):
        text = "Section 5: Live JSON Feed (precon-radar-ledger.json)\nnot json\n" + document()
        self.assertEqual(extract_feed(text)["lastUpdated"], VALID["lastUpdated"])

    def test_rejects_invalid_shape_and_timestamp(self):
        for bad in ({**VALID, "trackedCards": "nope"}, {**VALID, "lastUpdated": "not-a-time"}):
            with self.assertRaises(FeedError):
                extract_feed(document(bad))

    def test_newer_source_writes_and_stale_source_preserves(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "feed.json"
            self.assertTrue(update_file(document(), target))
            original = target.read_text()
            stale = {**VALID, "lastUpdated": "2026-12-16T08:40:59-07:00"}
            self.assertFalse(update_file(document(stale), target))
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
