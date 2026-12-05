#!/usr/bin/env python3
"""Checks the baked places data under globalstatus/layers-data/places (run: python3 -m unittest discover scripts/census_places/tests)."""
import json, os, unittest

D = os.path.join(os.path.dirname(__file__), "..", "..", "..", "globalstatus", "layers-data", "places")
load = lambda n: json.load(open(os.path.join(D, n), encoding="utf-8"))


class PlacesData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.idx = load("index.json")

    def test_totals_add_up(self):
        t = self.idx["totals"]
        self.assertEqual(t["places"], len(self.idx["places"]))
        self.assertEqual(t["places"], t["incorporated"] + t["cdp"] + t["other"])
        self.assertEqual(t["places"], sum(s["n"] for s in self.idx["states"]))
        self.assertGreater(t["places"], 32000)
        self.assertEqual(t["with_2020"], sum(1 for p in self.idx["places"] if p[4] is not None))

    def test_sorted_by_population(self):
        pops = [p[4] if p[4] is not None else -1 for p in self.idx["places"]]
        self.assertEqual(pops, sorted(pops, reverse=True))

    def test_arkansas_and_jonesboro(self):
        ar = load("p05.json")
        self.assertEqual(len(ar["places"]), 626)
        kinds = [r[2] for r in ar["places"]]
        self.assertEqual((kinds.count(0), kinds.count(1)), (501, 125))
        jb = [r for r in ar["places"] if r[1] == "Jonesboro city"][0]
        self.assertEqual(jb[4], 78576)  # 2020 Census P1
        self.assertEqual(ar["counties"][jb[9]], "Craighead County")
        self.assertEqual(jb[3], "C1")
        self.assertTrue(70 < jb[7] < 90)

    def test_cdp_flag_matches_classfp(self):
        for st in ("05", "06", "48"):
            for r in load("p%s.json" % st)["places"]:
                self.assertEqual(r[2] == 1, r[3].startswith("U"), r[1])

    def test_rings_decode_and_stay_in_state(self):
        d = load("p05.json")
        for r in d["places"][:200]:
            for poly in r[12]:
                for ring in poly:
                    n = len(ring) // 2
                    self.assertGreaterEqual(n, 3)
                    x, y = ring[0], ring[1]
                    for i in range(1, n):
                        x += ring[2 * i]; y += ring[2 * i + 1]
                        self.assertTrue(-95 * 1e4 < x < -89 * 1e4 and 32.5e4 < y < 37e4, (r[1], x, y))

    def test_gnis_points_not_in_census_places_and_counted(self):
        total = 0
        for s in self.idx["states"]:
            if s.get("g"):
                g = load("g%s.json" % s["st"])
                self.assertEqual(len(g["p"]), s["g"])
                total += len(g["p"])
        self.assertEqual(total, self.idx["totals"]["gnis"])

    def test_vintages_named(self):
        v = self.idx["vintages"]
        self.assertIn("2026", v["tiger"]); self.assertIn("2020", v["census"]); self.assertIn("2020-2024", v["acs"])


if __name__ == "__main__":
    unittest.main()
