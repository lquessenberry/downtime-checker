"""Checks for the Nuke Simulator weapon catalog in globalstatus/sims/nuke-weapons.json.

Run: python3 -m unittest scripts/sims/test_nuke_weapons.py
The 33 ids and yields must match the frozen fixture taken from the live
<select id="effects-weapon"> on origin/feat/globalstatus-prod (2e8b3b6).
"""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "globalstatus" / "sims"
CATALOG = ROOT / "nuke-weapons.json"

# Frozen from globalstatus/index.html weapon <option> values / data-amount / data-unit.
FIXTURE = [
    ("davy-crockett", 20, "0.001"),
    ("crude-terrorist", 100, "0.001"),
    ("b61-mod3", 300, "0.001"),
    ("nk-2006", 500, "0.001"),
    ("nk-2009", 6, "1"),
    ("nk-2013", 10, "1"),
    ("improvised-heu", 10, "1"),
    ("little-boy", 15, "1"),
    ("gadget", 20, "1"),
    ("fat-man", 20, "1"),
    ("pakistan", 45, "1"),
    ("india", 60, "1"),
    ("w76", 100, "1"),
    ("nk-2017", 150, "1"),
    ("w80", 150, "1"),
    ("w87", 300, "1"),
    ("tn8081", 300, "1"),
    ("b61-mod7", 340, "1"),
    ("w78", 350, "1"),
    ("w88", 455, "1"),
    ("ivy-king", 500, "1"),
    ("topol", 800, "1"),
    ("w59", 1, "1000"),
    ("b83", 1.2, "1000"),
    ("r12", 2.42, "1000"),
    ("df4", 3.3, "1000"),
    ("w39", 4, "1000"),
    ("df5", 5, "1000"),
    ("w53", 9, "1000"),
    ("ivy-mike", 10.4, "1000"),
    ("castle-bravo", 15, "1000"),
    ("tsar-tested", 50, "1000"),
    ("tsar-designed", 100, "1000"),
]
FIXTURE_IDS = [row[0] for row in FIXTURE]
ALLOWED_STATUS = {
    "in_service", "retired", "test_only", "designed_not_deployed", "illustrative",
}
ALLOWED_YEAR_BASIS = {
    "first_tested", "first_fielded", "first_produced", "designed", "illustrative",
}
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
FORBIDDEN = re.compile(
    r"\bfission\b|\bfusion\b|\bimplosion\b|gun-type|\blithium\b|\bdeuterium\b|"
    r"\buranium\b|\bplutonium\b|\btamper\b|physics package|"
    r"how to (build|make|obtain)|synthes|weaponi[sz]|vaults?\b|\bbunker\b|"
    r"transport route|dissemina|\bLD50\b|\bdoses?\b|\benrichment\b|\bpit\b|\bcore\b",
    re.I,
)
# "days" wording is not used on these cards (no person/spread timelines).
DAYS_WORD = re.compile(r"\bdays\b", re.I)


def display_text(obj, skip=("url", "file", "notes", "related_nuclear_pins")):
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


class NukeWeaponsTest(unittest.TestCase):
    def setUp(self):
        self.catalog = json.loads(CATALOG.read_text())
        self.items = self.catalog["items"]
        self.by_id = {item["id"]: item for item in self.items}

    def test_shape(self):
        self.assertEqual(self.catalog["schema_version"], 1)
        self.assertTrue(self.catalog.get("version"))
        self.assertIn("Illustrative", self.catalog["disclaimer"])
        self.assertIn("not a prediction", self.catalog["disclaimer"])

    def test_fixture_ids_and_yields(self):
        ids = [item["id"] for item in self.items]
        self.assertEqual(ids, FIXTURE_IDS)
        self.assertEqual(len(ids), len(set(ids)))
        for wid, amount, unit in FIXTURE:
            item = self.by_id[wid]
            self.assertEqual(item["yield_amount"], amount, wid)
            self.assertEqual(str(item["yield_unit"]), unit, wid)
            self.assertTrue(item.get("yield_label"), wid)
            self.assertTrue(item.get("name"), wid)

    def test_complete_or_pending(self):
        for item in self.items:
            with self.subTest(item=item["id"]):
                if item.get("details_pending"):
                    for key in (
                        "origin_country", "year", "status", "status_label",
                        "details", "history", "discovering_country", "discovery_year",
                    ):
                        self.assertFalse(item.get(key), f"pending {item['id']} should not invent {key}")
                    continue
                for key in (
                    "name", "class", "origin_country", "year", "year_basis",
                    "yield_amount", "yield_unit", "yield_label",
                    "discovering_country", "discovery_year", "details",
                    "sources", "last_reviewed",
                ):
                    self.assertIn(key, item, f"{item['id']} missing {key}")
                    self.assertIsNotNone(item[key], f"{item['id']} {key} is null")
                self.assertIn(item["year_basis"], ALLOWED_YEAR_BASIS)
                self.assertIsInstance(item["year"], int)
                self.assertIsInstance(item["discovery_year"], int)
                self.assertRegex(item["last_reviewed"], DATE)
                self.assertTrue(item["details"].strip())
                self.assertGreaterEqual(len(item["sources"]), 2)
                for source in item["sources"]:
                    self.assertTrue(source["title"])
                    self.assertTrue(source["publisher"])
                    self.assertTrue(source["url"].startswith("https://"))
                    self.assertRegex(source["accessed"], DATE)
                    # Homepage-only URLs (scheme + host, optional trailing slash) are not enough.
                    path = re.sub(r"^https://[^/]+", "", source["url"])
                    self.assertTrue(path not in ("", "/"), f"homepage-only source: {source['url']}")
                if item.get("status") is not None:
                    self.assertIn(item["status"], ALLOWED_STATUS)
                    if item["status"] == "in_service":
                        self.assertEqual(item.get("status_label"), "Still in service")
                        self.assertIsNone(item.get("in_service_until"))
                    elif item["status"] == "designed_not_deployed":
                        self.assertIn(item.get("status_label"), {
                            "Designed, never deployed", "Never fielded",
                        })
                        self.assertIsNone(item.get("in_service_until"))
                    elif item["status"] == "illustrative":
                        self.assertEqual(item.get("status_label"), "Hypothetical scenario")
                        self.assertIsNone(item.get("in_service_until"))
                    elif item["status"] == "test_only" and item.get("status_label") == "Test only":
                        self.assertIsNone(item.get("in_service_until"))
                    elif item["status"] in {"retired", "test_only"}:
                        label = item.get("status_label") or ""
                        matched = re.fullmatch(r"Out of service (\d{4})", label)
                        if matched is None:
                            matched = re.fullmatch(r"Used \d{4}, out of service (\d{4})", label)
                        self.assertIsNotNone(matched, label)
                        self.assertEqual(item.get("in_service_until"), int(matched.group(1)))
                else:
                    self.assertIsNone(item.get("status_label"))
                    self.assertIsNone(item.get("in_service_until"))
                for row in item.get("history") or []:
                    self.assertTrue(row.get("name"))
                    self.assertTrue(row.get("place"))
                    self.assertNotEqual(row["place"].strip().lower(), row.get("place", "").split(",")[-1].strip().lower() if "," not in row["place"] and " " not in row["place"] else "__ok__")
                    # Bare country / continent placeholders are not allowed.
                    self.assertNotIn(row["place"].strip().lower(), {
                        "united states", "europe", "asia", "africa", "russia",
                        "china", "france", "united kingdom", "soviet union",
                    })
                    self.assertIsInstance(row["lat"], (int, float))
                    self.assertIsInstance(row["lon"], (int, float))
                    self.assertTrue(-90 <= float(row["lat"]) <= 90)
                    self.assertTrue(-180 <= float(row["lon"]) <= 180)
                    self.assertFalse((row["lat"] == 0 and row["lon"] == 0))

    def test_filled_cards_and_livermore_pins(self):
        filled = [
            "w78", "w88", "b83", "topol", "r12", "df4", "df5", "tn8081",
            "nk-2006", "nk-2009", "nk-2013", "nk-2017", "india", "pakistan",
        ]
        for wid in filled:
            self.assertFalse(self.by_id[wid].get("details_pending"), wid)
        for wid in ("crude-terrorist", "improvised-heu"):
            self.assertTrue(self.by_id[wid].get("details_pending"), wid)
        for wid in ("w80", "w87"):
            for row in self.by_id[wid].get("history") or []:
                blob = (row.get("name") or "") + " " + (row.get("place") or "")
                self.assertNotIn("Livermore", blob)

    def test_accidents(self):
        rows = self.catalog.get("accidents") or []
        self.assertGreaterEqual(len(rows), 1)
        for row in rows:
            self.assertTrue(row.get("name"))
            self.assertTrue(row.get("place"))
            self.assertNotIn(row["place"].strip().lower(), {
                "united states", "europe", "asia", "africa", "russia",
                "china", "france", "united kingdom", "soviet union",
            })
            self.assertIsInstance(row["lat"], (int, float))
            self.assertIsInstance(row["lon"], (int, float))
            self.assertFalse(row["lat"] == 0 and row["lon"] == 0)
            source = row["source"]
            self.assertTrue(source["title"])
            self.assertTrue(source["publisher"])
            self.assertTrue(source["url"].startswith("https://"))
            path = re.sub(r"^https://[^/]+", "", source["url"])
            self.assertTrue(path not in ("", "/"), source["url"])
            self.assertRegex(source["accessed"], DATE)

    def test_display_language(self):
        for item in self.items:
            with self.subTest(item=item["id"]):
                text = "\n".join(display_text(item))
                bad = FORBIDDEN.search(text)
                self.assertIsNone(bad, f"{item['id']} has forbidden term {bad.group(0) if bad else ''}")
                self.assertIsNone(DAYS_WORD.search(text), f"{item['id']} uses 'days'")


if __name__ == "__main__":
    unittest.main()
