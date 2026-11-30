"""Poller cadences from the CMS export (globalstatus/poll-cache.php).

Serves a fake /api/v1 export on 127.0.0.1 and runs the PHP functions in a
CLI subprocess. Needs php on PATH (skipped otherwise).
"""

import json
import os
import shutil
import subprocess
import tempfile
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / "globalstatus" / "poll-cache.php"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipUnless(shutil.which("php"), "php not installed")
class CmsCadenceTest(unittest.TestCase):
    def setUp(self):
        self.web = tempfile.mkdtemp()
        self.tmp = tempfile.mkdtemp()
        self.srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=self.web))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = "http://127.0.0.1:%d/api/v1/" % self.srv.server_port
        os.makedirs(os.path.join(self.web, "api", "v1"))

    def tearDown(self):
        self.srv.shutdown()
        shutil.rmtree(self.web, ignore_errors=True)
        shutil.rmtree(self.tmp, ignore_errors=True)

    def export(self, jobs):
        d = Path(self.web) / "api" / "v1"
        (d / "runtime.0123456789abcdef.json").write_text(json.dumps({"jobs": jobs}))
        (d / "app-config.json").write_text(json.dumps({"files": {"runtime": {"path": "runtime.0123456789abcdef.json"}}}))

    def ttl(self, names, base=None, sapi_cli=True):
        code = "require %s; echo json_encode(array_map('gsa_source_base_ttl', json_decode($argv[1], true)));" % json.dumps(str(LIB))
        env = dict(os.environ, TMPDIR=self.tmp)
        env.pop("GS_CMS_RUNTIME", None)
        if base is not None:
            env["GS_CMS_RUNTIME"] = base
        out = subprocess.run(["php", "-r", code, json.dumps(names)], env=env, capture_output=True, text=True, timeout=60)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_unset_uses_builtin_table(self):
        self.assertEqual(self.ttl(["aircraft", "mil", "space-wildfires"]), [180, 900, 10800])

    def test_cms_cadence_applies_with_floors(self):
        self.export([
            {"key": "poll-aircraft", "cadence_seconds": 1200, "enabled": True},
            {"key": "poll-mil", "cadence_seconds": 300, "enabled": True},
            {"key": "poll-ioda", "cadence_seconds": 60, "enabled": True},
            {"key": "poll-delays", "cadence_seconds": 180, "enabled": True},
            {"key": "poll-tfr", "cadence_seconds": 999999, "enabled": True},
            {"key": "poll-ripe", "cadence_seconds": 1800, "enabled": False},
            {"key": "cms-export", "cadence_seconds": 5, "enabled": True},
        ])
        self.assertEqual(self.ttl(["aircraft", "mil", "ioda", "delays", "tfr", "ripe", "outages"], self.base),
                         [1200, 900, 300, 300, 86400, 600, 600])

    def test_aircraft_may_poll_every_three_minutes(self):
        self.export([{"key": "poll-aircraft", "cadence_seconds": 60, "enabled": True},
                     {"key": "poll-jamming", "cadence_seconds": 180, "enabled": True}])
        self.assertEqual(self.ttl(["aircraft", "jamming"], self.base), [180, 900])

    def test_unreachable_cms_falls_back(self):
        self.assertEqual(self.ttl(["aircraft", "jamming"], "http://127.0.0.1:9/api/v1/"), [180, 900])

    def test_bad_runtime_path_is_ignored(self):
        d = Path(self.web) / "api" / "v1"
        (d / "app-config.json").write_text(json.dumps({"files": {"runtime": {"path": "../../etc/passwd"}}}))
        self.assertEqual(self.ttl(["aircraft"], self.base), [180])

    def test_cache_survives_cms_going_away(self):
        self.export([{"key": "poll-aircraft", "cadence_seconds": 1500, "enabled": True}])
        self.assertEqual(self.ttl(["aircraft"], self.base), [1500])
        self.srv.shutdown()
        self.assertEqual(self.ttl(["aircraft"], self.base), [1500])

    def test_plain_http_hosts_are_refused(self):
        self.export([{"key": "poll-aircraft", "cadence_seconds": 1500, "enabled": True}])
        base = self.base.replace("127.0.0.1", "localhost")
        self.assertEqual(self.ttl(["aircraft"], base), [180])


if __name__ == "__main__":
    unittest.main()
