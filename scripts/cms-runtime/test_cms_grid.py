"""Grid-scanner targets after Drupal edits (globalstatus/poll-cache.php
gsa_cms_mirror_runtime + gsa_cms_apply_grid, used by router.php load_targets).

Writes a fake CMS mirror into a temp data dir and runs the PHP functions in a
CLI subprocess. Local files only, no network.
"""

import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / "globalstatus" / "poll-cache.php"

ROWS = [
    {"name": "Google", "address": "google.com", "country": "United States", "kinds": ["tech"]},
    {"name": "Capital One", "address": "capitalone.com", "country": "United States", "kinds": ["banks"]},
    {"name": "BBC", "address": "BBC.co.uk", "country": "United Kingdom", "kinds": ["news"]},
]


@unittest.skipUnless(shutil.which("php"), "php not installed")
class CmsGridTest(unittest.TestCase):
    def setUp(self):
        self.data = tempfile.mkdtemp()
        self.v1 = Path(self.data) / "cms" / "v1"

    def tearDown(self):
        shutil.rmtree(self.data, ignore_errors=True)

    def mirror(self, runtime, path="runtime.0123456789abcdef.json"):
        self.v1.mkdir(parents=True, exist_ok=True)
        if runtime is not None:
            (self.v1 / "runtime.0123456789abcdef.json").write_text(json.dumps(runtime))
        (self.v1 / "app-config.json").write_text(json.dumps({"api": "v1", "files": {"runtime": {"path": path}}}))

    def run_php(self):
        code = (
            "$dataDir = $argv[1]; require '%s';"
            "$rows = json_decode($argv[2], true);"
            "echo json_encode(gsa_cms_apply_grid($rows, gsa_cms_mirror_runtime()));" % LIB
        )
        r = subprocess.run(["php", "-r", code, self.data, json.dumps(ROWS)], capture_output=True, text=True, timeout=30)
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout)

    def test_no_mirror_keeps_list(self):
        self.assertEqual(self.run_php(), ROWS)

    def test_hidden_and_renamed(self):
        self.mirror({"hidden": {"streams": [], "amfm": [], "grid": ["capitalone.com"]},
                     "labels": {"streams": {}, "grid": {"bbc.co.uk": "BBC News <i>"}}})
        out = self.run_php()
        self.assertEqual([r["address"] for r in out], ["google.com", "BBC.co.uk"])
        self.assertEqual(out[1]["name"], "BBC News <i>")  # plain text; the globe escapes it
        self.assertEqual(out[0]["name"], "Google")

    def test_older_export_without_grid(self):
        self.mirror({"hidden": {"streams": ["x"], "amfm": []}})
        self.assertEqual(self.run_php(), ROWS)

    def test_bad_entries_ignored(self):
        self.mirror({"hidden": {"grid": ["not a domain", 5, "../etc"]}, "labels": {"grid": {"google.com": "", "x": "y"}}})
        self.assertEqual(self.run_php(), ROWS)

    def test_bad_runtime_path_ignored(self):
        self.mirror({"hidden": {"grid": ["google.com"]}}, path="../../secret.json")
        self.assertEqual(self.run_php(), ROWS)

    def test_broken_json_ignored(self):
        self.mirror(None)
        (self.v1 / "runtime.0123456789abcdef.json").write_text("{broken")
        self.assertEqual(self.run_php(), ROWS)


if __name__ == "__main__":
    unittest.main()
