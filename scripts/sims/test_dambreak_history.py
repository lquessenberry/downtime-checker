"""Runs the Node checks for the historical dam failures in the Dam Break Simulator."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / "scripts" / "sims" / "test_dambreak_history.js"


class DamBreakHistory(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run(["node", str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=60)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("dam break history checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
