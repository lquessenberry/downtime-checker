// Node test for gs-cms-loader.js UI text, flags and basemaps (no network):
// runs the loader in a fake window against an in-memory CMS export.
// Usage: node scripts/cms-runtime/test_cms_ui.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = readFileSync(path.join(here, "../../globalstatus/gs-cms-loader.js"), "utf8");
const BASE = "https://cms.test/api/v1/";
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log("ok   " + name); };

const registry = { layers: [{ key: "quakes", group: "g", kind: "geojson" }], newGroups: [] };
const files = (extra = {}) => ({
  "app-config.json": { api: "v1", revision: extra.rev || "r1", files: {
    registry: { path: "registry.a.json" }, layers: { path: "layers.a.json" },
    runtime: { path: "runtime.a.json" }, "i18n.en": { path: "i18n.en.a.json" }, groups: { path: "groups.a.json" } } },
  "groups.a.json": { items: [{ key: "transportation", label: "MOVING <i>THINGS</i>" }, { key: "emergency", label: "z".repeat(81) }] },
  "registry.a.json": registry,
  "layers.a.json": { items: [{ key: "quakes", group: "g", refresh: 60 },
    { key: "aircraft", legacy_key: "aircraft", group: "transportation", name: "AIR <b>TRAFFIC</b>" },
    { key: "hospitals", legacy_key: "hospitals", group: "emergency", name: "A &amp; B" },
    { key: "ships", legacy_key: "ships", group: "other-group", name: "WRONG GROUP" }] },
  "runtime.a.json": extra.runtime || {
    flags: { ads: { enabled: false, scope: "app" }, "probe-mode": { enabled: true, scope: "poller" },
      "live-world-news": { enabled: true, scope: "stage_only" }, bad: { enabled: "yes", scope: "app" } },
    basemaps: [
      { key: "streets", kind: "xyz", url: "https://tiles.example/{z}/{y}/{x}", credit: "Esri (CMS)", max_level: 18 },
      { key: "osm", kind: "xyz", url: "javascript:alert(1)", credit: "OSM (CMS)", max_level: 19 },
    ],
    hidden: { streams: ["dane-com", "Bad Id", 7], amfm: ["s-o-paulo-brazil", "tirana-albania"] },
    labels: { streams: { tippco: "Tippecanoe <b>P25</b>", "Bad Id": "x", wcso: "", long: "y".repeat(121), num: 5 }, grid: { "google.com": "G" } } },
  "i18n.en.a.json": extra.i18n || { strings: { ui: { "site.title": "Global Status (CMS)",
    "welcome.tile.space.title": "SPACE <b>NOW</b>", "x.long": "y".repeat(401), "x.num": 5 } } },
});

function makeWindow({ store = new Map(), data = files(), drop = [] } = {}) {
  const calls = [];
  const doc = { title: "Global Status App", readyState: "loading", querySelector: () => ({ getAttribute: () => BASE }) };
  const win = {
    console: { debug() {} }, location: { search: "" },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: doc, addEventListener() {}, setTimeout, clearTimeout, AbortController,
    fetch: async (url) => {
      calls.push(url);
      const rel = url.slice(BASE.length);
      if (drop.includes(rel) || !(rel in data)) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(data[rel])) };
    },
  };
  win.window = win;
  vm.runInNewContext(src, win);
  return { win, store, calls, doc };
}

const store = new Map();
await t("first visit: bundled text, flags and basemaps; export cached", async () => {
  const { win, doc } = makeWindow({ store });
  assert.equal(win.GsCms.str("site.title", "B"), "B");
  assert.equal(win.GsCms.flag("ads", true), true);
  assert.equal(win.GsCms.basemap("streets"), null);
  assert.equal(doc.title, "Global Status App");
  await win.GsCms.refresh();
  assert.ok(store.get("gs-cms-v1"));
});

await t("next visit: CMS text, app flags and https basemaps adopted; title set", async () => {
  const { win, doc } = makeWindow({ store });
  assert.equal(doc.title, "Global Status (CMS)");
  assert.equal(win.GsCms.str("welcome.tile.space.title", "SPACE"), "SPACE <b>NOW</b>", "raw text; welcome.js escapes it");
  assert.equal(win.GsCms.str("missing", "fb"), "fb");
  assert.equal(win.GsCms.str("x.long", "fb"), "fb", "over-long strings dropped");
  assert.equal(win.GsCms.str("x.num", "fb"), "fb", "non-strings dropped");
  assert.equal(win.GsCms.flag("ads", true), false);
  assert.equal(win.GsCms.flag("live-world-news", false), true);
  assert.equal(win.GsCms.flag("probe-mode", false), false, "poller-scope flags are not app flags");
  assert.equal(win.GsCms.flag("bad", false), false, "non-boolean flag ignored");
  assert.equal(win.GsCms.basemap("streets").url, "https://tiles.example/{z}/{y}/{x}");
  assert.equal(win.GsCms.basemap("streets").max_level, 18);
  assert.equal(win.GsCms.basemap("osm").url, "", "non-https tile template rejected");
  assert.equal(win.GsCms.basemap("osm").credit, "OSM (CMS)");
});

await t("runtime/i18n missing: catalogs still cached, text and flags stay bundled", async () => {
  const s2 = new Map();
  const { win } = makeWindow({ store: s2, drop: ["runtime.a.json", "i18n.en.a.json"] });
  const s = await win.GsCms.refresh();
  assert.ok(s && s.registry);
  const next = makeWindow({ store: s2 }).win;
  assert.equal(next.GsCms.source, "cms-cache");
  assert.equal(next.GsCms.str("site.title", "B"), "B");
  assert.equal(next.GsCms.flag("ads", true), true);
});

await t("malformed runtime/i18n shapes never throw", async () => {
  const s3 = new Map();
  const { win } = makeWindow({ store: s3, data: files({ runtime: { flags: null, basemaps: "x" }, i18n: { strings: { ui: [1, 2] } } }) });
  assert.ok(await win.GsCms.refresh());
  const next = makeWindow({ store: s3 }).win;
  assert.equal(next.GsCms.basemap("streets"), null);
  assert.equal(next.GsCms.str("0", "fb"), "fb");
});

await t("hidden streams and AM/FM places match the CMS slug; bad entries ignored", async () => {
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.hidden("streams", "dane_com"), true, "OpenMHz id slugged like the seed");
  assert.equal(win.GsCms.hidden("streams", "tippco"), false);
  assert.equal(win.GsCms.hidden("streams", "Bad Id"), false, "non-slug entries from the CMS are dropped");
  assert.equal(win.GsCms.hidden("amfm", "Tirana-Albania"), true);
  assert.equal(win.GsCms.hidden("amfm", "São Paulo-Brazil"), true, "non-ASCII folds like Python's slug");
  assert.equal(win.GsCms.hidden("amfm", null), false);
  assert.equal(win.GsCms.hidden("nope", "x"), false);
});

await t("no runtime.hidden (older CMS): nothing hidden", async () => {
  const s4 = new Map();
  const data = files();
  delete data["runtime.a.json"].hidden;
  await makeWindow({ store: s4, data }).win.GsCms.refresh();
  assert.equal(makeWindow({ store: s4 }).win.GsCms.hidden("streams", "dane_com"), false);
});

await t("stream renames from Drupal; bad entries ignored; fallback is the live name", async () => {
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.label("streams", "tippco", "Live"), "Tippecanoe <b>P25</b>", "plain text, escaped by the caller");
  assert.equal(win.GsCms.label("streams", "Bad Id", "Live"), "Live");
  assert.equal(win.GsCms.label("streams", "wcso", "Live"), "Live", "empty rename ignored");
  assert.equal(win.GsCms.label("streams", "long", "Live"), "Live", "over 120 chars ignored");
  assert.equal(win.GsCms.label("streams", "num", "Live"), "Live");
  assert.equal(win.GsCms.label("grid", "google.com", "Live"), "Live", "grid renames are applied server-side only");
});

await t("no runtime.labels (older CMS): live names kept", async () => {
  const s5 = new Map();
  const data = files();
  delete data["runtime.a.json"].labels;
  await makeWindow({ store: s5, data }).win.GsCms.refresh();
  assert.equal(makeWindow({ store: s5 }).win.GsCms.label("streams", "tippco", "Live"), "Live");
});

function fakeSidebar(rows) {
  const groups = rows.map(([gk, head, btns]) => {
    const span = { textContent: head };
    const buttons = btns.map(([key, label]) => {
      const tn = { nodeType: 3, nodeValue: " " + label, previousSibling: { nodeType: 1, previousSibling: null } };
      const nameEl = { lastChild: tn, get text() { return tn.nodeValue; } };
      return { nameEl, getAttribute: () => key, querySelector: (q) => (q === ".layer-name" ? nameEl : null) };
    });
    return { span, buttons, getAttribute: () => gk, querySelector: (q) => (q === "summary > span" ? span : null),
      querySelectorAll: (q) => (q === "button[data-layer-toggle]" ? buttons : []) };
  });
  const rail = (rows.rail || []).map((key) => ({ getAttribute: () => key, closest: () => null }));
  return { groups, rail, querySelectorAll: (q) => (q === "details[data-layer-group]" ? groups
    : q === "button[data-layer-toggle]" ? groups.flatMap((g) => g.buttons.map((b) => Object.assign(b, { closest: () => g }))).concat(rail) : []) };
}

await t("sidebar names from Drupal as plain text; entities, wrong group and long labels skipped", async () => {
  const s6 = new Map();
  await makeWindow({ store: s6 }).win.GsCms.refresh();
  const { win } = makeWindow({ store: s6 });
  const d = fakeSidebar([["transportation", "TRANSPORTATION", [["aircraft", "LIVE AIR TRAFFIC"], ["ships", "GLOBAL MARITIME TRAFFIC"]]],
    ["emergency", "EMERGENCY", [["hospitals", "USA HOSPITALS"]]]]);
  assert.equal(win.GsCms.applyNames(d), 2);
  assert.equal(d.groups[0].span.textContent, "MOVING <i>THINGS</i>", "textContent: shown as text, never parsed");
  assert.equal(d.groups[0].buttons[0].nameEl.text, " AIR <b>TRAFFIC</b>");
  assert.equal(d.groups[0].buttons[1].nameEl.text, " GLOBAL MARITIME TRAFFIC", "layer from another group is not applied");
  assert.equal(d.groups[1].span.textContent, "EMERGENCY", "label over 80 chars skipped");
  assert.equal(d.groups[1].buttons[0].nameEl.text, " USA HOSPITALS", "names with HTML entities (older export) skipped");
  assert.equal(win.GsCms.groupLabel("transportation", "x"), "MOVING <i>THINGS</i>");
  assert.equal(win.GsCms.groupLabel("nope", "x"), "x");
});

await t("no groups file (older CMS): headings kept, layer names still applied", async () => {
  const s7 = new Map();
  await makeWindow({ store: s7, drop: ["groups.a.json"] }).win.GsCms.refresh();
  const { win } = makeWindow({ store: s7 });
  const d = fakeSidebar([["transportation", "TRANSPORTATION", [["aircraft", "LIVE AIR TRAFFIC"]]]]);
  assert.equal(win.GsCms.applyNames(d), 1);
  assert.equal(d.groups[0].span.textContent, "TRANSPORTATION");
});

await t("layers switched off in Drupal: sidebar toggles removed, empty group hidden, layerOff guards setLayer", async () => {
  const s8 = new Map();
  const data = files({ runtime: { flags: {}, basemaps: [],
    hidden: { streams: [], amfm: [], layers: ["transportation:ships", "emergency:hospitals", "bad id", "x:<b>", 7] } } });
  await makeWindow({ store: s8, data }).win.GsCms.refresh();
  const { win, doc } = makeWindow({ store: s8 });
  const d = fakeSidebar([["transportation", "TRANSPORTATION", [["aircraft", "AIR"], ["ships", "SHIPS"]]],
    ["emergency", "EMERGENCY", [["hospitals", "HOSPITALS"]]], ["other", "OTHER", [["ships", "SHIPS TOO"]]]]);
  d.rail = ["hospitals", "ships", "aircraft"].map((key) => ({ getAttribute: () => key, closest: () => null }));
  const removed = [];
  d.groups.forEach((g) => g.buttons.forEach((b) => { b.parentNode = { removeChild: (x) => removed.push(x.getAttribute()) }; }));
  d.rail.forEach((b) => { b.parentNode = { removeChild: (x) => removed.push("rail:" + x.getAttribute()) }; });
  const qa = d.querySelectorAll;
  d.querySelectorAll = (q) => (q === "button[data-layer-toggle]" ? qa(q).filter((b) => b.closest() !== null).concat(d.rail) : qa(q));
  assert.equal(win.GsCms.applyHidden(d), 2);
  assert.deepEqual(removed, ["ships", "hospitals", "rail:hospitals"], "group:key matches removed; rail shortcut goes only when off in every group (ships stays: on in 'other')");
  assert.ok(!d.groups[0].hidden, "group with a toggle left stays visible");
  assert.equal(d.groups[1].hidden, true, "group left empty is hidden");
  assert.ok(!d.groups[2].hidden);
  doc.querySelector = () => null;
  assert.equal(win.GsCms.layerOff("hospitals"), true, "no toggle left: never turned on");
  assert.equal(win.GsCms.layerOff("aircraft"), false, "not switched off");
  doc.querySelector = () => ({});
  assert.equal(win.GsCms.layerOff("ships"), false, "a toggle is still on the page elsewhere");
});

await t("older export without hidden.layers: nothing removed", async () => {
  const s9 = new Map();
  await makeWindow({ store: s9 }).win.GsCms.refresh();
  const { win } = makeWindow({ store: s9 });
  const d = fakeSidebar([["transportation", "TRANSPORTATION", [["ships", "SHIPS"]]]]);
  assert.equal(win.GsCms.applyHidden(d), 0);
  assert.equal(win.GsCms.layerOff("ships"), false);
});

await t("order: weights cached from layers and groups; nothing to sort leaves the page alone", async () => {
  const s10 = new Map();
  const data = files();
  data["layers.a.json"].items[1].weight = 3;
  data["groups.a.json"].items[0].weight = 2;
  data["groups.a.json"].items.push({ key: "bad", label: "B", weight: "1" });
  await makeWindow({ store: s10, data }).win.GsCms.refresh();
  const s = JSON.parse(s10.get("gs-cms-v1"));
  assert.equal(s.legacy["transportation:aircraft"].weight, 3);
  assert.equal(s.legacy["emergency:hospitals"].weight, null);
  assert.deepEqual(s.groupWeights, { transportation: 2 });
  const { win } = makeWindow({ store: s10 });
  assert.equal(win.GsCms.applyOrder({ querySelectorAll: () => [] }), 0);
});

await t("AM/FM renames and station lists from Drupal; bad rows dropped; older export falls back", async () => {
  const s11 = new Map();
  const data = files({ runtime: { flags: {}, basemaps: [], hidden: { streams: [], amfm: [] },
    labels: { streams: {}, amfm: { "tirana-albania": "Tirana <b>Centre</b>", "Bad Id": "x" } },
    stations: { amfm: { "tirana-albania": [{ name: "Radio <i>One</i>", band: "fm" }, { name: "", band: "fm" }, { name: "AM 1", band: "am" }, { name: "Weird", band: "xx" }, 5],
      "s-o-paulo-brazil": [], "Bad Id": [{ name: "n" }], "x-y": "nope" } } } });
  await makeWindow({ store: s11, data }).win.GsCms.refresh();
  const { win } = makeWindow({ store: s11 });
  assert.equal(win.GsCms.label("amfm", "Tirana-Albania", "Tirana"), "Tirana <b>Centre</b>", "slugged id, raw text (the app escapes)");
  assert.equal(win.GsCms.label("amfm", "Paris-France", "Paris"), "Paris");
  assert.deepEqual(JSON.parse(JSON.stringify(win.GsCms.stations("amfm", "Tirana-Albania", []))),
    [{ name: "Radio <i>One</i>", band: "fm" }, { name: "AM 1", band: "am" }, { name: "Weird", band: "" }]);
  assert.deepEqual(JSON.parse(JSON.stringify(win.GsCms.stations("amfm", "São Paulo-Brazil", ["fallback"]))), [], "an emptied list is honoured");
  assert.deepEqual(win.GsCms.stations("amfm", "x-y", ["fb"]), ["fb"], "malformed list falls back");
  const s12 = new Map();
  await makeWindow({ store: s12 }).win.GsCms.refresh();
  assert.deepEqual(makeWindow({ store: s12 }).win.GsCms.stations("amfm", "Tirana-Albania", ["fb"]), ["fb"]);
});

console.log(`\n${pass} passed, 0 failed`);
