#!/usr/bin/env python3
import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
import refresh_prod_data as R  # noqa: E402


class PayloadTests(unittest.TestCase):
    def test_ignores_fetch_timestamps(self):
        a = {"count": 10, "fetchedAt": "2026-01-01T00:00:00Z", "r": [1], "stats": {"seconds": 9, "requests": 3, "tiles": 2}}
        b = {"count": 10, "fetchedAt": "2026-01-08T00:00:00Z", "r": [1], "stats": {"seconds": 11, "requests": 4, "tiles": 2}}
        self.assertEqual(R.payload(a), R.payload(b))

    def test_detects_row_change(self):
        a = {"count": 10, "fetchedAt": "x", "r": [1]}
        b = {"count": 11, "fetchedAt": "x", "r": [1, 2]}
        self.assertNotEqual(R.payload(a), R.payload(b))

    def test_asof_change_counts(self):
        a = {"count": 10, "asOf": "2026-12-01T00:00:00Z", "r": [1]}
        b = {"count": 10, "asOf": "2026-12-08T00:00:00Z", "r": [1]}
        self.assertNotEqual(R.payload(a), R.payload(b))


class DropTests(unittest.TestCase):
    def test_twenty_percent(self):
        self.assertFalse(R.dropped(100, 80))
        self.assertTrue(R.dropped(100, 79))
        self.assertFalse(R.dropped(100, 100))
        self.assertFalse(R.dropped(0, 0))
        self.assertFalse(R.dropped(None, 10))
        self.assertTrue(R.dropped(83, 66))  # cell-site floor
        self.assertFalse(R.dropped(83, 67))


class WriteGzTests(unittest.TestCase):
    def test_roundtrip(self):
        import json, tempfile
        d=tempfile.mkdtemp()
        src=os.path.join(d,"c.json")
        dest=os.path.join(d,"c.json.gz")
        with open(src,"w",encoding="utf-8") as f: json.dump({"count":3},f)
        R.write_gz(src,dest)
        self.assertEqual(R.load(dest,gz=True),{"count":3})
        # prefers the fetcher twin when present
        with open(src+".gz","wb") as f: f.write(b"not-used-if-we-wrote-already")
        dest2=os.path.join(d,"d.json.gz")
        # write a real twin
        import gzip, shutil
        with open(src,"rb") as inp, gzip.open(src+".gz","wb") as out: shutil.copyfileobj(inp,out)
        R.write_gz(src,dest2)
        self.assertEqual(R.load(dest2,gz=True),{"count":3})


class LayerListTests(unittest.TestCase):
    NEW = {
        "Body-worn Cameras": "body-worn-cameras.json", "Drones": "drones.json",
        "Third-party Investigative Platforms": "investigative-platforms.json",
        "Camera Registry": "camera-registries.json", "Real-Time Crime Center": "real-time-crime-centers.json",
        "Gunshot Detection": "gunshot-detection.json", "Software-Directed Policing": "predictive-policing.json",
        "Video Analytics": "video-analytics.json", "Fusion Center": "fusion-centers.json",
    }

    def test_twelve_atlas_layers_plus_camera_files(self):
        ids = [l["id"] for l in R.LAYERS]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(len([l for l in R.LAYERS if l["id"] not in ("cameras", "cctv", "speed")]), 12)
        self.assertIn("cctv", ids)
        self.assertIn("speed", ids)

    def test_new_layers_use_the_atlas_technology_column(self):
        by_tech = {l.get("tech"): l for l in R.LAYERS}
        for tech, dest in self.NEW.items():
            self.assertIn(tech, by_tech)
            self.assertEqual(by_tech[tech]["dest"], dest)
            self.assertFalse(by_tech[tech]["gz"])

    def test_dests_and_kinds_are_unique(self):
        dests = [l["dest"] for l in R.LAYERS]
        kinds = [l.get("kind") for l in R.LAYERS if l.get("kind")]
        self.assertEqual(len(dests), len(set(dests)))
        self.assertEqual(len(kinds), len(set(kinds)))

    def test_every_layer_file_is_in_the_tree_and_the_workflow(self):
        root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
        wf = open(os.path.join(root, ".github", "workflows", "refresh-surveillance-data.yml"), encoding="utf-8").read()
        for l in R.LAYERS:
            self.assertTrue(os.path.isfile(os.path.join(root, "globalstatus", "layers-data", "alpr", l["dest"])), l["dest"])
            self.assertIn("globalstatus/layers-data/alpr/" + l["dest"], wf, l["dest"])

    def test_every_layer_has_a_drop_guard_count(self):
        # The 20% guard in main() reads "count" from each file.
        import json
        root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
        for l in R.LAYERS:
            doc = R.load(os.path.join(root, "globalstatus", "layers-data", "alpr", l["dest"]), gz=l["gz"])
            self.assertGreater(int(doc.get("count") or 0), 0, l["id"])


if __name__ == "__main__":
    unittest.main()
