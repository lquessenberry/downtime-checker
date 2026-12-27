#!/usr/bin/env python3
"""Static checks for the Gleason 1892 / 1943 Air Map overlays on globalstatus/ and noglobe/.

1. Round overlays: the hi-res band tiles of each overlay stop at south -89.9, so Cesium does not
   add the single south-pole vertex that collapsed the disc into a diamond; while a map is on
   at full opacity the basemap is hidden (no bleed-through when zoomed).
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
        # Hi-res banded tiles (mn3): 6 bands of 30 degrees; the last band stops at -89.9.
        # (mn5) neighbouring tiles overlap by 0.15 degrees so no hairline seam shows.
        for site in SITES:
            for name, prefix in (("flat-earth-tests-b3.js", "gleason-1892-hd"), ("flat-earth-airmap.js", "air-map-1943-hd")):
                text = src(site, name)
                self.assertIn("bot = b < 5 ? 60 - 30 * b - OV : -89.9;", text, (site, name))
                self.assertIn("var OV = 0.15", text, (site, name))
                m = re.search(r'mapTiles\("' + re.escape(prefix) + r'", \[([\d, ]+)\]', text)
                self.assertIsNotNone(m, (site, name))
                nt = [int(x) for x in m.group(1).split(",")]
                self.assertEqual(len(nt), 6, (site, name))
                for b, n in enumerate(nt):
                    for t in range(n):
                        f = os.path.join(ROOT, site, "images", "%s-b%d-%d.webp" % (prefix, b, t))
                        self.assertTrue(os.path.exists(f), f)
                self.assertIn("l._gsOpaqueMap = true", text, (site, name))

    def test_opaque_map_hides_basemap_and_mipmaps(self):
        for site in SITES:
            mode = src(site, "flat-earth-mode.js")
            self.assertIn("FT().setHidden(v, on)", mode, site)
            self.assertIn("generateMipmap", mode, site)
            self.assertIn("syncOpaqueMap(false); }", mode, site)
            tiles = src(site, "flat-earth-tiles.js")
            self.assertIn("setHidden: setHidden,", tiles, site)
            self.assertIn("if (shown) pumpImages(session);", tiles, site)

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


class AirMapTitles(unittest.TestCase):
    """mn5: the printed text panels are cut out of the Air Map overlay and shown as straight
    title labels; tapping one opens an unwarped crop of the scan (no outbound links)."""
    def test_titles(self):
        for site in ("globalstatus", "noglobe"):
            text = src(site, "flat-earth-airmap.js")
            for t in ("Global War Strategy Map", "Explanation of Projection", "Airline Distances", "Air Map of the World"):
                self.assertIn(t, text, site)
            for b in ("tl", "tr", "bl", "br"):
                self.assertTrue(os.path.exists(os.path.join(ROOT, site, "images", "air-map-1943-box-%s.webp" % b)), (site, b))
            self.assertIn("openBox(", text, site)
            self.assertNotIn("href=", text.split("function openBox")[1].split("function ")[0], site)


if __name__ == "__main__":
    unittest.main()
