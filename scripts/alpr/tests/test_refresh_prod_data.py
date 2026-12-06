#!/usr/bin/env python3
import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
import refresh_prod_data as R  # noqa: E402


class PayloadTests(unittest.TestCase):
    def test_ignores_fetch_timestamps(self):
        a = {"count": 10, "fetchedAt": "2026-01-01T00:00:00Z", "r": [1], "stats": {"seconds": 9, "requests": 3, "tiles": 2}}
        b = {"count": 10, "fetchedAt": "2026-01-08T00:00:00Z", "r": [1], "stats": {"seconds": 11, "requests": 4, "tiles": 2}}
        self.assertEqual(R.payload(a), R.payload(b))

    def test_detects_row_change(self):
        a = {"count": 10, "fetchedAt": "x", "r": [1]}
        b = {"count": 11, "fetchedAt": "x", "r": [1, 2]}
        self.assertNotEqual(R.payload(a), R.payload(b))

    def test_asof_change_counts(self):
        a = {"count": 10, "asOf": "2026-12-01T00:00:00Z", "r": [1]}
        b = {"count": 10, "asOf": "2026-12-08T00:00:00Z", "r": [1]}
        self.assertNotEqual(R.payload(a), R.payload(b))


class DropTests(unittest.TestCase):
    def test_twenty_percent(self):
        self.assertFalse(R.dropped(100, 80))
        self.assertTrue(R.dropped(100, 79))
        self.assertFalse(R.dropped(100, 100))
        self.assertFalse(R.dropped(0, 0))
        self.assertFalse(R.dropped(None, 10))
        self.assertTrue(R.dropped(83, 66))  # cell-site floor
        self.assertFalse(R.dropped(83, 67))


if __name__ == "__main__":
    unittest.main()
