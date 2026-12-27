"""Offline checks for GLOBAL MAJOR DAMS. No network.

Run: python3 -m unittest scripts/dams/test_dams.py
"""
import json
import os
import re
import shutil
import subprocess
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import build_dams  # noqa: E402

PACK = os.path.join(ROOT, "globalstatus", "infra", "dams.json")
WEIR_NAME = re.compile(r"\bweirs?\b", re.I)


class BuilderTest(unittest.TestCase):
    def setUp(self):
        sample = json.load(open(os.path.join(HERE, "fixtures", "overpass_dams_sample.json")))
        self.rows = build_dams.dedupe(build_dams.rows_from(sample["elements"]))
        self.names = [r[2] for r in self.rows]

    def test_unnamed_dams_are_skipped(self):
        self.assertTrue(all(n.strip() for n in self.names))
        self.assertEqual(len(self.rows), 8)

    def test_weirs_are_skipped(self):
        for weir in ("Old Mill Weir", "Low Crossing", "Riverside Weir", "Not A Dam", "Famous Weir Dam Free"):
            self.assertNotIn(weir, self.names)

    def test_only_large_or_notable_dams_are_kept(self):
        self.assertNotIn("Farm Pond Dam", self.names)
        self.assertIn("High Old Dam", self.names)
        self.assertIn("Tiny <b>Dam</b> & Co", self.names)

    def test_english_name_is_used_and_weir_checked_on_it(self):
        self.assertIn("Three Gorges Dam", self.names)
        self.assertNotIn("Sanxia Valley Second Weir", self.names)

    def test_bad_coordinates_are_skipped(self):
        self.assertNotIn("Bad Latitude Dam", self.names)

    def test_nearby_duplicates_merge_and_keep_the_tags(self):
        hoover = [r for r in self.rows if r[2] == "Hoover Dam"]
        self.assertEqual(len(hoover), 1)
        self.assertEqual(hoover[0][3], 221)
        self.assertEqual(hoover[0][4], "Colorado River")

    def test_same_name_far_apart_is_kept(self):
        self.assertEqual(self.names.count("Same Name Far Away"), 2)

    def test_height_units_and_river_keys(self):
        by = {r[2]: r for r in self.rows}
        self.assertEqual(by["Pactola Dam"][3], 45.7)
        self.assertEqual(by["Serra da Mesa"][3], 154)
        self.assertEqual(by["Serra da Mesa"][4], "Rio Tocantins")
        self.assertIsNone(by["Tiny <b>Dam</b> & Co"][3])


@unittest.skipUnless(os.path.exists(PACK), "pack not built")
class PackTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.body = json.load(open(PACK, encoding="utf-8"))
        cls.rows = cls.body["rows"]

    def test_header(self):
        self.assertEqual(self.body["source"], "OpenStreetMap contributors")
        self.assertEqual(self.body["fields"], build_dams.FIELDS)

    def test_real_global_list(self):
        self.assertGreater(len(self.rows), 1000)
        names = {r[2] for r in self.rows}
        for famous in ("Hoover Dam", "Three Gorges Dam", "Aswan High Dam"):
            self.assertTrue(any(famous.lower() in n.lower() for n in names), famous)

    def test_every_row_is_named_and_placed(self):
        for r in self.rows:
            self.assertEqual(len(r), 5, r)
            self.assertTrue(isinstance(r[2], str) and r[2].strip(), r)
            self.assertTrue(-90 <= r[0] <= 90 and -180 <= r[1] <= 180, r)
            self.assertTrue(r[3] is None or 0 < r[3] <= 400, r)
            self.assertIsInstance(r[4], str)

    def test_no_weirs(self):
        for r in self.rows:
            self.assertFalse(WEIR_NAME.search(r[2]), r)

    def test_no_duplicate_dams(self):
        seen = {}
        for r in self.rows:
            for o in seen.get(r[2].casefold(), []):
                self.assertGreater(build_dams.km(o, r), build_dams.DEDUPE_KM, r)
            seen.setdefault(r[2].casefold(), []).append(r)

    def test_pack_is_a_sane_size(self):
        self.assertLess(os.path.getsize(PACK), 6 * 1024 * 1024)


@unittest.skipUnless(shutil.which("node"), "node not installed")
class CardTest(unittest.TestCase):
    def run_node(self, script):
        out = subprocess.run(["node", "-e", script], cwd=ROOT, capture_output=True, text=True, timeout=60)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_cards(self):
        script = r"""
        global.window = global;
        require('./globalstatus/dams.js');
        const D = global.GsaDams;
        const item = (name, h, river) => ({ dams: true, layer: 'dams', kind: 'DAM', name, lat: 1, lon: 2, place: { name, height: h, river } });
        console.log(JSON.stringify({
          both: D.popupHtml(item('Hoover Dam', 221, 'Colorado River'), { list: true }),
          height: D.popupHtml(item('Pactola Dam', 45.7, ''), { list: true }),
          river: D.popupHtml(item('Serra da Mesa', null, 'Rio Tocantins'), { list: true }),
          none: D.popupHtml(item('Plain Dam', null, ''), { list: true }),
          esc: D.popupHtml(item('X', null, '<b>R</b>'), { list: true }),
          keys: D.KEYS,
        }));
        """
        got = self.run_node(script)
        self.assertEqual(got["keys"], ["dams"])
        self.assertIn("Height: 221 m (725 ft)", got["both"])
        self.assertIn("River: Colorado River", got["both"])
        self.assertIn("Height: 45.7 m (150 ft)", got["height"])
        self.assertNotIn("River:", got["height"])
        self.assertIn("River: Rio Tocantins", got["river"])
        self.assertNotIn("Height:", got["river"])
        self.assertNotIn("Height:", got["none"])
        self.assertNotIn("River:", got["none"])
        self.assertIn("&lt;b&gt;R&lt;/b&gt;", got["esc"])
        for key in got:
            if key != "keys":
                self.assertTrue(got[key].endswith("Source: OpenStreetMap contributors"), key)
                self.assertNotIn("href", got[key])
                self.assertNotIn("http", got[key])


class WiringTest(unittest.TestCase):
    def read(self, *parts):
        return open(os.path.join(ROOT, "globalstatus", *parts), encoding="utf-8").read()

    def test_button_is_in_floods_and_water_and_script_before_cesium(self):
        html = self.read("index.html")
        group = html.split('id="group-floods-water"')[1].split("</details>")[0]
        self.assertIn('data-layer-toggle="dams"', group)
        self.assertIn("GLOBAL MAJOR DAMS", group)
        self.assertLess(html.index('src="/dams.js'), html.index('src="/cesium.js'))
        self.assertIn('data-sim-toggle="dambreak"', html)

    def test_layer_is_wired_in_cesium(self):
        js = self.read("cesium.js")
        for needle in ('dams: false', 'DAMS_KEYS', 'GsaDams.init', 'GsaDams.sourceFor', 'GsaDams.setActive', 'GsaDams.statusParts', 'GsaDams.popupHtml', 'dams: "GLOBAL MAJOR DAMS"'):
            self.assertIn(needle, js)

    def test_dams_is_not_a_space_weather_key(self):
        # Startup makes a data source for every SPACE_KEYS entry from state.live,
        # which has no dams slot, so listing dams there stopped the globe opening.
        js = self.read("cesium.js")
        space = re.search(r"const SPACE_KEYS = \[([^\]]*)\];", js).group(1)
        self.assertNotIn('"dams"', space)
        live = js.split("  live: {")[1].split("\n  },")[0]
        for key in re.findall(r'"([^"]+)"', space):
            self.assertRegex(live, r"\n    " + re.escape(key) + r": \{", key)

    def test_layer_never_touches_the_simulator(self):
        js = self.read("dams.js")
        self.assertNotRegex(js, r"dambreak|DamBreak|sim-toggle")
        self.assertNotRegex(js, r'fetch\(`?https?://')


if __name__ == "__main__":
    unittest.main()
