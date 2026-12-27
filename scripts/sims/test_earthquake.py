"""Checks for the Earthquake Simulator data, model, historical presets and photos."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "globalstatus" / "sims" / "earthquake.json"
PHOTOS = ROOT / "globalstatus" / "assets" / "history" / "earthquake"
URLISH = re.compile(r"https?://|www\.", re.I)


def strings(obj):
    if isinstance(obj, dict):
        for v in obj.values():
            yield from strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from strings(v)
    elif isinstance(obj, str):
        yield obj


class EarthquakeData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.loads(DATA.read_text(encoding="utf-8"))

    def test_wording(self):
        self.assertIn("not a prediction", self.d["disclaimer"])
        for key in ("method", "checks", "safety"):
            self.assertTrue(self.d[key])
        for text in strings(self.d):
            self.assertIsNone(URLISH.search(text), text[:80])
            self.assertNotRegex(text, r"\bWorld\b", text[:80])

    def test_sources_are_title_and_publisher(self):
        self.assertTrue(self.d["sources"])
        for src in self.d["sources"]:
            self.assertEqual(set(src), {"title", "publisher"})

    def test_presets(self):
        self.assertEqual(len(self.d["presets"]), 18)
        self.assertEqual(self.d["presets"][0], "shaanxi")
        self.assertEqual(self.d["presets"][-5:], ["nankai", "cascadia", "tokyo", "sanandreas", "newmadrid"])

    def test_photos_are_webp(self):
        files = sorted(PHOTOS.glob("*.webp"))
        self.assertGreaterEqual(len(files), 36)
        for f in files:
            raw = f.read_bytes()
            self.assertEqual(raw[:4], b"RIFF", f.name)
            self.assertEqual(raw[8:12], b"WEBP", f.name)
            self.assertLessEqual(len(raw), 100 * 1024, f.name)
        self.assertEqual(list(PHOTOS.glob("*")), list(PHOTOS.glob("*.webp")))

    def test_model_and_wiring(self):
        script = ROOT / "scripts" / "sims" / "test_earthquake.js"
        out = subprocess.run(["node", str(script)], cwd=str(ROOT), capture_output=True, text=True, timeout=60)
        self.assertEqual(out.returncode, 0, out.stdout + out.stderr)
        self.assertIn("earthquake checks passed", out.stdout)


if __name__ == "__main__":
    unittest.main()
