"""Runs the Node checks for the historical wildfire presets."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NODE = "node"
JS = ROOT / "scripts" / "sims" / "test_wildfire_history.js"


class WildfireHistory(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run([NODE, str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=30)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("wildfire history checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
