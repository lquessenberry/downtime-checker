"""Unit tests for the CCTV camera refresh (stdlib unittest)."""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import alpr_lib as L  # noqa: E402
import cctv_fetch as C  # noqa: E402

STATES = os.path.join(HERE, "..", "..", "..", "..", "globalstatus", "geo", "us-states.json")


class Elements(unittest.TestCase):
    def el(self, **kw):
        base = {"type": "node", "id": 7, "lat": 35.84286, "lon": -90.68199,
                "tags": {"man_made": "surveillance", "surveillance": "outdoor", "surveillance:type": "camera",
                         "surveillance:zone": "town", "camera:type": "fixed", "operator": "City of Jonesboro"}}
        base.update(kw)
        return base

    def test_keeps_equipment_tags(self):
        c = C.element_to_camera(self.el())
        self.assertEqual(c[4:], ("outdoor", "camera", "town", "fixed", "City of Jonesboro"))

    def test_leaves_out_alpr(self):
        e = self.el()
        e["tags"] = dict(e["tags"], **{"surveillance:type": "ALPR"})
        self.assertIsNone(C.element_to_camera(e))
        e["tags"]["surveillance:type"] = "alpr;camera"
        self.assertIsNone(C.element_to_camera(e))

    def test_leaves_out_mistagged_plate_readers(self):
        for k, v in (("surveillance", "alpr"), ("surveillance", "flock_safety"), ("camera:type", "alpr"),
                     ("surveillance:type", "alrp")):
            e = self.el()
            e["tags"] = dict(e["tags"], **{k: v})
            self.assertIsNone(C.element_to_camera(e), (k, v))

    def test_not_surveillance(self):
        self.assertIsNone(C.element_to_camera(self.el(tags={"man_made": "tower"})))

    def test_way_centre(self):
        c = C.element_to_camera({"type": "way", "id": 9, "center": {"lat": 40.5, "lon": -100.25},
                                 "tags": {"man_made": "surveillance"}})
        self.assertEqual((c[0], c[2], c[3]), (1, 40.5, -100.25))

    def test_no_editor_identity_kept(self):
        e = self.el(user="someone", uid=12, changeset=99, timestamp="2025-01-01T00:00:00Z")
        c = C.element_to_camera(e)
        self.assertNotIn("someone", repr(c))


class Query(unittest.TestCase):
    def test_excludes_alpr_and_asks_for_no_meta(self):
        sel = C.tile_selector({"s": 1, "w": 2, "n": 3, "e": 4})
        self.assertIn('["surveillance:type"!="ALPR"]', sel)
        self.assertIn('["man_made"="surveillance"]', sel)
        calls = []

        class Fake(C.CctvOverpass):
            def query(self, q, allow_empty=True, retries=2):
                calls.append(q)
                return {"elements": []}

        op = Fake()
        op.fetch_tile({"s": 1, "w": 2, "n": 3, "e": 4})
        op.fetch_country("CA")
        for q in calls:
            self.assertNotIn(";;", q)  # an empty statement is a 400 from Overpass
            self.assertNotIn("meta", q)
            self.assertIn("out center qt", q)


class Build(unittest.TestCase):
    def test_document_counts_and_privacy(self):
        st = L.States(STATES)
        cams = [
            (C.element_to_camera({"type": "node", "id": 1, "lat": 35.84, "lon": -90.68,
                                  "tags": {"man_made": "surveillance", "surveillance": "outdoor", "operator": "Op A"}}), "AR"),
            (C.element_to_camera({"type": "node", "id": 2, "lat": 35.85, "lon": -90.69,
                                  "tags": {"man_made": "surveillance", "surveillance": "indoor", "operator": "op a"}}), "AR"),
        ]
        doc = C.build(cams, st, "2026-12-07T00:00:00Z", {"outside": 3})
        self.assertEqual(doc["count"], 2)
        self.assertEqual(doc["byState"], {"AR": 2})
        self.assertEqual(doc["operators"], ["Op A"])
        self.assertEqual(doc["excludedOutsideUS"], 3)
        self.assertEqual(len(doc["r"][0]), len(doc["fields"]))
        text = repr(doc).lower()
        for bad in ("user", "uid", "changeset", "version"):
            self.assertNotIn(bad, " ".join(doc["fields"]))
        self.assertNotIn("changeset", text)


if __name__ == "__main__":
    unittest.main()
