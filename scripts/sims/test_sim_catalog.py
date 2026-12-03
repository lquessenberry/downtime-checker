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
STAGE_LABEL_MINUTE = re.compile(r"^(Minute|Hour|Day) \d+$")
STAGE_LABEL_HOUR = re.compile(r"^(Minute|Hour|Day) \d+$")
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
                # Person: one patient's course, about 5 steps. Text only; it never drives the rings.
                person = item["stages"]
                self.assertTrue(4 <= len(person) <= 6, "person course has about 5 steps (4-6)")
                self.assertEqual(len({s["id"] for s in person}), len(person))
                for s in person:
                    self.assertIn(s["zone"], zone_ids)
                    for k in ("label", "when", "text"):
                        self.assertTrue(str(s.get(k, "")).strip(), f"person step {s['id']} needs {k}")
                    self.assertFalse(CASUALTY_KEYS & set(s), f"person step {s['id']} has model fields")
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
                unit = str(item.get("timeline_unit") or "day").lower().rstrip("s")
                self.assertIn(unit, ("day", "hour", "minute", "step"))
                if unit == "step":
                    # Research-order steps with no published clock: day is the step index and
                    # the label is the research's own short step name.
                    self.assertEqual(days, list(range(len(days))))
                    self.assertEqual(item["model"]["type"], "none", "step timelines have no spread model")
                    label_re = re.compile(r"^\S.{0,59}$")
                elif unit == "day":
                    self.assertTrue(all(0 <= d <= 365 for d in days))
                    label_re = STAGE_LABEL
                elif unit == "hour":
                    self.assertTrue(all(0 <= d <= 24 * 365 for d in days))
                    label_re = STAGE_LABEL_HOUR
                else:
                    self.assertTrue(all(0 <= d <= 60 * 24 * 14 for d in days), "minute stages stay within two weeks")
                    label_re = STAGE_LABEL_MINUTE
                zone_ids = {z["id"] for z in item["zones"]}
                spreading = item["model"]["type"] == "contact-branching"
                if spreading:
                    # Rings come from the spread model, so zones carry a share and stages no sizes.
                    for z in item["zones"]:
                        self.assertTrue(0 < float(z["share"]) <= 1, f"{z['id']} share is a 0-1 fraction")
                for s in steps:
                    self.assertRegex(s["label"], label_re)
                    if spreading:
                        self.assertNotIn("zones", s, f"{s['id']}: spreading rings come from the model")
                    else:
                        self.assertEqual(set(s["zones"]), zone_ids, f"{s['id']} must size every zone")
                        for zid, frac in s["zones"].items():
                            self.assertTrue(0 <= float(frac) <= 1, f"{s['id']}.{zid} is a 0-1 fraction")
                        self.assertTrue(any(float(f) > 0 for f in s["zones"].values()))
                    self.assertTrue(s["caption"].strip())
                    self.assertLessEqual(len(s["caption"]), 320, "keep captions short")
                    self.assertTrue(set(s.get("labels", {})) <= zone_ids)
                if entry["group"] == "chemical" or item["model"]["type"] == "none":
                    # Chemicals and other C = 0 agents are not contagious: zones may hold or shrink, never grow.
                    for a, b in zip(steps, steps[1:]):
                        for zid in zone_ids:
                            self.assertLessEqual(float(b["zones"][zid]), float(a["zones"][zid]),
                                                 f"{b['id']}.{zid} grows; chemical zones must hold or shrink")

    def test_model(self):
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            model = item["model"]
            with self.subTest(item=entry["id"]):
                if entry["group"] == "chemical" or model["type"] == "none":
                    # C = 0 and no casualty numbers of any kind for chemicals or other non-contagious agents.
                    self.assertEqual(model["type"], "none")
                    self.assertEqual(model["C"], 0)
                    self.assertIn("C = 0", model["label"])
                    self.assertFalse(CASUALTY_KEYS & set(model), "chemical model has casualty fields")
                    for s in item["timeline"]:
                        self.assertFalse(CASUALTY_KEYS & set(s), f"{s['id']} has casualty fields")
                        self.assertNotIn("cohorts", s, "no ring cohorts or countdowns for chemicals")
                    self.assertNotIn("cohorts", model)
                    for p in item["stages"]:
                        self.assertNotIn("untreated_remaining", p)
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
                # Rings scale with cumulative infections and must visibly grow across the stages.
                rings = model["rings"]
                self.assertEqual(rings["basis"], "log-cumulative-infections")
                self.assertTrue(0 < float(rings["floor"]) < 0.5)
                for key in model["care"]:
                    fr = sim_model.ring_fracs(item, key)
                    self.assertEqual(fr, sorted(fr), f"{key}: rings never shrink while infections add up")
                    self.assertAlmostEqual(fr[-1], 1.0)
                    self.assertGreaterEqual(fr[-1] / fr[0], 2, f"{key}: rings must visibly grow")
                # Ring cohorts: each ring is a group infected at a different time. The center ring
                # is furthest along the Person course (shortest time left); labels come from Person steps.
                coh = model["cohorts"]
                self.assertIn("illustrative", coh["note"].lower())
                self.assertIn("treatment", coh["treatment_note"].lower())
                order = [z["id"] for z in item["zones"]]  # inner to outer
                pidx = {p["id"]: n for n, p in enumerate(item["stages"])}
                for s in item["timeline"]:
                    cs = s["cohorts"]
                    self.assertTrue(cs, f"{s['id']} needs ring cohorts")
                    self.assertTrue(set(cs) <= set(order))
                    self.assertIn(order[0], cs, f"{s['id']}: the center ring always has a cohort")
                    for pid in cs.values():
                        self.assertIn(pid, pidx)
                        self.assertTrue(item["stages"][pidx[pid]].get("untreated_remaining"), f"{pid} needs untreated_remaining")
                    seq = [pidx[cs[z]] for z in order if z in cs]
                    self.assertEqual(seq, sorted(seq, reverse=True), f"{s['id']}: center ring must be furthest along")

    def test_pins(self):
        """Map pins: origin, first developed (weapons) and country-level programs."""
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            with self.subTest(item=entry["id"]):
                pins = item["pins"]
                self.assertIn("country", pins["note"].lower())
                self.assertTrue(pins["as_of"].strip())
                self.assertTrue(pins["sources"])
                for s in pins["sources"]:
                    self.assertTrue(s["url"].startswith("https://"))
                # Items loaded from the Dec 2026 research (timeline_unit "step") keep only the pins the
                # research published; it withheld first-developed sites on purpose (safety scope).
                if item.get("timeline_unit") != "step":
                    if entry["mode"] == "chembio" and entry["group"] == "chemical":
                        self.assertTrue(pins.get("developed"), "weapons need a first-developed pin")
                    self.assertTrue(pins.get("origin") or pins.get("developed"), "need an origin or first-developed pin")
                for p in pins.get("origin", []) + pins.get("developed", []):
                    for k in ("name", "years", "place", "summary"):
                        self.assertTrue(str(p.get(k, "")).strip(), f"pin needs {k}")
                    self.assertTrue(-90 <= p["lat"] <= 90 and -180 <= p["lon"] <= 180)
                for p in pins.get("possession", []):
                    self.assertIn(p["status"], ("declared", "reported", "suspected"))
                    for k in ("country", "summary", "as_of", "source"):
                        self.assertTrue(str(p.get(k, "")).strip(), f"{p.get('country')} needs {k}")
                    self.assertTrue(-90 <= p["lat"] <= 90 and -180 <= p["lon"] <= 180)
                    # Country level only: no site, facility or place fields.
                    self.assertFalse({"place", "site", "facility", "base"} & set(p), "possession pins are country level only")

    def test_nuclear_pins(self):
        data = json.loads((ROOT / "nuclear.json").read_text())
        ids = {s["id"] for s in data["sites"]}
        self.assertTrue({"los-alamos", "trinity", "hiroshima", "nagasaki"} <= ids)
        states = {s["country"]: s for s in data["states"]}
        self.assertEqual(set(states), {"United States", "Russia", "United Kingdom", "France", "China",
                                       "India", "Pakistan", "North Korea", "Israel"})
        self.assertEqual(states["Israel"]["status"], "undeclared")
        for s in data["states"] + data["nato"]:
            self.assertTrue(s["as_of"] and s["source"])
            self.assertFalse({"place", "site", "facility", "base"} & set(s), "country level only")
        for k in ("site", "attack", "state", "nato"):
            self.assertIn(k, data["categories"])
        media = ROOT.parent
        for site in data["sites"]:
            for s in site["sources"]:
                self.assertTrue(s["url"].startswith("https://"))
            for im in site.get("images", []):
                self.assertRegex(im["src"], r"^/media/[\w/.-]+$", "images are hosted locally")
                self.assertTrue((media / im["src"].lstrip("/")).is_file(), f"missing {im['src']}")
                self.assertIn("public domain", im["credit"].lower())
        for sid in ("hiroshima", "nagasaki"):
            site = next(s for s in data["sites"] if s["id"] == sid)
            keys = " ".join(d["k"].lower() for d in site["deaths"])
            self.assertIn("immediate", keys)
            self.assertIn("end of 1945", keys)
        banned = re.compile(r"kiloton|\byield|critical mass|explosive lens|tamper|initiator|\bpit\b|https?://|www\.", re.I)
        for site in data["sites"]:
            for text in display_text({k: v for k, v in site.items() if k != "sources"}, skip=("url", "src")):
                self.assertIsNone(banned.search(text), f"out of scope: {text[:80]}")

    def test_public_education_only(self):
        for entry in self.catalog["items"]:
            item = json.loads((ROOT / entry["file"]).read_text())
            for text in display_text(item):
                with self.subTest(item=entry["id"], text=text[:60]):
                    self.assertIsNone(FORBIDDEN.search(text), f"out-of-scope wording: {text}")
                    self.assertNotRegex(text, r"https?://|www\.", "links belong only in sources[].url")


if __name__ == "__main__":
    unittest.main()
