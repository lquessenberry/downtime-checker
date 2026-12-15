#!/usr/bin/env python3
"""Static checks for the Gleason 1892 / 1943 Air Map overlays on globalstatus/ and noglobe/.

1. Round overlays: the three tiles of each overlay stop at south -89.9, so Cesium does not
   add the single south-pole vertex that collapsed the disc into a diamond.
2. Card X: on these two cards X only hides the card; the overlay and its toggle stay on.
3. Pins on top: while flat, the marker collections are kept above the overlay collection
   (S.layer), and S.layer stays above the basemap tile meshes.
4. Other layers: another Flat Earth test can start while an overlay is kept on.

Run: python3 -m unittest scripts/flat-earth/test_overlay_mn1.py
"""
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITES = ("globalstatus", "noglobe")


def src(site, name):
    with open(os.path.join(ROOT, site, name), encoding="utf-8") as fh:
        return fh.read()


class OverlayRoundTests(unittest.TestCase):
    def test_overlay_tiles_avoid_south_pole_vertex(self):
        for site in SITES:
            for name, img in (("flat-earth-tests-b3.js", "gleason-1892-clean"), ("flat-earth-airmap.js", "air-map-1943")):
                text = src(site, name)
                pat = re.escape(img) + r'-\w+\.webp.*?fromDegrees\(([^)]*)\)'
                rects = re.findall(pat, text)
                self.assertEqual(len(rects), 3, (site, name))
                for r in rects:
                    south = float(r.split(",")[1])
                    self.assertGreater(south, -90.0, (site, name, r))
                    self.assertLessEqual(south, -89.5, (site, name, r))

    def test_overlays_frame_whole_disc(self):
        for site in SITES:
            for name in ("flat-earth-tests-b3.js", "flat-earth-airmap.js"):
                self.assertIn("api.frameDisc();", src(site, name), (site, name))


class CardCloseTests(unittest.TestCase):
    def test_x_only_closes_overlay_card(self):
        for site in SITES:
            text = src(site, "flat-earth-tests.js")
            m = re.search(r'close\.addEventListener\("click", function \(\) \{(.*?)\n    \}\);', text, re.S)
            self.assertIsNotNone(m, site)
            body = m.group(1)
            guard = re.search(r'if \(k === "fe-gleason" \|\| k === "fe-airmap"\) \{ card\.hidden = true; return; \}', body)
            self.assertIsNotNone(guard, site)
            # the guard returns before the layer is turned off or the test stopped
            self.assertLess(guard.end(), body.index("turnedOff"), site)
            self.assertLess(guard.end(), body.index("stopTest()"), site)


class PinOrderTests(unittest.TestCase):
    def test_markers_kept_above_overlay_collection(self):
        for site in SITES:
            text = src(site, "flat-earth-mode.js")
            self.assertIn("function markersAboveDisc()", text, site)
            self.assertIn("syncImagery();\n      markersAboveDisc();", text, site)
            fn = text[text.index("function markersAboveDisc()"):]
            fn = fn[:fn.index("\n  }\n")]
            self.assertIn("P.raiseToTop(S.layer);", fn, site)
            self.assertLess(fn.index("P.raiseToTop(S.layer);"), fn.index("P.raiseToTop(mv[i]);"), site)


class OtherLayersTests(unittest.TestCase):
    def test_overlay_kept_when_another_test_starts(self):
        for site in SITES:
            text = src(site, "flat-earth-tests.js")
            self.assertIn('var OVERLAYS = { "fe-gleason": true, "fe-airmap": true };', text, site)
            self.assertIn("state.bg.push(prev);", text, site)
            self.assertIn("overlayWanted:", text, site)
            # a kept overlay is removed only by its own off handler
            self.assertIn("var bi = state.bg.indexOf(key);", text, site)
        for site in SITES:
            self.assertIn('overlayWanted("fe-gleason")', src(site, "flat-earth-tests-b3.js"), site)
            self.assertEqual(src(site, "flat-earth-airmap.js").count("overlayWanted(KEY)"), 2, site)


if __name__ == "__main__":
    unittest.main()
