"""Live-cam networks switched off in Drupal (globalstatus/live-cams.php
gsa_lc_cms_off + gsa_lc_layer_keys, read from the local CMS mirror through
poll-cache.php gsa_cms_mirror_runtime). Local files only, no network.
"""

import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "globalstatus" / "poll-cache.php"
CAMS = ROOT / "globalstatus" / "live-cams.php"



# Built-in networks plus Live Environment Streams keys for a layer
# (globalstatus/live-cams-les.json, appended in gsa_lc_layers).
BUILTIN = {
    "ushighways": ["caltrans", "iowadot", "deldot", "illinois", "modot"],
    "uk": ["tfl"],
}


def les_keys(layer):
    data = json.loads((ROOT / "globalstatus" / "live-cams-les.json").read_text())
    return [k for k, block in data.items() if isinstance(block, dict) and block.get("layer") == layer]


def layer_keys(layer):
    return BUILTIN.get(layer, []) + les_keys(layer)

@unittest.skipUnless(shutil.which("php"), "php not installed")
class CmsLiveCamsTest(unittest.TestCase):
    def setUp(self):
        self.data = tempfile.mkdtemp()
        self.v1 = Path(self.data) / "cms" / "v1"

    def tearDown(self):
        shutil.rmtree(self.data, ignore_errors=True)

    def mirror(self, runtime):
        self.v1.mkdir(parents=True, exist_ok=True)
        (self.v1 / "runtime.0123456789abcdef.json").write_text(json.dumps(runtime))
        (self.v1 / "app-config.json").write_text(json.dumps({"api": "v1", "files": {"runtime": {"path": "runtime.0123456789abcdef.json"}}}))

    def keys(self, layer):
        code = ("$dataDir = $argv[1]; require '%s'; require '%s';"
                "echo json_encode(array('keys' => gsa_lc_layer_keys($argv[2]), 'off' => array_keys(gsa_lc_cms_off())));" % (CACHE, CAMS))
        r = subprocess.run(["php", "-r", code, self.data, layer], capture_output=True, text=True, timeout=30)
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout)

    def test_no_mirror_keeps_every_network(self):
        self.assertEqual(self.keys("ushighways")["keys"], layer_keys("ushighways"))

    def test_switched_off_networks_dropped(self):
        self.mirror({"hidden": {"streams": [], "amfm": [], "grid": [], "cams": ["iowadot", "tfl", "Bad Key", 5, "../x"]}})
        out = self.keys("ushighways")
        self.assertEqual(out["keys"], [k for k in layer_keys("ushighways") if k != "iowadot"])
        self.assertEqual(sorted(out["off"]), ["iowadot", "tfl"])
        self.assertEqual(self.keys("uk")["keys"], [])

    def test_older_export_without_cams(self):
        self.mirror({"hidden": {"streams": [], "amfm": [], "grid": []}})
        self.assertEqual(self.keys("uk")["keys"], ["tfl"])

    def test_unknown_layer_is_empty(self):
        self.assertEqual(self.keys("nope")["keys"], [])


if __name__ == "__main__":
    unittest.main()
