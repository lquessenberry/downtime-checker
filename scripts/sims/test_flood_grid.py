"""Checks for the shared flood grid."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class FloodGrid(unittest.TestCase):
    def test_model(self):
        script = ROOT / "scripts" / "sims" / "test_flood_grid.js"
        out = subprocess.run(["node", str(script)], check=True, capture_output=True, text=True)
        self.assertIn("flood grid checks passed", out.stdout)
        self.assertEqual(out.returncode, 0)


if __name__ == "__main__":
    unittest.main()
