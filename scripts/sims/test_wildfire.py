"""Checks for the wildfire simulator data and model."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "globalstatus" / "sims" / "wildfire.json"
JS = ROOT / "globalstatus" / "wildfire-sim.js"
URLISH = re.compile(r"https?://|www\.", re.I)
ADVICE = re.compile(r"ignit|suppress|arson|accelerant|how to", re.I)


def strings(obj):
    if isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, str):
        yield obj


class WildfireData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.loads(DATA.read_text(encoding="utf-8"))

    def test_wording(self):
        self.assertIn("not a prediction", self.d["disclaimer"])
        self.assertTrue(self.d["method"])
        self.assertTrue(self.d["checks"])
        self.assertTrue(self.d["safety"])
        blob = "\n".join(self.d["method"] + self.d["checks"] + self.d["safety"])
        self.assertIn("Anderson", blob)
        self.assertIn("Andrews", blob)
        self.assertIn("wide range", blob.lower())
        self.assertIn("spotting", blob.lower())
        self.assertIn("Camp", blob)
        self.assertIn("Tubbs", blob)
        self.assertIn("Marshall", blob)
        self.assertIn("Lahaina", blob)
        self.assertIn("5,636", blob)
        self.assertIn("5,643", blob)
        self.assertIn("does not give instructions for starting a fire", blob)
        self.assertIn("2025", blob)
        body = {k: v for k, v in self.d.items() if k != "sources"}
        for text in strings(body):
            self.assertIsNone(URLISH.search(text), text[:80])
            self.assertIsNone(ADVICE.search(text), text[:80])
            self.assertNotRegex(text, r"\bWorld\b", text[:80])
        page = JS.read_text(encoding="utf-8")
        self.assertIsNone(ADVICE.search(page), "advice wording in wildfire-sim.js")

    def test_sources_are_title_and_publisher(self):
        self.assertTrue(self.d["sources"])
        for src in self.d["sources"]:
            self.assertEqual(set(src), {"title", "publisher"})
        for text in strings(self.d):
            self.assertIsNone(URLISH.search(text), text[:80])

    def test_model(self):
        script = ROOT / "scripts" / "sims" / "test_wildfire.js"
        out = subprocess.run(["node", str(script)], check=True, capture_output=True, text=True)
        self.assertIn("wildfire checks passed", out.stdout)


if __name__ == "__main__":
    unittest.main()
