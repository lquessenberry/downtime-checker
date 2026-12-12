"""Checks for the dam-break simulator data and model."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "globalstatus" / "sims" / "dambreak.json"
JS = ROOT / "globalstatus" / "dambreak-sim.js"
INDEX = ROOT / "globalstatus" / "index.html"
URLISH = re.compile(r"https?://|www\.", re.I)
ADVICE = re.compile(r"ignit|weaken|how to|weakness|sabotage", re.I)


def strings(obj):
    if isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, str):
        yield obj


class DamBreakData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.loads(DATA.read_text(encoding="utf-8"))

    def test_wording(self):
        self.assertIn("not a prediction", self.d["disclaimer"])
        self.assertTrue(self.d["method"])
        self.assertTrue(self.d["checks"])
        self.assertTrue(self.d["safety"])
        blob = "\n".join(self.d["method"] + self.d["checks"] + self.d["safety"])
        self.assertIn("Froehlich", blob)
        self.assertIn("0.607", blob)
        self.assertIn("1.4", blob)
        self.assertIn("1.0", blob)
        self.assertIn("50 km", blob)
        self.assertIn("Graham", blob)
        self.assertIn("10 feet", blob)
        self.assertIn("2025", blob)
        self.assertIn("Teton", blob)
        self.assertIn("Johnstown", blob)
        self.assertIn("Malpasset", blob)
        self.assertIn("Banqiao", blob)
        self.assertIn("2.3 million", blob)
        self.assertIn("2,209", blob)
        self.assertIn("423", blob)
        self.assertIn("26,000", blob)
        body = {k: v for k, v in self.d.items() if k != "sources"}
        for text in strings(body):
            self.assertIsNone(URLISH.search(text), text[:80])
            self.assertIsNone(ADVICE.search(text), text[:80])
            self.assertNotRegex(text, r"\bWorld\b", text[:80])
        page = JS.read_text(encoding="utf-8")
        self.assertIsNone(ADVICE.search(page), "advice wording in dambreak-sim.js")
        self.assertNotRegex(page, r"\bWorld\b")
        self.assertNotIn("operating dams are", page.lower())
        html = INDEX.read_text(encoding="utf-8")
        self.assertIn('data-sim-toggle="dambreak"', html)
        self.assertRegex(html, r"/dambreak-sim\.js\?v=2026\d{4}[a-z0-9]+")
        self.assertRegex(html, r"/dambreak-sim\.css\?v=2026\d{4}[a-z0-9]+")
        sw = (ROOT / "globalstatus" / "sw.js").read_text(encoding="utf-8")
        self.assertRegex(sw, r'var CACHE = "gs-splash-[^"]+"')

    def test_sources_are_title_and_publisher(self):
        self.assertTrue(self.d["sources"])
        for src in self.d["sources"]:
            self.assertEqual(set(src), {"title", "publisher"})
        for text in strings(self.d):
            self.assertIsNone(URLISH.search(text), text[:80])

    def test_model(self):
        script = ROOT / "scripts" / "sims" / "test_dambreak.js"
        out = subprocess.run(["node", str(script)], check=True, capture_output=True, text=True)
        self.assertIn("dambreak checks passed", out.stdout)


if __name__ == "__main__":
    unittest.main()
