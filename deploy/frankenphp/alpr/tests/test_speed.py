"""Unit tests for the speed and red-light camera refresh (stdlib unittest)."""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import alpr_lib as L  # noqa: E402
import speed_fetch as S  # noqa: E402

STATES = os.path.join(HERE, "..", "..", "..", "..", "globalstatus", "geo", "us-states.json")


class Elements(unittest.TestCase):
    def test_speed_camera_node(self):
        c = S.element_to_camera({
            "type": "node", "id": 7, "lat": 35.84286, "lon": -90.68199,
            "tags": {"highway": "speed_camera", "maxspeed": "45 mph", "direction": "N"},
        })
        self.assertEqual(c, (0, 7, 35.84286, -90.68199, "speed", "45 mph", "N"))

    def test_enforcement_maxspeed_is_speed(self):
        c = S.element_to_camera({
            "type": "node", "id": 8, "lat": 40.1, "lon": -88.2,
            "tags": {"enforcement": "maxspeed", "maxspeed": "30"},
        })
        self.assertEqual(c[4], "speed")
        self.assertEqual(c[5], "30")

    def test_traffic_signals_is_red_light(self):
        c = S.element_to_camera({
            "type": "relation", "id": 9, "center": {"lat": 41.5, "lon": -87.6},
            "tags": {"enforcement": "traffic_signals", "direction": "forward"},
        })
        self.assertEqual((c[0], c[2], c[3], c[4], c[6]), (2, 41.5, -87.6, "red-light", "forward"))

    def test_speed_camera_beats_a_missing_enforcement(self):
        c = S.element_to_camera({
            "type": "node", "id": 3, "lat": 39.0, "lon": -104.0,
            "tags": {"highway": "speed_camera"},
        })
        self.assertEqual(c[4], "speed")

    def test_traffic_signals_wins_when_both_are_tagged(self):
        c = S.element_to_camera({
            "type": "node", "id": 4, "lat": 39.0, "lon": -104.0,
            "tags": {"highway": "speed_camera", "enforcement": "traffic_signals"},
        })
        self.assertEqual(c[4], "red-light")

    def test_drops_ways_and_unrelated_tags(self):
        self.assertIsNone(S.element_to_camera({
            "type": "way", "id": 1, "center": {"lat": 40, "lon": -100},
            "tags": {"highway": "speed_camera"},
        }))
        self.assertIsNone(S.element_to_camera({
            "type": "node", "id": 2, "lat": 40, "lon": -100,
            "tags": {"highway": "traffic_signals"},
        }))
        self.assertIsNone(S.element_to_camera({
            "type": "node", "id": 5, "lat": 40, "lon": -100,
            "tags": {"enforcement": "average_speed"},
        }))

    def test_no_editor_identity_kept(self):
        c = S.element_to_camera({
            "type": "node", "id": 6, "lat": 35.0, "lon": -90.0, "user": "someone", "uid": 12,
            "changeset": 99, "timestamp": "2025-01-01T00:00:00Z",
            "tags": {"highway": "speed_camera", "maxspeed": "40"},
        })
        self.assertNotIn("someone", repr(c))
        self.assertNotIn("operator", S.FIELDS)


class Query(unittest.TestCase):
    def test_asks_for_nodes_and_relations_and_no_meta(self):
        sel = S.tile_selector({"s": 1, "w": 2, "n": 3, "e": 4})
        self.assertIn('node["highway"="speed_camera"]', sel)
        self.assertIn('node["enforcement"="maxspeed"]', sel)
        self.assertIn('node["enforcement"="traffic_signals"]', sel)
        self.assertIn('relation["enforcement"="maxspeed"]', sel)
        self.assertIn('relation["enforcement"="traffic_signals"]', sel)
        self.assertNotIn("way[", sel)
        calls = []

        class Fake(S.SpeedOverpass):
            def query(self, q, allow_empty=True, retries=2):
                calls.append(q)
                return {"elements": []}

        op = Fake()
        op.fetch_tile({"s": 1, "w": 2, "n": 3, "e": 4})
        op.fetch_country("CA")
        for q in calls:
            self.assertNotIn(";;", q)
            self.assertNotIn("meta", q)
            self.assertIn("out center qt", q)
            self.assertNotIn("way[", q)


class Build(unittest.TestCase):
    def test_document_counts_and_privacy(self):
        st = L.States(STATES)
        speed = S.element_to_camera({
            "type": "node", "id": 1, "lat": 35.84, "lon": -90.68,
            "tags": {"highway": "speed_camera", "maxspeed": "45 mph", "direction": "N", "operator": "City"},
        })
        red = S.element_to_camera({
            "type": "relation", "id": 2, "center": {"lat": 41.88, "lon": -87.63},
            "tags": {"enforcement": "traffic_signals"}, "user": "someone",
        })
        doc = S.build([(speed, "AR"), (red, "IL")], st, "2026-12-07T00:00:00Z", {"outside": 3, "tiles": 1, "requests": 2, "raw": 2})
        self.assertEqual(doc["count"], 2)
        self.assertEqual(doc["byKind"], {"speed": 1, "red-light": 1})
        self.assertEqual(doc["fields"], S.FIELDS)
        self.assertNotIn("someone", repr(doc["r"]))
        self.assertNotIn("City", repr(doc))
        self.assertEqual(doc["licence"], S.LICENCE)
        blob = repr(doc)
        self.assertNotIn("http://", blob)
        self.assertNotIn("https://", blob)


if __name__ == "__main__":
    unittest.main()
