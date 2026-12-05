"""Shipwrecks layer: seed rows, kind enum in schema/config, update hook. Run: python3 -m unittest cms/scripts/test_shipwrecks_seed.py"""
import json, re, unittest
from pathlib import Path
M = Path(__file__).resolve().parents[1] / "web/modules/custom/gs_core"

class T(unittest.TestCase):
    def test_layer_row(self):
        rows = json.loads((M / "seed/layers.json").read_text())
        rows = rows["items"]
        hit = [r for r in rows if r.get("key") == "shipwrecks"]
        self.assertEqual(len(hit), 1)
        self.assertEqual(hit[0]["kind"], "shipwrecks")
        keys = [r["key"] for r in rows]
        self.assertEqual(len(keys), len(set(keys)), "layer keys must be unique")
        self.assertIn("ntsb-aviation-accidents", keys)
        self.assertIn("census-places", keys)
    def test_sources_credit_every_data_set(self):
        rows = json.loads((M / "seed/sources.json").read_text())
        rows = rows["items"]
        sw = [r for r in rows if str(r.get("id", "")).startswith("build-shipwrecks")]
        self.assertEqual(len(sw), 3)
    def test_kind_enum_everywhere(self):
        self.assertIn('"shipwrecks"', (M / "schema/registry.schema.json").read_text())
        self.assertIn("value: shipwrecks", (M / "config/install/field.storage.node.field_layer_kind.yml").read_text())
        self.assertIn('"shipwrecks"', (M.parents[3] / "scripts/build_config.py").read_text())
    def test_update_hook_number_is_unique(self):
        nums = re.findall(r"function gs_core_update_(\d+)\(", (M / "gs_core.install").read_text())
        self.assertEqual(len(nums), len(set(nums)))
        self.assertIn("11030", nums)

if __name__ == "__main__":
    unittest.main()
