"""Runs the Node checks for the Nuke Simulator's Historical Detonations (Hiroshima and Nagasaki)."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / "scripts" / "sims" / "test_nuke_history.js"


class NukeHistory(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run(["node", str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=30)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("nuke history checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
