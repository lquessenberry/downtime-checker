"""Runs the Node checks for the historical pandemics in the Disease Simulator."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
JS = ROOT / "scripts" / "sims" / "test_disease_history.js"


class DiseaseHistory(unittest.TestCase):
    def test_node_checks(self):
        proc = subprocess.run(["node", str(JS)], cwd=str(ROOT), capture_output=True, text=True, timeout=60)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("disease history checks passed", proc.stdout)


if __name__ == "__main__":
    unittest.main()
