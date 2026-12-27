"""Runs the Node checks for the Dam Break breach and wave pictures, sound, and live counter."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NODE = "node"
JS = ROOT / "scripts" / "sims" / "test_dam_break_fx.js"


class DamBreakFx(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run([NODE, str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=30)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("dam break fx checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
