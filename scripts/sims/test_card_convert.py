"""Tests for the card-field converter. It does not read the live catalog."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import card_convert  # noqa: E402


def history_row(name, years, place, lat, lon, summary):
    return " | ".join([name, years, place, str(lat), str(lon), summary, "https://example.com/h/" + name])


GOOD = """
ID: sample
ORIGIN_COUNTRY: United States
ORIGIN_YEAR: 1979
ORIGIN_YEAR_MEANS: first deployment
STATUS_LINE: Still in service
CARD_SUBTITLE: Nuclear · sample
DETAILS: A public description with no design detail.
HISTORY:
Design | 1979 | Los Alamos, New Mexico, United States | 35.88 | -106.30 | Designed there. | https://example.com/h/design
Wing | 2026 | Minot, North Dakota, United States | 48.42 | -101.34 | Listed there. | https://example.com/h/wing
Other | 2026 | Great Falls, Montana, United States | 47.50 | -111.18 | Listed there too. | https://example.com/h/other
NOTE: A note.
SOURCES:
One page | Example Archive | https://example.com/weapons/sample | accessed 2026-11-29
Another page | Example Archive | https://example.com/weapons/sample-2 | accessed 2026-11-29
"""


class CardConvertTest(unittest.TestCase):
    def convert(self, text):
        return card_convert.convert_text(text, "2026-12-02")

    def test_converts_a_complete_card(self):
        result = self.convert(GOOD)
        self.assertEqual(list(result["cards"]), ["sample"])
        card = result["cards"]["sample"]
        self.assertEqual(card["origin_country"], "United States")
        self.assertEqual(card["year"], 1979)
        self.assertEqual(card["year_basis"], "first_fielded")
        self.assertEqual(card["status"], "in_service")
        self.assertEqual(card["status_label"], "Still in service")
        self.assertIsNone(card["in_service_until"])
        self.assertEqual(card["discovering_country"], "United States")
        self.assertEqual(card["discovery_year"], 1979)
        self.assertEqual(len(card["history"]), 3)
        self.assertEqual(card["history"][0]["lat"], 35.88)
        self.assertNotIn("url", card["history"][0])
        self.assertFalse(card["details_pending"])
        self.assertEqual(card["last_reviewed"], "2026-12-02")
        self.assertTrue(any("first_fielded" in note for note in result["mechanical"]))

    def test_test_only_status(self):
        text = GOOD.replace("STATUS_LINE: Still in service", "STATUS_LINE: Test only")
        text = text.replace("ORIGIN_YEAR_MEANS: first deployment", "ORIGIN_YEAR_MEANS: date of the announced test")
        card = self.convert(text)["cards"]["sample"]
        self.assertEqual(card["status"], "test_only")
        self.assertEqual(card["status_label"], "Test only")
        self.assertIsNone(card["in_service_until"])
        self.assertEqual(card["year_basis"], "first_tested")

    def test_retired_near_miss_is_mechanical(self):
        text = GOOD.replace("STATUS_LINE: Still in service", "STATUS_LINE: Retired 1998")
        card = self.convert(text)["cards"]["sample"]
        self.assertEqual(card["status"], "retired")
        self.assertEqual(card["status_label"], "Out of service 1998")
        self.assertEqual(card["in_service_until"], 1998)
        self.assertTrue(any("mechanical status" in note for note in result_notes(self.convert(text))))

    def test_rejects_short_history(self):
        text = GOOD.replace(
            "Other | 2026 | Great Falls, Montana, United States | 47.50 | -111.18 | Listed there too. | https://example.com/h/other\n",
            "",
        )
        result = self.convert(text)
        self.assertNotIn("sample", result["cards"])
        self.assertIn("fewer than 3", result["rejected"][0]["reasons"][0])

    def test_rejects_country_centre_and_zero(self):
        text = GOOD.replace(
            "Other | 2026 | Great Falls, Montana, United States | 47.50 | -111.18 | Listed there too. | https://example.com/h/other",
            "Other | 2026 | United States | 0 | 0 | Listed there too. | https://example.com/h/other",
        )
        result = self.convert(text)
        self.assertNotIn("sample", result["cards"])

    def test_rejects_homepage_and_bad_date(self):
        text = GOOD.replace("https://example.com/weapons/sample-2", "https://example.com/")
        self.assertNotIn("sample", self.convert(text)["cards"])
        text = GOOD.replace("accessed 2026-11-29", "accessed someday", 1)
        self.assertNotIn("sample", self.convert(text)["cards"])

    def test_rejects_forbidden_detail(self):
        text = GOOD.replace("A public description with no design detail.", "A note about plutonium pits.")
        result = self.convert(text)
        self.assertNotIn("sample", result["cards"])
        self.assertTrue(any("safety scan" in reason for reason in result["rejected"][0]["reasons"]))

    def test_hypothetical_without_places_is_rejected(self):
        text = """
ID: crude-terrorist
ORIGIN_COUNTRY: NOT_APPLICABLE
ORIGIN_YEAR: NOT_APPLICABLE
ORIGIN_YEAR_MEANS: NOT_APPLICABLE (hypothetical)
STATUS_LINE: Hypothetical scenario
CARD_SUBTITLE: Nuclear · planning scenario
DETAILS: A planning case. No device was built.
HISTORY: NOT_APPLICABLE
SOURCES:
Guide | DHS | https://www.dhs.gov/publication/ind-health-and-safety-planning-guide | accessed 2026-11-29
Page | Ready.gov | https://www.ready.gov/radiation | accessed 2026-11-29
"""
        result = self.convert(text)
        self.assertNotIn("crude-terrorist", result["cards"])
        self.assertEqual(result["rejected"][0]["id"], "crude-terrorist")

    def test_accident_rows(self):
        text = """
ID: K10-part1
ACCIDENTS:
1950-04-11 | Albuquerque, New Mexico, United States | 35.08 | -106.65 | B-29 | A B-29 crashed. The weapon was recovered. | recovered | no | not applicable | https://archive.org/download/dod-summaries/file.pdf
1958-11-04 | Base only | NOT_PUBLISHED (base) | NOT_PUBLISHED (base) | weapon | Summary. | recovered | no | not applicable | https://archive.org/download/dod-summaries/file.pdf
1964-12-08 | Bunker Hill, Indiana, United States | 40.66 | -86.10 | B-58 | A plane caught fire. | damaged | no | not applicable | https://archive.org/download/dod-summaries/file.pdf
SOURCES:
Narrative Summaries | U.S. Department of Defense | https://archive.org/download/dod-summaries/file.pdf | accessed 2026-11-29
Museum page | National Museum | https://ahf.nuclearmuseum.org/ahf/history/broken-arrow-accidents/ | accessed 2026-11-29
"""
        result = self.convert(text)
        self.assertEqual(len(result["accidents"]), 1)
        row = result["accidents"][0]
        self.assertEqual(row["place"], "Albuquerque, New Mexico, United States")
        self.assertEqual(row["source"]["publisher"], "U.S. Department of Defense")
        self.assertNotIn("http", row["summary"])
        reasons = [item["reason"] for item in result["accident_skipped"]]
        self.assertTrue(any("no real coordinates" in reason for reason in reasons))
        self.assertTrue(any("safety scan" in reason for reason in reasons))

    def test_radiological_row_layout(self):
        text = """
ID: K12
ACCIDENTS:
Goiânia accident | 1987 | Goiânia, Goiás, Brazil | -16.68 | -49.25 | 4 | 20 | An accident in the city. Four people died. | https://www.iaea.org/sites/default/files/goiania.pdf
SOURCES:
Goiânia slides | IAEA | https://www.iaea.org/sites/default/files/goiania.pdf | accessed 2026-11-29
Bulletin | IAEA Bulletin | https://www.iaea.org/sites/default/files/bulletin.pdf | accessed 2026-11-29
"""
        result = self.convert(text)
        self.assertEqual(len(result["accidents"]), 1)
        self.assertEqual(result["accidents"][0]["name"], "Goiânia accident")
        self.assertIn("Four people died", result["accidents"][0]["summary"])

    def test_separator_lines_are_not_sources(self):
        text = GOOD + "\n=====\n========== FILE: next.txt ==========\n"
        result = self.convert(text)
        self.assertEqual(len(result["cards"]["sample"]["sources"]), 2)

    def test_apply_keeps_yields_and_aliases(self):
        catalog = {
            "schema_version": 1,
            "version": "old",
            "disclaimer": "Illustrative, not a prediction",
            "items": [
                {"id": "india", "name": "Largest Indian weapon tested", "yield_amount": 60, "yield_unit": "1", "yield_label": "60 kt", "details_pending": True},
                {"id": "w80", "name": "W80", "class": "Cruise-missile warhead", "origin_country": "United States", "year": 1981, "year_basis": "first_fielded", "status": "in_service", "in_service_until": None, "status_label": "Still in service", "yield_amount": 150, "yield_unit": "1", "yield_label": "150 kt", "discovering_country": "United States", "discovery_year": 1981, "details": "Kept.", "history": [{"name": "Livermore design", "years": "1970s", "place": "Lawrence Livermore National Laboratory, Livermore, California, United States", "lat": 37.68, "lon": -121.77, "summary": "Design center."}], "sources": [{"title": "T", "publisher": "P", "url": "https://example.com/w80", "accessed": "2026-11-29"}], "last_reviewed": "2026-11-29", "details_pending": False, "notes": "old"},
                {"id": "w87", "name": "W87", "class": "ICBM warhead", "origin_country": "United States", "year": 1986, "year_basis": "first_fielded", "status": "in_service", "in_service_until": None, "status_label": "Still in service", "yield_amount": 300, "yield_unit": "1", "yield_label": "300 kt", "discovering_country": "United States", "discovery_year": 1986, "details": "Kept.", "history": [{"name": "Livermore design", "years": "1970s", "place": "Lawrence Livermore National Laboratory, Livermore, California, United States", "lat": 37.68, "lon": -121.77, "summary": "Design center."}], "sources": [{"title": "T", "publisher": "P", "url": "https://example.com/w87", "accessed": "2026-11-29"}], "last_reviewed": "2026-11-29", "details_pending": False},
                {"id": "crude-terrorist", "name": "Crude", "yield_amount": 100, "yield_unit": "0.001", "yield_label": "100 t", "details_pending": True},
            ],
        }
        text = GOOD.replace("ID: sample", "ID: india-largest")
        result = self.convert(text)
        filled = card_convert.apply_cards(catalog, result, "2026-12-02", "20261202n1")
        self.assertEqual(filled, ["india"])
        india = catalog["items"][0]
        self.assertEqual(india["id"], "india")
        self.assertEqual(india["name"], "Largest Indian weapon tested")
        self.assertEqual(india["yield_amount"], 60)
        self.assertEqual(india["yield_label"], "60 kt")
        self.assertFalse(india["details_pending"])
        self.assertEqual(catalog["items"][1]["history"], [])
        self.assertIn("Livermore laboratory pin", catalog["items"][1]["notes"])
        self.assertTrue(catalog["items"][3]["details_pending"])
        self.assertEqual(catalog["version"], "20261202n1")

    def test_writer_stays_in_out_dir(self):
        result = self.convert(GOOD)
        with tempfile.TemporaryDirectory() as tmp:
            card_convert.write_out(result, tmp)
            self.assertTrue((Path(tmp) / "report.txt").exists())
            self.assertTrue((Path(tmp) / "cards.json").exists())
            saved = json.loads((Path(tmp) / "cards.json").read_text())
            self.assertIn("sample", saved["cards"])


def result_notes(result):
    return result["mechanical"]


if __name__ == "__main__":
    unittest.main()
