"""Unit tests (no model, no network): tokenizer parity, query parsing, geo, ranking, filters.
Run: python3 -m unittest discover -s deploy/frankenphp/rag/tests   (needs numpy for the vector test only)"""
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import ragsearch as R  # noqa: E402
from gs_embed import WordPiece  # noqa: E402

PUB = os.environ.get("GS_PUBLIC_REPO", os.path.join(os.path.dirname(__file__), "../../../../globalstatus"))


def item(i, typ, title, text, lat=None, lon=None, layer="l1", tier="free", rank=0, **k):
    return dict(id=f"{typ}:{i}", hash=f"{i:032x}", type=typ, title=title, header=f"{typ}: {title}", text=text, lat=lat, lon=lon,
                layer=layer, layers=[layer], min_tier=tier, tier_rank=rank, **k)


class FakeCorpus(R.Corpus):
    def __init__(self, items, layers):
        self.gaz = R.Gazetteer(PUB)
        self.items, self.layers = items, layers
        self.vec, self.vec_index, self.tier_rank = None, {}, {"free": 0, "pro": 1}
        self._live = {}
        self.pub = PUB
        self._index_text()


ITEMS = [
    item(1, "pin", "Nevada Test Site", "Nuclear weapons test site north of Las Vegas.", 37.1, -116.0),
    item(2, "pin", "Trinity Site", "First nuclear test, New Mexico.", 33.67, -106.47),
    item(3, "pin", "Jonesboro Memorial", "A memorial in Jonesboro, Arkansas.", 35.84, -90.70),
    item(4, "layer", "POWER OUTAGES", "Customers without power by county."),
    item(5, "pin", "Pro-only pin", "nuclear secret site", 37.2, -116.1, layer="l2", tier="pro", rank=1),
    item(6, "pin", "Far away", "Jonesboro Georgia thing", 33.5, -84.3),
]
LAYERS = {"l1": {"name": "L1", "tier": "free", "tier_rank": 0, "credit": "Someone", "credit_url": None, "licence": "PD", "group": "G", "live_path": None},
          "l2": {"name": "L2", "tier": "pro", "tier_rank": 1}}


class T(unittest.TestCase):
    def setUp(self):
        self.c = FakeCorpus(ITEMS, LAYERS)

    def test_wordpiece_matches_known_ids(self):
        vocab = os.environ.get("GS_RAG_MODEL", "/workspace/gs-rag-build/model") + "/vocab.txt"
        if not os.path.exists(vocab):
            self.skipTest("model vocab not present")
        wp = WordPiece(vocab)
        ids = wp.encode("Hospitals near Jonesboro!")
        self.assertEqual(ids[0], 101)
        self.assertEqual(ids[-1], 102)
        self.assertGreater(len(ids), 5)

    def test_parse_state_and_city(self):
        _, p, _, _ = R.parse_query("nuclear test sites in Nevada", self.c.gaz)
        self.assertEqual((p["kind"], p["name"]), ("state", "Nevada"))
        _, p, k, _ = R.parse_query("hospitals near Jonesboro", self.c.gaz)
        self.assertEqual((p["kind"], p["name"], k), ("city", "Jonesboro", "hospitals"))
        _, p, _, _ = R.parse_query("what does the outage layer show", self.c.gaz)
        self.assertIsNone(p)

    def test_city_with_region_picks_state(self):
        p = self.c.gaz.resolve("Jonesboro", "AR")
        self.assertEqual(p["admin"], "AR")

    def test_state_polygon(self):
        self.assertTrue(self.c.gaz.in_state("NV", 36.17, -115.14))
        self.assertFalse(self.c.gaz.in_state("NV", 34.05, -118.24))

    def test_state_filter_excludes_other_states(self):
        out = self.c.search("nuclear test sites in Nevada")[0]
        ids = [r["id"] for r in out["results"]]
        self.assertIn("pin:1", ids)
        self.assertNotIn("pin:2", ids)

    def test_radius_filter_and_distance(self):
        out = self.c.search("memorial near Jonesboro")[0]
        ids = [r["id"] for r in out["results"]]
        self.assertIn("pin:3", ids)
        self.assertNotIn("pin:6", ids)  # Jonesboro, Georgia is > 80 km from Jonesboro, Arkansas
        self.assertLess(out["results"][0]["distance_km"], 5)

    def test_tier_filter(self):
        free = self.c.search("nuclear", tier="free")[0]["results"]
        pro = self.c.search("nuclear", tier="pro")[0]["results"]
        self.assertNotIn("pin:5", [r["id"] for r in free])
        self.assertIn("pin:5", [r["id"] for r in pro])

    def test_cards_cite_source_layer(self):
        r = self.c.search("nevada test site")[0]["results"][0]
        self.assertEqual(r["source_layer"]["credit"], "Someone")
        self.assertEqual(r["source_layer"]["licence"], "PD")

    def test_keyword_mode_without_vectors(self):
        self.assertEqual(self.c.search("power outages")[0]["mode"], "keyword")
        self.assertEqual(self.c.search("power outage")[0]["results"][0]["id"], "layer:4")

    def test_latlon_override(self):
        out = self.c.search("memorial", lat=35.84, lon=-90.70, radius_km=10)[0]
        self.assertEqual(out["results"][0]["id"], "pin:3")

    def test_live_rejects_bad_paths(self):
        self.c.layers["bad"] = {"name": "x", "live_path": "../etc/passwd", "tier": "free", "tier_rank": 0}
        self.assertIsNone(self.c.live("bad"))

    def test_infra_tiles(self):
        near = self.c.infra_near("hospitals", 35.842, -90.704, 20)
        self.assertTrue(near and near[0]["distance_km"] < 3)
        self.assertEqual(self.c.infra_near("nope", 0, 0), [])

    def test_haversine(self):
        self.assertAlmostEqual(R.haversine(0, 0, 0, 1), 111.19, delta=0.3)


if __name__ == "__main__":
    unittest.main()
