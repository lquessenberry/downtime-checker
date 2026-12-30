"""Checks for the flat LAYERS picker, open-category switch colours, welcome-picker startup
and the icon-only desktop header. Offline: reads files in globalstatus/ and runs them in Node."""
import json
import re
import subprocess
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
        self.assertRegex(read("index.html"), r"/cesium\.js\?v=20261226wlk2")

    def test_app_opens_without_boot_splash(self):
        # #809 (Dec 26 2026) removed the opening splash: /app/ opens straight into the globe
        # and shows the welcome picker unless it was dismissed or welcome=0 is set.
        html = read("index.html")
        self.assertNotIn('id="boot-splash"', html)
        self.assertNotIn('id="boot-layers"', html)
        self.assertNotIn("SPLASH_MODE", html)
        self.assertIn('<div id="cesium"></div>', html)
        self.assertIn('var skipWelcome = location.search.indexOf("welcome=0") !== -1;', html)
        self.assertIn('if (!welcomeOff && !skipWelcome) document.documentElement.classList.add("welcome-pending");', html)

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
        self.assertRegex(read("sw.js"), r'CACHE = "gs-splash-2026\d{4}[a-z]{2}\d+"')
        html = read("index.html")
        self.assertRegex(html, re.escape("/cesium.css") + r"\?v=20261214zz1")
        self.assertRegex(html, re.escape("/extra-layers.css") + r"\?v=2026\d{4}[a-z0-9]+")
        # extra-layers.js was bumped again for GLOBAL AIRLINE ROUTES; staging re-versions cache-busts to 20261214zzN.
        self.assertRegex(html, re.escape("/extra-layers.js") + r"\?v=2026\d{4}[a-z0-9]+")
        # welcome.js was bumped again later (Earthquake Simulator entry); any newer version is fine.
        self.assertRegex(html, re.escape("/welcome.js") + r"\?v=2026\d{4}[a-z0-9]+")


WELCOME_HARNESS = r"""
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const site = process.argv[2];
const scenario = process.argv[3];
const read = (name) => fs.readFileSync(path.join(site, name), "utf8");
const html = read("index.html");
const initial = scenario === "dismissed" ? { gsa_welcome_dismissed: "1" } : {};

function element() {
  const classes = new Set();
  const children = new Map();
  const listeners = new Map();
  const attrs = new Map();
  return {
    hidden: false, innerHTML: "", textContent: "", dataset: {}, style: {},
    offsetWidth: 0, scrollTop: 0,
    classList: {
      add(...names) { names.forEach((n) => classes.add(n)); },
      remove(...names) { names.forEach((n) => classes.delete(n)); },
      contains(n) { return classes.has(n); },
      toggle(n, force) {
        const on = force === undefined ? !classes.has(n) : Boolean(force);
        if (on) classes.add(n); else classes.delete(n);
        return on;
      },
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type) { (listeners.get(type) || []).forEach((fn) => fn({ type, target: this })); },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    hasAttribute(k) { return attrs.has(k); },
    querySelector(selector) {
      if (this.isPicker) {
        if (!children.has(selector)) children.set(selector, element());
        return children.get(selector);
      }
      return null;
    },
    querySelectorAll() { return []; },
    focus() {},
  };
}

function load(storageData, search, reduced) {
  const storage = new Map(Object.entries(storageData));
  const picker = element();
  picker.isPicker = true;
  const tag = html.match(/<div\b[^>]*\bid="welcome"[^>]*>/);
  assert.ok(tag, "welcome picker exists in index.html");
  picker.hidden = /\shidden(?:\s|>|=)/.test(tag[0]);
  let opened = 0;
  let hidden = picker.hidden;
  Object.defineProperty(picker, "hidden", {
    get() { return hidden; },
    set(value) { if (hidden && !value) opened += 1; hidden = Boolean(value); },
  });

  const document = {
    documentElement: element(), body: element(), activeElement: null,
    getElementById(id) { return id === "welcome" ? picker : null; },
    addEventListener() {},
    querySelectorAll() { return []; },
    contains() { return false; },
  };
  const flights = [];
  const cameraCalls = [];
  const timers = new Map();
  let timerId = 0;
  const viewer = {
    scene: { canvas: element(), requestRender() {} },
    camera: {
      cancelFlight() { cameraCalls.push("cancelFlight"); },
      setView() { cameraCalls.push("setView"); },
      flyTo(options) { flights.push(options); },
    },
  };
  const basemaps = [];
  const window = {
    console, document, URLSearchParams,
    performance: { now() { return 1000; } },
    location: { search },
    localStorage: {
      getItem(k) { return storage.has(k) ? storage.get(k) : null; },
      setItem(k, v) { storage.set(k, String(v)); },
      removeItem(k) { storage.delete(k); },
    },
    matchMedia() { return { matches: Boolean(reduced) }; },
    setTimeout(fn) { timers.set(++timerId, fn); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    Cesium: {
      Cartesian3: class { static fromDegrees() { return {}; } },
      Transforms: { eastNorthUpToFixedFrame() { return {}; } },
      Matrix4: { multiplyByPoint() { return {}; } },
      Math: { PI_OVER_TWO: Math.PI / 2, toRadians(x) { return x * Math.PI / 180; } },
      EasingFunction: { QUADRATIC_OUT: {} },
    },
  };
  window.addEventListener = function () {};
  window.window = window;
  vm.createContext(window);

  // Run the page's own pre-startup script with the same browser state.
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1]).find((s) => s.includes("var skipWelcome"));
  assert.ok(inline, "index.html welcome startup script exists");
  vm.runInContext(inline, window, { filename: "index.html" });

  // shouldShowOnLoad is private: expose that actual function only inside this test context.
  const source = read("welcome.js");
  const marker = "root.GsaWelcome = {";
  assert.strictEqual(source.split(marker).length, 2, "welcome.js export marker");
  vm.runInContext(
    source.replace(marker, marker + "\n    shouldShowOnLoad: shouldShowOnLoad,"),
    window, { filename: "welcome.js" }
  );
  const app = window.GsaWelcome;

  function snapshot() {
    return {
      hidden: picker.hidden, isOpen: app.isOpen(), opened,
      bodyOpen: document.body.classList.contains("welcome-open"),
      pending: document.documentElement.classList.contains("welcome-pending"),
      flights: flights.length,
    };
  }
  const before = snapshot();
  const shouldShow = app.shouldShowOnLoad();
  app.init({
    viewer: () => viewer,
    phone: () => false,
    setBasemap: (id) => basemaps.push(id),
  });
  const afterInit = snapshot();
  flights.slice().forEach((flight) => flight.complete());
  let ran = 0;
  while (timers.size) {
    assert.ok(++ran < 100, "startup timers finish");
    const [id, fn] = timers.entries().next().value;
    timers.delete(id);
    fn();
  }
  const after = snapshot();
  return {
    app, picker, storage, document,
    result: {
      shouldShow, before, afterInit, after,
      rendered: picker.querySelector("[data-welcome-list]").innerHTML.includes('class="welcome-row'),
      cameraCalls, basemaps,
    },
  };
}

let results;
if (scenario === "first") {
  const normal = load({}, "", false);
  const reduced = load({}, "", true);
  // Choosing "Don't show this again" persists across a fresh launch.
  const check = normal.picker.querySelector("[data-welcome-dismiss]");
  check.checked = true;
  check.dispatch("change");
  normal.app.close();
  const closed = {
    hidden: normal.picker.hidden,
    pending: normal.document.documentElement.classList.contains("welcome-pending"),
    bodyOpen: normal.document.body.classList.contains("welcome-open"),
  };
  const reload = load(Object.fromEntries(normal.storage), "", false);
  results = { normal: normal.result, reduced: reduced.result, closed, reload: reload.result,
              saved: Object.fromEntries(normal.storage) };
} else if (scenario === "dismissed") {
  results = { normal: load(initial, "", false).result, reduced: load(initial, "", true).result };
} else if (scenario === "query") {
  results = { normal: load({}, "?welcome=0", false).result,
              reduced: load({}, "?welcome=0", true).result };
} else {
  throw new Error("Unknown scenario: " + scenario);
}
process.stdout.write(JSON.stringify(results));
"""


class WelcomeStartupTest(unittest.TestCase):
    def run_startup(self, scenario):
        proc = subprocess.run(
            ["node", "-", str(SITE), scenario], input=WELCOME_HARNESS,
            capture_output=True, text=True, timeout=30,
        )
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        return json.loads(proc.stdout)

    def assert_suppressed(self, results):
        for mode, result in results.items():
            with self.subTest(mode=mode):
                self.assertIs(result["shouldShow"], False)
                for stage in ("before", "afterInit", "after"):
                    self.assertEqual(result[stage], {
                        "hidden": True, "isOpen": False, "opened": 0,
                        "bodyOpen": False, "pending": False, "flights": 0,
                    }, stage)
                self.assertEqual(result["cameraCalls"], [])
                self.assertEqual(result["basemaps"], [])

    def test_first_launch_opens_welcome_picker(self):
        results = self.run_startup("first")
        for mode in ("normal", "reduced"):
            with self.subTest(mode=mode):
                result = results[mode]
                self.assertIs(result["shouldShow"], True)
                self.assertTrue(result["before"]["hidden"])
                self.assertTrue(result["before"]["pending"])
                self.assertTrue(result["rendered"])
                self.assertEqual(result["after"]["opened"], 1)
                self.assertFalse(result["after"]["hidden"])
                self.assertTrue(result["after"]["isOpen"])
                self.assertTrue(result["after"]["bodyOpen"])
        # Animated startup opens the picker when the intro flight lands.
        self.assertEqual(results["normal"]["afterInit"]["flights"], 1)
        self.assertTrue(results["normal"]["afterInit"]["hidden"])
        self.assertEqual(results["closed"], {"hidden": True, "pending": False, "bodyOpen": False})
        self.assertEqual(results["saved"], {"gsa_welcome_dismissed": "1"})
        self.assert_suppressed({"reload": results["reload"]})

    def test_dismissed_welcome_picker_stays_suppressed(self):
        self.assert_suppressed(self.run_startup("dismissed"))

    def test_welcome_zero_query_keeps_picker_suppressed(self):
        self.assert_suppressed(self.run_startup("query"))


if __name__ == "__main__":
    unittest.main()
