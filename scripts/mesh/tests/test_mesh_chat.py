"""GLOBAL CHAT (mesh web chat) tests: PHP relay, browser chat helpers and the
dormant radio-bridge drafts. Runs the PHP/Node/Python test scripts and lints the
relay (CI only php -l's top-level globalstatus/*.php). Skips a runtime that is
not installed."""
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
BRIDGE = ROOT / "tools" / "mesh-bridge"
SITE = ROOT / "globalstatus"


def run(cmd, cwd=ROOT):
    out = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=120)
    return out.returncode, out.stdout + out.stderr


class MeshChatTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which("php"), "php not installed")
    def test_relay_lints(self):
        code, out = run(["php", "-l", str(SITE / "mesh" / "relay.php")])
        self.assertEqual(code, 0, out)

    @unittest.skipUnless(shutil.which("php"), "php not installed")
    def test_relay(self):
        code, out = run(["php", str(HERE / "mesh-relay-test.php")])
        self.assertEqual(code, 0, out)
        self.assertIn("all passed", out)

    @unittest.skipUnless(shutil.which("php"), "php not installed")
    def test_map_and_bridge_relay(self):
        code, out = run(["php", str(HERE / "mesh-map-bridge-test.php")])
        self.assertEqual(code, 0, out)
        self.assertIn("all passed", out)

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_chat_helpers(self):
        code, out = run(["node", str(HERE / "mesh-chat-test.js")])
        self.assertEqual(code, 0, out)
        self.assertIn("all passed", out)

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_option_a_draft(self):
        code, out = run(["node", str(BRIDGE / "tests" / "mesh-mqtt-test.js")], cwd=BRIDGE)
        self.assertEqual(code, 0, out)

    def test_bridge_codec(self):
        code, out = run([sys.executable, str(BRIDGE / "tests" / "mesh-codec-test.py")], cwd=BRIDGE)
        self.assertEqual(code, 0, out)
        self.assertIn("all passed", out)

    def test_page_wiring_and_dormant_radio(self):
        html = (SITE / "index.html").read_text(encoding="utf-8")
        self.assertRegex(html, r'/mesh-chat\.js\?v=\w+')
        self.assertRegex(html, r'/mesh-chat\.css\?v=\w+')
        self.assertNotIn("mesh-mqtt", html)
        self.assertFalse((SITE / "mesh-mqtt.js").exists())
        self.assertFalse(any(SITE.rglob("mesh_bridge.py")))
        js = (SITE / "mesh-chat.js").read_text(encoding="utf-8")
        self.assertIn("Bridge site chat ↔ my mesh radio", js)
        self.assertIn("BRIDGING TO MESH RADIO", js)
        self.assertIn("CONNECT MESH RADIO TO BRIDGE", js)
        self.assertNotIn("World", js)
        popup = (SITE / "sdr-popup.js").read_text(encoding="utf-8")
        self.assertIn('["gchat", "GLOBAL CHAT"]', popup)
        self.assertIn("SHARE LIVE FEED: OFF", popup)
        self.assertIn("SITE MESH RADIOS", popup)

    def test_runtime_data_never_tracked(self):
        code, out = run(["git", "ls-files", "globalstatus/data/mesh-chat", "globalstatus/mesh/data"])
        self.assertEqual(code, 0, out)
        tracked = [line for line in out.split() if line]
        self.assertEqual(tracked, ["globalstatus/mesh/data/.htaccess"])
        deny = (SITE / "mesh" / "data" / ".htaccess").read_text(encoding="utf-8")
        self.assertIn("Require all denied", deny)


if __name__ == "__main__":
    unittest.main()
