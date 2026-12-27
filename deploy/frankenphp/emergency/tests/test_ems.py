"""Unit tests for the EMS / ambulance station refresh (stdlib unittest)."""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import ems_fetch as E  # noqa: E402


class Elements(unittest.TestCase):
    def test_node_keeps_name_and_operator(self):
        c = E.element_to_row({
            "type": "node", "id": 7, "lat": 43.00091, "lon": -87.9033,
            "tags": {"emergency": "ambulance_station", "name": "Bell Ambulance Station 2", "operator": "Bell Ambulance"},
        })
        self.assertEqual(c, (0, 7, 43.00091, -87.9033, "Bell Ambulance Station 2", "Bell Ambulance"))

    def test_way_uses_center(self):
        c = E.element_to_row({
            "type": "way", "id": 9, "center": {"lat": 41.5, "lon": -87.6},
            "tags": {"emergency": "ambulance_station", "name": "Station 9"},
        })
        self.assertEqual((c[0], c[2], c[3], c[4], c[5]), (1, 41.5, -87.6, "Station 9", ""))

    def test_drops_other_emergencies_and_editor_names(self):
        self.assertIsNone(E.element_to_row({
            "type": "node", "id": 2, "lat": 40, "lon": -100,
            "tags": {"emergency": "siren"},
        }))
        c = E.element_to_row({
            "type": "node", "id": 6, "lat": 35.0, "lon": -90.0, "user": "someone", "uid": 12,
            "changeset": 99,
            "tags": {"emergency": "ambulance_station", "operator": "County EMS"},
        })
        self.assertNotIn("someone", repr(c))
        self.assertEqual(c[5], "County EMS")

    def test_strips_urls_from_operator(self):
        c = E.element_to_row({
            "type": "node", "id": 8, "lat": 40.0, "lon": -88.0,
            "tags": {"emergency": "ambulance_station", "operator": "See https://example.com/ems for details"},
        })
        self.assertNotIn("http", c[5])
        self.assertNotIn("example.com", c[5])


class Query(unittest.TestCase):
    def test_asks_for_nodes_ways_and_relations_without_meta(self):
        sel = E.tile_selector({"s": 1, "w": 2, "n": 3, "e": 4})
        self.assertIn('node["emergency"="ambulance_station"]', sel)
        self.assertIn('way["emergency"="ambulance_station"]', sel)
        self.assertIn('relation["emergency"="ambulance_station"]', sel)
        self.assertNotIn("meta", sel)
        self.assertNotIn("out", sel)


class Build(unittest.TestCase):
    def test_build_has_no_editor_or_url(self):
        class Names:
            names = {"WI": "Wisconsin"}
        doc = E.build([
            ((0, 1, 43.0, -87.9, "Bell Ambulance Station 2", "Bell Ambulance"), "WI"),
        ], Names(), "2026-12-07T00:00:00Z", {"outside": 0})
        blob = repr(doc)
        self.assertEqual(doc["count"], 1)
        self.assertEqual(doc["kind"], "ambulance-stations")
        self.assertNotIn("http", blob)
        self.assertNotIn("user", doc["fields"])
        self.assertEqual(doc["r"][0][4], 0)
