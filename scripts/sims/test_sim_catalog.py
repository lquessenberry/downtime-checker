"""Checks for the public-education simulator data in globalstatus/sims/.

Run: python3 -m unittest scripts/sims/test_sim_catalog.py
Every item listed in catalog.json must exist, have the fields hazard-sim.js
reads, keep to public-education content (no doses, no production or
dissemination details), and cite sources.
"""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "globalstatus" / "sims"
REQUIRED = [
    "schema_version", "id", "mode", "group", "name", "class", "color", "facts",
    "overview", "affects", "symptoms", "transmission", "treatment", "protective",
    "zones_title", "zones_note", "zones", "stages_title", "stages",
    "history_title", "history", "sources", "last_reviewed",
]
GROUPS = {"disease": {"disease"}, "chembio": {"chemical", "biological"}}
FORBIDDEN = re.compile(
    r"ld\s?50|lc\s?50|lct\s?50|lethal dose|infectious dose|median dose|mg/kg|mg-min|"
    r"synthes|precursor|weaponi[sz]|aerosoli[sz]|cultur(e|ing)\b|enhanc|dissemina|"
    r"stabiliz|munition|spray(er|ing)? (system|device)|particle size",
    re.I,
)


def display_text(obj, skip=("url", "file")):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in skip:
                continue
            yield from display_text(v, skip)
    elif isinstance(obj, list):
        for v in obj:
            yield from display_text(v, skip)
    elif isinstance(obj, str):
        yield obj


class SimCatalogTest(unittest.TestCase):
    def setUp(self):
        self.catalog = json.loads((ROOT / "catalog.json").read_text())

    def test_catalog_shape(self):
        self.assertEqual(self.catalog["schema_version"], 1)
        self.assertIn("disease", self.catalog["modes"])
        self.assertIn("chembio", self.catalog["modes"])
        ids = [i["id"] for i in self.catalog["items"]]
        self.assertEqual(len(ids), len(set(ids)), "duplicate item ids")
        self.assertIn("Illustrative simulation, not a prediction", self.catalog["disclaimer"])

    def test_items(self):
        for entry in self.catalog["items"]:
            with self.subTest(item=entry["id"]):
                self.assertIn(entry["group"], GROUPS[entry["mode"]])
                path = ROOT / entry["file"]
                self.assertTrue(path.is_file(), f"missing {path}")
                item = json.loads(path.read_text())
                for key in REQUIRED:
                    self.assertIn(key, item, f"{entry['id']} missing {key}")
                self.assertEqual(item["id"], entry["id"])
                self.assertEqual(item["mode"], entry["mode"])
                self.assertEqual(item["group"], entry["group"])
                zone_ids = {z["id"] for z in item["zones"]}
                for z in item["zones"]:
                    self.assertTrue(0 < float(z["r"]) <= 1, "zone r is a 0-1 fraction")
                    self.assertRegex(z["color"], r"^#[0-9a-fA-F]{6}$")
                for s in item["stages"]:
                    self.assertIn(s["zone"], zone_ids)
                for h in item["history"]:
                    self.assertTrue(-90 <= h["lat"] <= 90 and -180 <= h["lon"] <= 180)
                self.assertTrue(item["sources"])
                for s in item["sources"]:
                    self.assertTrue(s["url"].startswith("https://"))
                    self.assertRegex(s["accessed"], r"^\d{4}-\d{2}-\d{2}$")
                self.assertIn("not to scale", item["zones_note"].lower())

    def test_public_education_only(self):
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            for text in display_text(item):
                with self.subTest(item=entry["id"], text=text[:60]):
                    self.assertIsNone(FORBIDDEN.search(text), f"out-of-scope wording: {text}")
                    self.assertNotRegex(text, r"https?://|www\.", "links belong only in sources[].url")


if __name__ == "__main__":
    unittest.main()
