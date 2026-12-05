"""Checks for globalstatus/sims/tornado.json (Tornado Simulator data)."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "globalstatus" / "sims" / "tornado.json"
URLISH = re.compile(r"https?://|www\.", re.I)
WIND = ["65–85", "86–110", "111–135", "136–165", "166–200", "over 200"]


def strings(obj):
    if isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, str):
        yield obj


class TornadoData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.loads(DATA.read_text(encoding="utf-8"))

    def test_six_ratings_with_official_winds(self):
        ef = self.d["ef"]
        self.assertEqual(len(ef), 6)
        for k, row in enumerate(ef):
            self.assertEqual(row["ef"], k)
            self.assertIn(WIND[k], row["wind"])
            self.assertGreater(row["width_m"], 0)

    def test_ranges_ordered_and_grow_with_rating(self):
        prev = 0
        for row in self.d["ef"]:
            for key in ("deaths_per_person", "injuries_per_person", "loss_per_person_usd"):
                r = row[key]
                self.assertGreaterEqual(r["hi"], r["lo"], key)
                self.assertGreaterEqual(r["lo"], 0, key)
            self.assertGreaterEqual(row["deaths_per_person"]["hi"], prev)
            prev = row["deaths_per_person"]["hi"]
            self.assertLessEqual(row["homes_destroyed_share"], row["homes_damaged_share"])
            self.assertLessEqual(row["homes_damaged_share"], 1)
            self.assertGreater(row["width_m"], 0)

    def test_adjustments(self):
        a = self.d["adjust"]
        self.assertGreater(a["night"]["deaths"], a["day"]["deaths"])
        self.assertGreaterEqual(a["unwarned"]["deaths_hi"], 1)
        self.assertGreaterEqual(a["unwarned"]["injuries"], 1)

    def test_sources_are_title_and_publisher_without_links(self):
        self.assertTrue(self.d["sources"])
        for s in self.d["sources"]:
            self.assertEqual(set(s), {"title", "publisher"})
        for text in strings(self.d):
            self.assertIsNone(URLISH.search(text), text[:80])

    def test_wording(self):
        self.assertIn("not a prediction", self.d["disclaimer"])
        # Source titles are proper names (e.g. Gridded Population of the World); the rest says Global.
        body = {k: v for k, v in self.d.items() if k != "sources"}
        for text in strings(body):
            self.assertNotRegex(text, r"\bWorld\b", text[:80])


if __name__ == "__main__":
    unittest.main()
