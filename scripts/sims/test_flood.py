"""Checks for the flood and sea-level simulator data and model."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "globalstatus" / "sims" / "flood.json"
JS = ROOT / "globalstatus" / "flood-sim.js"
INDEX = ROOT / "globalstatus" / "index.html"
URLISH = re.compile(r"https?://|www\.", re.I)
ADVICE = re.compile(r"ignit|breach|weaken|how to", re.I)


def strings(obj):
    if isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, str):
        yield obj


class FloodData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.loads(DATA.read_text(encoding="utf-8"))

    def test_wording(self):
        self.assertIn("not a prediction", self.d["disclaimer"])
        self.assertTrue(self.d["method"])
        self.assertTrue(self.d["checks"])
        self.assertTrue(self.d["safety"])
        blob = "\n".join(self.d["method"] + self.d["checks"] + self.d["safety"])
        self.assertIn("0.3 m", blob)
        self.assertIn("2.0 m", blob)
        self.assertIn("2100", blob)
        self.assertIn("2025", blob)
        self.assertIn("2150", blob)
        self.assertIn("Deaths", blob)
        self.assertIn("connected", blob.lower())
        self.assertIn("not a wave", blob.lower())
        self.assertIn("wide", blob.lower())
        self.assertIn("Charleston", blob)
        self.assertIn("Miami Beach", blob)
        self.assertIn("Norfolk", blob)
        body = {k: v for k, v in self.d.items() if k != "sources"}
        for text in strings(body):
            self.assertIsNone(URLISH.search(text), text[:80])
            self.assertIsNone(ADVICE.search(text), text[:80])
            self.assertNotRegex(text, r"\bWorld\b", text[:80])
        page = JS.read_text(encoding="utf-8")
        self.assertIsNone(ADVICE.search(page), "advice wording in flood-sim.js")
        self.assertNotRegex(page, r"\bWorld\b")
        html = INDEX.read_text(encoding="utf-8")
        self.assertIn('data-sim-toggle="flood"', html)
        self.assertRegex(html, r"/flood-sim\.js\?v=2026\d{4}[a-z0-9]+")
        self.assertRegex(html, r"/flood-sim\.css\?v=2026\d{4}[a-z0-9]+")
        sw = (ROOT / "globalstatus" / "sw.js").read_text(encoding="utf-8")
        self.assertRegex(sw, r'var CACHE = "gs-splash-[^"]+"')

    def test_sources_are_title_and_publisher(self):
        self.assertTrue(self.d["sources"])
        for src in self.d["sources"]:
            self.assertEqual(set(src), {"title", "publisher"})
        for text in strings(self.d):
            self.assertIsNone(URLISH.search(text), text[:80])

    def test_model(self):
        script = ROOT / "scripts" / "sims" / "test_flood.js"
        out = subprocess.run(["node", str(script)], check=True, capture_output=True, text=True)
        self.assertIn("flood checks passed", out.stdout)


if __name__ == "__main__":
    unittest.main()
