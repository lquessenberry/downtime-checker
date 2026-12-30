import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def read(path):
    return (ROOT / path).read_text()

class StartupAerialTest(unittest.TestCase):
    def test_globes_start_on_aerial_photo(self):
        for site in ("globalstatus", "noglobe", "site-base"):
            with self.subTest(site=site):
                js = read(f"{site}/cesium.js")
                self.assertRegex(js, r'let startupMap = "satellite";')
                self.assertIn('basemapBeforeHigh = state.basemap || "satellite";', js)

    def test_globalstatus_selector_matches_startup(self):
        html = read("globalstatus/index.html")
        select = re.search(r'<select id="basemap">(.*?)</select>', html, re.S)
        self.assertIsNotNone(select)
        options = re.findall(r'<option value="([^"]+)"([^>]*)>', select.group(1))
        selected = [value for value, attrs in options if re.search(r'\bselected\b', attrs)]
        self.assertEqual(selected, ["satellite"])
        self.assertIn("streets", [value for value, _ in options])

    def test_imagery_failure_keeps_natural_fallback(self):
        js = read("globalstatus/cesium.js")
        start = js[js.index("async function startGlobe()"):]
        self.assertRegex(start[:500], r'catch \(error\) \{\s*startupMap = "natural";')

    def test_updated_scripts_have_new_cache_version(self):
        for f in ("globalstatus/index.html", "noglobe/index.html", "noglobe/globe/index.html",
                  "noglobe/app/globe/index.html", "noglobe/web-view/globe-source.html", "site-base/index.html"):
            with self.subTest(file=f):
                tags = re.findall(r'<script\b[^>]*\bsrc="[^"]*/cesium\.js\?v=([^"]+)"', read(f))
                for version in tags:
                    self.assertEqual(version, "20261230map2")

if __name__ == "__main__":
    unittest.main()
