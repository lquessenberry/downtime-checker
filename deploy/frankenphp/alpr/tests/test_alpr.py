"""Unit tests for the ALPR refresh (stdlib unittest): python3 -m unittest discover -s deploy/frankenphp/alpr/tests"""
import json
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import alpr_lib as L  # noqa: E402
import alpr_atlas as A  # noqa: E402
import alpr_fetch as F  # noqa: E402
import alpr_run as R  # noqa: E402

STATES = os.path.join(HERE, "..", "..", "..", "..", "globalstatus", "geo", "us-states.json")
GAZ = os.path.join(HERE, "..", "gaz.json.gz")


class Directions(unittest.TestCase):
    def test_numbers_and_cardinals(self):
        self.assertEqual(L.parse_directions("255"), [255])
        self.assertEqual(L.parse_directions("NE"), [45])
        self.assertEqual(L.parse_directions("south"), [180])
        self.assertEqual(L.parse_directions("NB"), [0])
        self.assertEqual(L.parse_directions("370"), [10])

    def test_lists_and_ranges(self):
        self.assertEqual(L.parse_directions("90;270"), [90, 270])
        self.assertEqual(L.parse_directions("338-23"), [0.5])
        self.assertEqual(L.parse_directions("W, E"), [270, 90])

    def test_junk(self):
        self.assertEqual(L.parse_directions(""), [])
        self.assertEqual(L.parse_directions("backwards"), [])
        self.assertEqual(L.parse_directions(None), [])


class Elements(unittest.TestCase):
    def el(self, **kw):
        base = {"type": "node", "id": 1, "lat": 35.84286, "lon": -90.68199, "timestamp": "2025-11-09T01:01:05Z", "version": 3,
                "user": "someone", "uid": 77, "changeset": 5,
                "tags": {"man_made": "surveillance", "surveillance:type": "ALPR", "manufacturer": "Flock Safety",
                         "operator": "Jonesboro Police Department", "direction": "255", "camera:mount": "pole"}}
        base.update(kw)
        return base

    def test_tags_match_deflock(self):
        c = L.elements_to_cameras([self.el()])[(0, 1)]
        self.assertEqual((c.brand, c.op, c.dirs, c.edited, c.mount), ("Flock Safety", "Jonesboro Police Department", (255.0,), 20251109, "pole"))

    def test_no_editor_identity_kept(self):
        c = L.elements_to_cameras([self.el()])[(0, 1)]
        self.assertNotIn("someone", json.dumps(list(c)))
        self.assertFalse({"user", "uid", "changeset"} & set(c._fields))

    def test_only_alpr(self):
        e = self.el()
        e["tags"] = dict(e["tags"], **{"surveillance:type": "camera"})
        self.assertEqual(L.elements_to_cameras([e]), {})
        e["tags"] = {"man_made": "mast"}
        self.assertEqual(L.elements_to_cameras([e]), {})

    def test_way_centroid(self):
        nodes = [{"type": "node", "id": 10, "lat": 1.0, "lon": 1.0}, {"type": "node", "id": 11, "lat": 3.0, "lon": 3.0}]
        way = {"type": "way", "id": 5, "nodes": [10, 11], "tags": {"man_made": "surveillance", "surveillance:type": "ALPR"}}
        c = L.elements_to_cameras(nodes + [way])[(1, 5)]
        self.assertEqual((c.lat, c.lon), (2.0, 2.0))

    def test_brand_falls_back_to_manufacturer(self):
        e = self.el()
        e["tags"] = dict(e["tags"], brand="Motorola Solutions")
        self.assertEqual(L.elements_to_cameras([e])[(0, 1)].brand, "Motorola Solutions")


class Tiling(unittest.TestCase):
    def test_seed_covers_us(self):
        t = L.seed_tiles()
        self.assertTrue(any(x["s"] <= 35.8 < x["n"] and x["w"] <= -90.7 < x["e"] for x in t))
        self.assertTrue(any(x["s"] == 51 for x in t))

    def test_plan_splits_dense_tiles(self):
        counts = {}

        def opener(url, body):
            q = body.decode()
            if "out+count" in q or "out%20count" in q or "out count" in q:
                import urllib.parse
                d = urllib.parse.parse_qs(body.decode())["data"][0]
                import re
                b = re.search(r"\(([-0-9.]+),([-0-9.]+),([-0-9.]+),([-0-9.]+)\)", d)
                s, w, n, e = map(float, b.groups())
                span = n - s
                tot = 9000 if span > 4 else 100
                return json.dumps({"osm3s": {"timestamp_osm_base": "2026-01-01T00:00:00Z"}, "elements": [{"type": "count", "tags": {"total": str(tot)}}]})
            return json.dumps({"elements": []})

        op = L.Overpass(endpoints=["https://x.test/api"], opener=opener, sleep=lambda s: None)
        leaves = op.plan([{"s": 30.0, "w": -100.0, "n": 36.0, "e": -90.0}])
        self.assertGreater(len(leaves), 1)
        self.assertTrue(all(l["probed"] <= L.SPLIT_THRESHOLD for l in leaves))
        self.assertEqual(op.base_time, "2026-01-01T00:00:00Z")

    def test_falls_back_and_fails_closed(self):
        calls = []

        def opener(url, body):
            calls.append(url)
            if "bad" in url:
                raise RuntimeError("503")
            return json.dumps({"elements": [], "remark": "runtime error: Query timed out"})

        op = L.Overpass(endpoints=["https://bad.test/api", "https://slow.test/api"], opener=opener, sleep=lambda s: None)
        with self.assertRaises(RuntimeError):
            op.query("x", retries=0)
        self.assertEqual(len(calls), 2)

    def test_polite_pause(self):
        sleeps = []
        op = L.Overpass(endpoints=["https://x.test/api"], opener=lambda u, b: "{}", sleep=sleeps.append)
        op.query("a")
        op.query("b")
        self.assertTrue(sleeps and sleeps[-1] > 0)


class StateLookup(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.st = L.States(STATES)

    def test_known_places(self):
        self.assertEqual(self.st.find(35.8423, -90.7043), "AR")   # Jonesboro
        self.assertEqual(self.st.find(30.2672, -97.7431), "TX")   # Austin
        self.assertEqual(self.st.find(61.2181, -149.9003), "AK")  # Anchorage

    def test_outside(self):
        self.assertEqual(self.st.find(51.5, -0.12), "")           # London
        self.assertEqual(self.st.find(43.65, -79.38), "")         # Toronto


class Build(unittest.TestCase):
    def test_document_counts_and_privacy(self):
        st = L.States(STATES)
        mk = lambda i, brand, d, s: (L.Cam(0, i, 35.8, -90.7, tuple(d), brand, "PD", "traffic", "pole", 20250101, 1), s)
        doc = F.build([mk(1, "Flock Safety", [90.0], "AR"), mk(2, "flock safety", [], "AR"), mk(3, "Axis", [10.0, 200.0], "TX")], st, "2026-12-05T00:00:00Z", {})
        self.assertEqual(doc["count"], 3)
        self.assertEqual(doc["byState"], {"AR": 2, "TX": 1})
        self.assertEqual(doc["flock"], 2)
        self.assertEqual(doc["withDirection"], 2)
        self.assertEqual(len(doc["brands"]), 2)          # case variants share one entry
        self.assertEqual(doc["asOf"], "2026-12-05T00:00:00Z")
        self.assertIn("ODbL", doc["licence"])
        self.assertIn("OpenStreetMap", doc["licence"])


class Atlas(unittest.TestCase):
    CSV = ("AOSNUMBER,City,County,State,Agency,Type of LEA,Summary,Type of Juris,Technology,Vendor\n"
           "1,Jonesboro,Craighead County,AR,Jonesboro Police Department,Police,Uses Flock cameras,Municipal,Automated License Plate Readers,Flock Safety\n"
           "2,Jonesboro,Craighead County,AR,Jonesboro Police Department,Police,again,Municipal,Automated License Plate Readers,Motorola Solutions\n"
           "3,Wynne,Cross County,AR,Wynne Police Department,Police,x,Municipal,Automated License Plate Readers,\n"
           "4,Nowhere,Fake County,AR,Ghost PD,Police,x,Municipal,Automated License Plate Readers,\n"
           "5,Jonesboro,Craighead County,AR,Jonesboro Police Department,Police,drone,Municipal,Drones,DJI\n")

    def test_build(self):
        gaz = A.load_gaz(GAZ)
        doc = A.build(self.CSV, gaz, {"AR": [34.9, -92.4]})
        self.assertEqual(doc["atlasRows"], 4)
        self.assertEqual(doc["count"], 3)               # two JPD rows merge; drones ignored
        self.assertEqual(doc["byState"], {"AR": 3})
        jpd = [r for r in doc["r"] if r[2] == "Jonesboro Police Department"][0]
        self.assertEqual(jpd[7], ["Flock Safety", "Motorola Solutions"])
        self.assertEqual(jpd[8], 1)
        self.assertEqual(jpd[9], 0)                      # placed by city
        self.assertAlmostEqual(jpd[0], 35.82, delta=0.1)
        ghost = [r for r in doc["r"] if r[2] == "Ghost PD"][0]
        self.assertEqual(ghost[9], 2)                    # state centre only
        self.assertNotIn("summary", json.dumps(doc).lower())
        self.assertIn("CC BY 4.0", doc["licence"])

    def test_name_normalising(self):
        self.assertEqual(A.norm_place("Jonesboro city"), "jonesboro")
        self.assertEqual(A.norm_place("St. Louis city"), "st louis")
        self.assertEqual(A.norm_county("Craighead County"), "craighead")


class Runner(unittest.TestCase):
    def test_due_rules(self):
        now = 1_000_000
        self.assertTrue(R.due(None, now, 86400, 21600))
        self.assertFalse(R.due({"at": now - 3600, "ok": True}, now, 86400, 21600))
        self.assertTrue(R.due({"at": now - 90000, "ok": True}, now, 86400, 21600))
        self.assertFalse(R.due({"at": now - 3600, "ok": False}, now, 86400, 21600))
        self.assertTrue(R.due({"at": now - 22000, "ok": False}, now, 86400, 21600))
        self.assertTrue(R.due({"at": now, "ok": True}, now, 86400, 21600, force=True))

    def test_lock_makes_second_run_busy(self):
        import fcntl
        d = tempfile.mkdtemp()
        lock = open(os.path.join(d, "alpr.lock"), "w")
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        import io, contextlib
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            self.assertEqual(R.main(["x", d]), 0)
        self.assertTrue(json.loads(buf.getvalue())["busy"])


class Twin(unittest.TestCase):
    def test_gz_twin_matches(self):
        import gzip
        d = tempfile.mkdtemp()
        f = os.path.join(d, "alpr-cameras.json")
        open(f, "w").write('{"count":3}')
        F.write_twin(f)
        self.assertEqual(gzip.open(f + ".gz").read(), b'{"count":3}')


if __name__ == "__main__":
    unittest.main()
