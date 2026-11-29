"""Checks for the public-education simulator data in globalstatus/sims/.

Run: python3 -m unittest scripts/sims/test_sim_catalog.py
Every item listed in catalog.json must exist, have the fields hazard-sim.js
reads, keep to public-education content (no doses, no production or
dissemination details), and cite sources.
"""
import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sim_model  # noqa: E402

ROOT = Path(__file__).resolve().parents[2] / "globalstatus" / "sims"
REQUIRED = [
    "schema_version", "id", "mode", "group", "name", "class", "color", "facts",
    "overview", "affects", "symptoms", "transmission", "treatment", "protective",
    "zones_title", "zones_note", "zones", "stages_title", "stages",
    "history_title", "history", "sources", "last_reviewed",
    "timeline_title", "timeline_extent", "timeline_note", "timeline", "model",
]
STAGE_LABEL = re.compile(r"^(Hour|Day|Week|Month|Year) \d+$")
CASUALTY_KEYS = {"estimate", "cfr", "population", "contacts_per_day", "p", "care", "deaths", "infections"}
GROUPS = {"disease": {"disease"}, "chembio": {"chemical", "biological"}}
FORBIDDEN = re.compile(
    r"ld\s?50|lc\s?50|lct\s?50|lethal dose|infectious dose|median dose|mg/kg|mg-min|"
    r"synthes|precursor|weaponi[sz]|aerosoli[sz]|cultur(e|ing)\b|enhanc|dissemina|"
    r"stabiliz|munition|spray(er|ing)? (system|device)|particle size|"
    r"\b\d[\d,.]*\s*(deaths|dead|killed|infected|casualties)\b",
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

    def test_timeline(self):
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            with self.subTest(item=entry["id"]):
                self.assertIn(item["timeline_extent"], ("local", "regional"))
                self.assertIn("not to scale", item["timeline_note"].lower())
                steps = item["timeline"]
                self.assertTrue(4 <= len(steps) <= 6, "about 5 stages (4-6)")
                self.assertEqual(len({s["id"] for s in steps}), len(steps))
                days = [float(s["day"]) for s in steps]
                self.assertEqual(days, sorted(days), "stages run in time order")
                self.assertTrue(all(0 <= d <= 365 for d in days))
                zone_ids = {z["id"] for z in item["zones"]}
                for s in steps:
                    self.assertRegex(s["label"], STAGE_LABEL)
                    self.assertEqual(set(s["zones"]), zone_ids, f"{s['id']} must size every zone")
                    for zid, frac in s["zones"].items():
                        self.assertTrue(0 <= float(frac) <= 1, f"{s['id']}.{zid} is a 0-1 fraction")
                    self.assertTrue(any(float(f) > 0 for f in s["zones"].values()))
                    self.assertTrue(s["caption"].strip())
                    self.assertLessEqual(len(s["caption"]), 320, "keep captions short")
                    self.assertTrue(set(s.get("labels", {})) <= zone_ids)
                if entry["group"] == "chemical":
                    # Chemical agents are not contagious: zones may hold or shrink, never grow.
                    for a, b in zip(steps, steps[1:]):
                        for zid in zone_ids:
                            self.assertLessEqual(float(b["zones"][zid]), float(a["zones"][zid]),
                                                 f"{b['id']}.{zid} grows; chemical zones must hold or shrink")

    def test_model(self):
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            model = item["model"]
            with self.subTest(item=entry["id"]):
                if entry["group"] == "chemical":
                    # C = 0 and no casualty numbers of any kind for chemicals.
                    self.assertEqual(model["type"], "none")
                    self.assertEqual(model["C"], 0)
                    self.assertIn("C = 0", model["label"])
                    self.assertFalse(CASUALTY_KEYS & set(model), "chemical model has casualty fields")
                    for s in item["timeline"]:
                        self.assertFalse(CASUALTY_KEYS & set(s), f"{s['id']} has casualty fields")
                    continue
                if model["type"] == "none":
                    self.assertEqual(model["C"], 0)
                    continue
                self.assertEqual(model["type"], "contact-branching")
                self.assertIn("not a prediction", model["label"])
                self.assertTrue(0 < float(model["contacts_per_day"]) <= 100)
                self.assertTrue(0 < float(model["p"]) <= 1)
                self.assertTrue(1000 <= int(model["population"]) <= 1_000_000)
                self.assertIn(model["default_care"], model["care"])
                for key, care in model["care"].items():
                    self.assertTrue(0 <= float(care["cfr"]) <= 1, f"{key} cfr is a 0-1 fraction")
                    iv = care.get("intervention")
                    if iv:
                        self.assertTrue(0 <= iv["start_day"] <= 365)
                        self.assertTrue(0 < iv["daily_reduction"] < 1)
                        self.assertTrue(0 <= iv["floor"] <= 1)
                self.assertTrue(model["assumptions"])
                self.assertTrue(model["sources"])
                for s in model["sources"]:
                    self.assertTrue(s["url"].startswith("https://"))
                # Stored stage estimates must match the model (run sim_model.py --write after edits).
                for s, est in zip(item["timeline"], sim_model.estimates(item)):
                    self.assertEqual(s.get("estimate"), est, f"{s['id']} estimate is stale")

    def test_public_education_only(self):
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            for text in display_text(item):
                with self.subTest(item=entry["id"], text=text[:60]):
                    self.assertIsNone(FORBIDDEN.search(text), f"out-of-scope wording: {text}")
                    self.assertNotRegex(text, r"https?://|www\.", "links belong only in sources[].url")


if __name__ == "__main__":
    unittest.main()
