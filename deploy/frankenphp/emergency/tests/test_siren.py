"""Unit tests for the emergency siren refresh (stdlib unittest)."""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import siren_fetch as S  # noqa: E402


class Elements(unittest.TestCase):
    def test_node_keeps_type_purpose_and_operator(self):
        c = S.element_to_row({
            "type": "node", "id": 7, "lat": 35.84286, "lon": -90.68199,
            "tags": {"emergency": "siren", "siren:type": "electronic", "siren:purpose": "tornado", "operator": "City of Jonesboro"},
        })
        self.assertEqual(c, (0, 7, 35.84286, -90.68199, "electronic", "tornado", "City of Jonesboro"))

    def test_way_uses_center(self):
        c = S.element_to_row({
            "type": "way", "id": 9, "center": {"lat": 41.5, "lon": -87.6},
            "tags": {"emergency": "siren", "siren:purpose": "civil_defense"},
        })
        self.assertEqual((c[0], c[2], c[3], c[4], c[5]), (1, 41.5, -87.6, "", "civil_defense"))

    def test_drops_other_emergencies_and_editor_names(self):
        self.assertIsNone(S.element_to_row({
            "type": "node", "id": 2, "lat": 40, "lon": -100,
            "tags": {"emergency": "ambulance_station"},
        }))
        c = S.element_to_row({
            "type": "node", "id": 6, "lat": 35.0, "lon": -90.0, "user": "someone", "uid": 12,
            "changeset": 99,
            "tags": {"emergency": "siren", "operator": "County EMA"},
        })
        self.assertNotIn("someone", repr(c))
        self.assertEqual(c[6], "County EMA")

    def test_strips_urls_from_operator(self):
        c = S.element_to_row({
            "type": "node", "id": 8, "lat": 40.0, "lon": -88.0,
            "tags": {"emergency": "siren", "operator": "See https://example.com/siren for details"},
        })
        self.assertNotIn("http", c[6])
        self.assertNotIn("example.com", c[6])


class Query(unittest.TestCase):
    def test_asks_for_nodes_ways_and_relations_without_meta(self):
        sel = S.tile_selector({"s": 1, "w": 2, "n": 3, "e": 4})
        self.assertIn('node["emergency"="siren"]', sel)
        self.assertIn('way["emergency"="siren"]', sel)
        self.assertIn('relation["emergency"="siren"]', sel)
        self.assertNotIn("meta", sel)
        self.assertNotIn("out", sel)


class Build(unittest.TestCase):
    def test_build_has_no_editor_or_url(self):
        class Names:
            names = {"AR": "Arkansas"}
        doc = S.build([
            ((0, 1, 35.1, -90.2, "electronic", "tornado", "County EMA"), "AR"),
        ], Names(), "2026-12-07T00:00:00Z", {"outside": 0})
        blob = repr(doc)
        self.assertEqual(doc["count"], 1)
        self.assertEqual(doc["kind"], "emergency-sirens")
        self.assertNotIn("http", blob)
        self.assertNotIn("user", doc["fields"])
        self.assertEqual(doc["r"][0][5], 0)
