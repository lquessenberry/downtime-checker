"""Runs the Node checks for the phone auto-fold of simulator panels on Run."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / "scripts" / "sims" / "test_mobile_autoclose.js"


class MobileAutoClose(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run(["node", str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=30)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("mobile sim auto-close checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
