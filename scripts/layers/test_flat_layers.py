"""Static checks for the flat LAYERS picker, open-category switch colours, boot splash
switches and the icon-only desktop header. Offline: reads files in globalstatus/ only."""
import re
import unittest
from pathlib import Path

SITE = Path(__file__).resolve().parents[2] / "globalstatus"


def read(name):
    return (SITE / name).read_text(encoding="utf-8")


class FlatLayersTest(unittest.TestCase):
    def test_no_nested_subcategory_markup(self):
        extra = read("extra-layers.js")
        welcome = read("welcome.js")
        self.assertNotIn('class: "gsx-sub"', extra)
        self.assertNotIn("welcome-xsub", welcome.split("function xlChoices")[1].split("function applyFilter")[0])
        self.assertNotIn("<summary><span>' + escText(subs", welcome)

    def test_former_subcategory_stays_searchable(self):
        self.assertIn('data-xl-sub="${esc(L.sub', read("extra-layers.js"))
        self.assertIn('data-welcome-sub="', read("welcome.js"))

    def test_open_category_only_switch_is_coloured(self):
        css = read("cesium.css")
        self.assertIn(".welcome-drop .switch { background: #d92d20; }", css)
        self.assertIn(".layer-group[open] .switch { background: #d92d20; }", css)
        self.assertNotIn("rgba(217, 45, 32, 0.12)", css)
        self.assertNotIn("border-left: 3px solid #d92d20", css)

    def test_open_category_icon_tile_is_green(self):
        css = read("cesium.css")
        self.assertRegex(css, r'\.welcome-row\.is-category\[aria-expanded="true"\] \.welcome-icon,')
        block = css.split('.welcome-row.is-category[aria-expanded="true"] .welcome-icon,')[1].split("}")[0]
        self.assertIn("background: #12b76a;", block)
        self.assertIn("color: #fff;", block)
        closed = css.split(".welcome-row.is-category.is-active .welcome-icon,")[1].split("}")[0]
        self.assertNotIn("#12b76a", closed)

    def test_stats_bar_hidden_unless_grid_tester_active(self):
        css = read("cesium.css")
        js = read("cesium.js")
        self.assertIn(".meters { display: none; gap: 18px; }", css)
        self.assertIn("body.grid-tester-active .meters { display: flex; }", css)
        self.assertIn('document.body.classList.toggle("grid-tester-active", panelOpen || passOnMap);', js)
        self.assertRegex(read("index.html"), r"/cesium\.js\?v=20261222sp1")

    def test_boot_splash_switch_is_neutral_then_green(self):
        # The opening splash was removed from index.html on purpose (Will, 10b94eced,
        # Dec 26 2026; Lee and Will agreed), so index.html must not bring it back.
        html = read("index.html")
        for marker in ("boot-splash", "boot-layers", "SPLASH_MODE"):
            self.assertNotIn(marker, html)
        # The splash switch colours that remain in the stylesheets are unchanged:
        # off is neutral slate (Will, Dec 14 2026), on is green.
        self.assertIn('#boot-layers .bl-switch { background: #243038;', read("flat-earth.css"))
        self.assertNotIn('#boot-layers .bl-switch { background: #d92d20;', read("flat-earth.css"))
        self.assertRegex(read("cesium.css"), r"#boot-layers \.bl-row\.on \.bl-switch \{ background: #12b76a; \}")

    def test_pins_unclamped_off_the_3d_globe(self):
        js = read("cesium.js")
        self.assertIn("viewer.scene.preRender.addEventListener(keepPinsOnMap);", js)
        self.assertIn("o.heightReference = Cesium.HeightReference.NONE;", js)
        self.assertIn("PIN_CLAMP.forEach((hr, o) =>", js)

    def test_desktop_header_uses_icon_buttons(self):
        html = read("index.html")
        css = read("cesium.css")
        self.assertIn('title="Quick views"', html)
        self.assertIn('title="Copy link"', html)
        desktop = css.split("@media (min-width: 801px)")[-1]
        self.assertIn(".views-open { display: none; }", desktop)
        self.assertNotIn("#open-views-mobile, #reset-mobile, #copy-link-mobile { display: none; }", css)
        self.assertLess(html.index('id="clock"'), html.index('id="open-categories"'))

    def test_versions_bumped(self):
        # Later pushes bump the cache name again; any newer splash cache is fine.
        self.assertRegex(read("sw.js"), r'CACHE = "gs-splash-2026\d{4}[a-z]{2}\d"')
        html = read("index.html")
        self.assertRegex(html, re.escape("/cesium.css") + r"\?v=20261212cv1")
        self.assertRegex(html, re.escape("/extra-layers.css") + r"\?v=20261211fl1")
        # extra-layers.js was bumped again for GLOBAL AIRLINE ROUTES (20261214fp2).
        self.assertRegex(html, re.escape("/extra-layers.js") + r"\?v=20261214fp2")
        # welcome.js was bumped again later (Earthquake Simulator entry); any newer version is fine.
        self.assertRegex(html, re.escape("/welcome.js") + r"\?v=2026\d{4}[a-z0-9]+")


if __name__ == "__main__":
    unittest.main()
