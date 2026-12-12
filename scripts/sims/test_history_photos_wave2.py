"""Runs the Node checks for historical photos on the Flood, Wildfire and Asteroid cards (GS-148 wave 2)."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / "scripts" / "sims" / "test_history_photos_wave2.js"


class HistoryPhotosWave2(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run(["node", str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=60)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("history photos wave 2 checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
