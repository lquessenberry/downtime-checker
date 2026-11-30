"""CMS export mirror (globalstatus/poll-cache.php gsa_cms_mirror).

Serves a fake /api/v1 export on 127.0.0.1 and runs the PHP function in a CLI
subprocess with a temp data dir. Needs php with xxh128 (PHP 8.1+); skipped
otherwise.
"""

import json
import os
import shutil
import subprocess
import tempfile
import threading
import time
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / "globalstatus" / "poll-cache.php"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def xxh128(data):
    r = subprocess.run(["php", "-r", "echo hash('xxh128', stream_get_contents(STDIN));"], input=data, capture_output=True, check=True)
    return r.stdout.decode()


@unittest.skipUnless(shutil.which("php"), "php not installed")
class CmsMirrorTest(unittest.TestCase):
    def setUp(self):
        self.web = tempfile.mkdtemp()
        self.data = tempfile.mkdtemp()
        self.srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=self.web))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = "http://127.0.0.1:%d/api/v1/" % self.srv.server_port
        self.v1 = Path(self.web) / "api" / "v1"
        (self.v1 / "pins").mkdir(parents=True)

    def tearDown(self):
        self.srv.shutdown()
        self.srv.server_close()
        shutil.rmtree(self.web, ignore_errors=True)
        shutil.rmtree(self.data, ignore_errors=True)

    def put(self, name, obj, rev="r1", tamper=False, bad_path=None):
        files = {}
        for key, body in obj.items():
            raw = json.dumps(body).encode()
            h = xxh128(raw)
            path = "%s.%s.json" % (key, h[:16])
            (self.v1 / path).write_bytes(raw + (b" " if tamper and key == name else b""))
            files[key] = {"path": bad_path if (bad_path and key == name) else path, "hash": h}
        (self.v1 / "app-config.json").write_text(json.dumps({"api": "v1", "revision": rev, "files": files}))
        return files

    def mirror(self, force=True, base=None, extra_env=None):
        code = ("$dataDir = $argv[1]; require %s; echo json_encode(gsa_cms_mirror($argv[2] === '1'));" % json.dumps(str(LIB)))
        env = dict(os.environ, GS_CMS_RUNTIME=self.base if base is None else base)
        env.update(extra_env or {})
        r = subprocess.run(["php", "-r", code, self.data, "1" if force else "0"], capture_output=True, text=True, env=env, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout.strip().splitlines()[-1])

    def out(self, rel):
        return Path(self.data) / "cms" / "v1" / rel

    def test_mirrors_all_files_then_config_last(self):
        files = self.put("registry", {"registry": {"layers": []}, "pins/pack-1": {"a": 1}})
        res = self.mirror()
        self.assertTrue(res["ok"], res)
        self.assertEqual(res["fetched"], 2)
        for f in files.values():
            self.assertTrue(self.out(f["path"]).is_file())
        self.assertEqual(json.loads(self.out("app-config.json").read_text())["revision"], "r1")

    def test_unchanged_files_not_refetched_and_ttl_gate(self):
        self.put("registry", {"registry": {"layers": []}})
        self.mirror()
        self.assertEqual(self.mirror()["fetched"], 0)
        self.assertEqual(self.mirror(force=False).get("skipped"), "fresh")

    def test_hash_mismatch_keeps_last_good_mirror(self):
        self.put("registry", {"registry": {"layers": [1]}}, rev="good")
        self.assertTrue(self.mirror()["ok"])
        self.put("registry", {"registry": {"layers": [2]}}, rev="bad", tamper=True)
        res = self.mirror()
        self.assertFalse(res["ok"])
        self.assertIn("hash", res["error"])
        self.assertEqual(json.loads(self.out("app-config.json").read_text())["revision"], "good")
        self.assertEqual(self.mirror(force=False).get("skipped"), "retry later")

    def test_unsafe_path_rejected(self):
        self.put("registry", {"registry": {}}, bad_path="../../etc/passwd.0123456789abcdef.json")
        res = self.mirror()
        self.assertFalse(res["ok"])
        self.assertFalse(self.out("app-config.json").exists())

    def test_unset_or_plain_http_base_does_nothing(self):
        self.put("registry", {"registry": {}})
        self.assertEqual(self.mirror(base="").get("skipped"), "GS_CMS_RUNTIME unset")
        self.assertEqual(self.mirror(base="http://example.com/api/v1/").get("skipped"), "GS_CMS_RUNTIME unset")
        self.assertFalse((Path(self.data) / "cms" / "v1" / "app-config.json").exists())

    def test_old_unlisted_files_pruned(self):
        self.put("registry", {"registry": {"v": 1}})
        self.mirror()
        old = self.out("stale.0123456789abcdef.json")
        old.write_text("{}")
        past = time.time() - 3 * 86400
        os.utime(old, (past, past))
        res = self.mirror()
        self.assertEqual(res["pruned"], 1)
        self.assertFalse(old.exists())


if __name__ == "__main__":
    unittest.main()
