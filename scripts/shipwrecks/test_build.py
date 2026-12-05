#!/usr/bin/env python3
"""Unit test for build_shipwrecks.py on a tiny synthetic raw dir: python3 test_build.py"""
import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(__file__))
import build_shipwrecks as B


def feat(lon, lat, **p):
    return {"type": "Feature", "geometry": {"type": "Point", "coordinates": [lon, lat]}, "properties": p}


class Build(unittest.TestCase):
    def setUp(self):
        self.raw, self.out = tempfile.mkdtemp(), tempfile.mkdtemp()
        enc = lambda band, kind, fs: json.dump({"features": fs}, open(os.path.join(self.raw, "enc-%s-%s.geojson" % (band, kind)), "w"))
        # same wreck on two scale bands (~10 m apart): keep the harbour one, fill the name from the coastal one
        enc("harbour", "point", [feat(-90.0, 30.0, CATWRK="dangerous wreck", VALSOU=12.5, OBJNAM=None, INFORM=None, SORDAT="20100101", DSNM="US5X")])
        enc("coastal", "point", [feat(-90.00005, 30.00003, CATWRK="dangerous wreck", VALSOU=None, OBJNAM="ALPHA", INFORM=None, SORDAT="20050101", DSNM="US4X"),
                                 feat(-80.0, 25.0, CATWRK="non-dangerous wreck (test)", VALSOU=None, OBJNAM=None, INFORM=None, SORDAT=None, DSNM="US4Y")])
        # same-scale exact duplicate (overlapping cells)
        enc("approach", "point", [feat(-70.0, 40.0, CATWRK="wreck showing mast/masts", VALSOU=None, OBJNAM=None, INFORM=None, SORDAT=None, DSNM="A"),
                                  feat(-70.0, 40.0, CATWRK="wreck showing mast/masts", VALSOU=None, OBJNAM=None, INFORM=None, SORDAT=None, DSNM="B")])
        mc = [
            feat(-90.0002, 30.0001, sourcerecord="AWOIS", objectcategory="wreck", objectname="ALPHA", yearsunk=1944, comment="x", positionquality="Low"),
            feat(-60.0, 45.0, sourcerecord="AWOIS", objectcategory="wreck", objectname=None, yearsunk=None, comment="LNM 1985 report", positionquality=None),
            feat(-60.5, 45.5, sourcerecord="AWOIS", objectcategory="obstruction", objectname="PILING", yearsunk=1999, comment=None, positionquality=None),
            feat(-90.0, 30.0, sourcerecord="ENCHWPT", objectcategory="wreck", objectname=None, yearsunk=None, comment=None, positionquality=None),
        ]
        json.dump({"features": mc}, open(os.path.join(self.raw, "mc-wrecks-obstructions.geojson"), "w"))
        wd = {"core": [{"w": "http://www.wikidata.org/entity/Q1", "lbl": "Bergen", "c": "Point(-1.25 58.25)"},
                       {"w": "http://www.wikidata.org/entity/Q2", "lbl": "Unnamed Shipwreck - Canmore 9", "c": "Point(-3.4 58.2)"}],
              "types": [{"w": "http://www.wikidata.org/entity/Q1", "tl": "steamship"}],
              "events": [{"w": "http://www.wikidata.org/entity/Q1", "d": "1917-04-18T00:00:00Z", "cl": "torpedo", "dead": "12"}],
              "notable": [{"w": "http://www.wikidata.org/entity/Q3", "lbl": "Famous Liner", "c": "Point(-49.9 41.7)", "d": "1912-04-15T00:00:00Z", "tl": "ocean liner"}],
              "cause_item": []}
        json.dump(wd, open(os.path.join(self.raw, "wikidata-shipwrecks.json"), "w"))
        self.m = B.build(self.raw, self.out)

    def test_counts_and_dedupe(self):
        s = self.m["stats"]
        self.assertEqual(s["enc_raw"], 5)
        self.assertEqual(s["enc_dedup_cross_scale"], 1)
        self.assertEqual(s["enc_dedup_same_scale"], 1)
        self.assertEqual(s["enc_unique"], 3)
        self.assertEqual(s["awois_wrecks"], 2)  # the obstruction and the ENC-origin record are not AWOIS wrecks
        self.assertEqual(s["awois_merged_into_enc"], 1)
        self.assertEqual(s["awois_added"], 1)
        # 3 ENC + 1 AWOIS-only + 3 Wikidata (Q1, Q2, Q3)
        self.assertEqual(self.m["total"], 7)

    def test_dates_are_never_inferred(self):
        dated = json.load(open(os.path.join(self.out, "dated.json")))
        self.assertEqual(sorted(r["y"] for r in dated), [1912, 1917, 1944])
        self.assertEqual(self.m["dated"], 3)
        # the AWOIS-only record has "1985" in its note but no year sunk
        t = [r for r in dated if r["y"] == 1985]
        self.assertEqual(t, [])
        self.assertEqual(sum(c for _, c in self.m["decades"]), 3)

    def test_merge_keeps_facts(self):
        dated = {r["y"]: r for r in json.load(open(os.path.join(self.out, "dated.json")))}
        a = dated[1944]
        self.assertEqual(a["n"], "ALPHA")
        self.assertEqual(a["d"], 12.5)  # depth from the harbour record
        self.assertEqual(a["h"], 1)
        self.assertEqual(a["s"], B.SRC_ENC | B.SRC_AWOIS)
        w = dated[1917]
        self.assertEqual((w["t"], w["k"], w["dd"], w["q"]), ("steamship", "torpedo", 12, "Q1"))

    def test_hazard_only_where_source_flags_it(self):
        self.assertEqual(self.m["hazard"], 1)

    def test_tiles_cover_every_record(self):
        n = 0
        for _, _, cnt, name in self.m["tiles"]:
            t = json.load(open(os.path.join(self.out, name)))
            self.assertEqual(len(t["lon"]), cnt)
            self.assertTrue(all(len(t[k]) == cnt for k in ("lat", "y", "c", "d", "f")))
            n += cnt
        self.assertEqual(n, self.m["total"])
        self.assertEqual(sum(b[2] for b in self.m["bins"]), self.m["total"])

    def test_unnamed_wikidata_label_goes_to_note(self):
        found = False
        for _, _, _, name in self.m["tiles"]:
            t = json.load(open(os.path.join(self.out, name)))
            for x in t["x"].values():
                if x.get("nt", "").startswith("Unnamed Shipwreck"):
                    found = True
                    self.assertNotIn("n", x)
        self.assertTrue(found)


if __name__ == "__main__":
    unittest.main()
