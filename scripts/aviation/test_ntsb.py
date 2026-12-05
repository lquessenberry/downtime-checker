#!/usr/bin/env python3
"""Unit tests for the NTSB converter, the daily refresh parser and the baked files.
Usage: python3 scripts/aviation/test_ntsb.py   (no network)"""
import json, os, sys, unittest

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(REPO, "deploy", "frankenphp", "aviation"))
import ntsb_mdb, ntsb_recent  # noqa: E402

AV = os.path.join(REPO, "globalstatus", "layers-data", "aviation")


class Converter(unittest.TestCase):
    def test_coord_decimal_wins(self):
        self.assertAlmostEqual(ntsb_mdb.coord("49.216634", "049130N", "S"), 49.216634)

    def test_coord_dms(self):
        self.assertAlmostEqual(ntsb_mdb.coord("", "0491300N", "S"), 49 + 13 / 60, places=4)
        self.assertAlmostEqual(ntsb_mdb.coord("", "1224112W", "W"), -(122 + 41 / 60 + 12 / 3600), places=4)
        self.assertIsNone(ntsb_mdb.coord("", "", "S"))
        self.assertIsNone(ntsb_mdb.coord("0", "garbage", "S"))
        self.assertIsNone(ntsb_mdb.coord("", "049130N", "S"))  # 91 minutes: malformed

    def test_dates(self):
        self.assertEqual(ntsb_mdb.date_parts("01/10/08 00:00:00", "2008", "1"), (2008, 110))
        self.assertEqual(ntsb_mdb.date_parts("06/11/88 00:00:00", "", ""), (1988, 611))

    def test_clean_drops_placeholders(self):
        self.assertEqual(ntsb_mdb.clean("  On File "), "")
        self.assertEqual(ntsb_mdb.clean("UNITED   AIRLINES   "), "UNITED AIRLINES")

    def test_private_operators_hidden(self):
        self.assertNotIn("91", ntsb_mdb.COMMERCIAL)
        self.assertNotIn("NUSN", ntsb_mdb.COMMERCIAL)
        self.assertIn("121", ntsb_mdb.COMMERCIAL)
        src = open(ntsb_mdb.__file__).read()
        self.assertNotIn('get("oper_individual_name")', src)


class Refresh(unittest.TestCase):
    HTML = """<tr><td id="fileName">up08DEC.zip</td>
            <td id="fileDate">12/8/2026 3:00:07 AM</td><td id="fileSize">1</td></tr>
            <tr><td id="fileName">up22NOV.zip</td><td id="fileDate">11/22/2026 3:00:32 AM</td></tr>
            <tr><td id="fileName">avall.zip</td><td id="fileDate">12/1/2026 6:55:28 AM</td></tr>"""

    def test_list_updates_sorted_and_only_up_files(self):
        got = ntsb_recent.list_updates(self.HTML)
        self.assertEqual([n for _, n in got], ["up22NOV.zip", "up08DEC.zip"])
        self.assertEqual(got[1][0].isoformat(), "2026-12-08T03:00:07")

    def test_user_agent_and_limits(self):
        self.assertIn("globalstatus", ntsb_recent.UA.lower())
        self.assertLessEqual(ntsb_recent.MAX_ZIP, 25 * 1024 * 1024)
        self.assertTrue(ntsb_recent.LIST_URL.startswith("https://data.ntsb.gov/"))


class Baked(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(os.path.join(AV, "index.json")) as fh:
            cls.idx = json.load(fh)

    def test_years_contiguous_and_sources(self):
        ys = [y["y"] for y in self.idx["years"]]
        self.assertEqual(ys, list(range(ys[0], ys[-1] + 1)))
        self.assertEqual(ys[0], 1962)
        self.assertEqual({s["id"] for s in self.idx["sources"]}, {"ntsb-avall", "ntsb-pre2008", "ntsb-pre1982"})
        self.assertRegex(self.idx["as_of"], r"^\d{4}-\d{2}-\d{2}T")

    def test_counts_match_files(self):
        for y in self.idx["years"]:
            sev = sum(y.get(k, 0) for k in "FSMNIU")
            self.assertEqual(sev, y["total"], y["y"])
            fn = self.idx["files"].get(str(y["y"]))
            if not y["mapped"]:
                self.assertIsNone(fn)
                continue
            with open(os.path.join(AV, fn)) as fh:
                body = json.load(fh)
            self.assertEqual(len(body["r"]), y["mapped"], y["y"])
            for r in body["r"][:50]:
                self.assertTrue(-90 <= r[2] <= 90 and -180 <= r[3] <= 180)
                self.assertIn(r[4], "FSMNIU")
                self.assertIn(r[5], "AI")
                self.assertLess(r[6], len(body["mk"]))
                self.assertLess(r[9], len(body["ph"]))

    def test_sources_add_up(self):
        src = {s["id"]: s for s in self.idx["sources"]}
        mapped = sum(y["mapped"] for y in self.idx["years"])
        self.assertEqual(mapped, src["ntsb-avall"]["mapped"] + src["ntsb-pre2008"]["mapped"])
        pre = sum(y["total"] for y in self.idx["years"] if y["src"] == "ntsb-pre1982")
        self.assertEqual(pre, src["ntsb-pre1982"]["records"])


if __name__ == "__main__":
    unittest.main(verbosity=1)
