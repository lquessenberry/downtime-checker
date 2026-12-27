"""Unit tests for the jail and prison refresh (stdlib unittest)."""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import prison_fetch as P  # noqa: E402


class Elements(unittest.TestCase):
    def test_node_keeps_name_and_operator(self):
        c = P.element_to_row({
            "type": "node", "id": 7, "lat": 42.71399, "lon": -71.13638,
            "tags": {"amenity": "prison", "name": "Essex County Pre-release and Re-entry Center", "operator": "Essex County Sheriff"},
        })
        self.assertEqual(c, (0, 7, 42.71399, -71.13638, "Essex County Pre-release and Re-entry Center", "Essex County Sheriff"))

    def test_way_uses_center(self):
        c = P.element_to_row({
            "type": "way", "id": 9, "center": {"lat": 41.5, "lon": -87.6},
            "tags": {"amenity": "prison", "name": "County Jail"},
        })
        self.assertEqual((c[0], c[2], c[3], c[4], c[5]), (1, 41.5, -87.6, "County Jail", ""))

    def test_drops_other_amenities_and_editor_names(self):
        self.assertIsNone(P.element_to_row({
            "type": "node", "id": 2, "lat": 40, "lon": -100,
            "tags": {"amenity": "police"},
        }))
        c = P.element_to_row({
            "type": "node", "id": 6, "lat": 35.0, "lon": -90.0, "user": "someone", "uid": 12,
            "changeset": 99,
            "tags": {"amenity": "prison", "operator": "State DOC"},
        })
        self.assertNotIn("someone", repr(c))
        self.assertEqual(c[5], "State DOC")

    def test_strips_urls_from_operator(self):
        c = P.element_to_row({
            "type": "node", "id": 8, "lat": 40.0, "lon": -88.0,
            "tags": {"amenity": "prison", "operator": "See https://example.com/jail for details"},
        })
        self.assertNotIn("http", c[5])
        self.assertNotIn("example.com", c[5])


class Query(unittest.TestCase):
    def test_asks_for_nodes_ways_and_relations_without_meta(self):
        sel = P.tile_selector({"s": 1, "w": 2, "n": 3, "e": 4})
        self.assertIn('node["amenity"="prison"]', sel)
        self.assertIn('way["amenity"="prison"]', sel)
        self.assertIn('relation["amenity"="prison"]', sel)
        self.assertNotIn("meta", sel)
        self.assertNotIn("out", sel)


class Build(unittest.TestCase):
    def test_build_has_no_editor_or_url(self):
        class Names:
            names = {"MA": "Massachusetts"}
        doc = P.build([
            ((0, 1, 42.71, -71.14, "Essex County Pre-release and Re-entry Center", "Essex County Sheriff"), "MA"),
        ], Names(), "2026-12-07T00:00:00Z", {"outside": 0})
        blob = repr(doc)
        self.assertEqual(doc["count"], 1)
        self.assertEqual(doc["kind"], "jails-prisons")
        self.assertNotIn("http", blob)
        self.assertNotIn("user", doc["fields"])
        self.assertEqual(doc["r"][0][4], 0)
