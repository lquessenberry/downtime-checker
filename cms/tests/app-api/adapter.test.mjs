// Node test for the proposed app adapter (cms/app-adapter/gs-cms-loader.js):
// runs it in a fake window against the real export directory.
// Usage: node tests/app-api/adapter.test.mjs <export_dir>
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] || readFileSync(path.join(here, "out/export-dir.txt"), "utf8").trim();
const src = readFileSync(path.join(here, "../../app-adapter/gs-cms-loader.js"), "utf8");
const BASE = "https://cms.test/api/v1/";
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log("ok   " + name); };

function makeWindow({ base = BASE, store = new Map(), fail = false, mangle = null, search = "" } = {}) {
  const calls = [];
  const win = {
    console: { debug() {} },
    location: { search },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { readyState: "loading", querySelector: () => (base ? { getAttribute: () => base } : null) },
    addEventListener() {},
    setTimeout, clearTimeout, AbortController,
    fetch: async (url) => {
      calls.push(url);
      if (fail) throw new Error("offline");
      const rel = url.slice(BASE.length);
      let body = readFileSync(path.join(dir, rel), "utf8");
      if (mangle && rel.startsWith("registry.")) body = mangle(body);
      return { ok: true, status: 200, json: async () => JSON.parse(body) };
    },
  };
  win.window = win;
  vm.runInNewContext(src, win);
  return { win, store, calls };
}

const cfg = JSON.parse(readFileSync(path.join(dir, "app-config.json"), "utf8"));
const registry = JSON.parse(readFileSync(path.join(dir, cfg.files.registry.path), "utf8"));

await t("no base configured: does nothing, bundled catalogs", async () => {
  const { win, calls } = makeWindow({ base: "" });
  assert.equal(win.GsCms.source, "bundled");
  assert.equal(win.GSX_CMS_REGISTRY, undefined);
  assert.equal(await win.GsCms.refresh(), null);
  assert.equal(calls.length, 0);
  assert.equal(win.GsCms.packUrl("pack-3.json"), "/layers-data/pack-3.json");
});

const store = new Map();
await t("first visit: bundled now, export cached for next visit", async () => {
  const { win, calls } = makeWindow({ store });
  assert.equal(win.GSX_CMS_REGISTRY, undefined);
  const s = await win.GsCms.refresh();
  assert.equal(s.revision, cfg.revision);
  assert.deepEqual(calls, [BASE + "app-config.json", BASE + cfg.files.registry.path, BASE + cfg.files.layers.path,
    BASE + cfg.files.runtime.path, BASE + cfg.files["i18n.en"].path, BASE + cfg.files.groups.path]);
  assert.ok(store.get("gs-cms-v1").length < 1_500_000, "cache stays well under the localStorage quota");
});

await t("next visit: CMS registry adopted synchronously, before extra-layers.js runs", async () => {
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.source, "cms-cache");
  assert.deepEqual(JSON.parse(JSON.stringify(win.GSX_CMS_REGISTRY)), registry);
  assert.equal(win.GsCms.packUrl("pack-3.json"), BASE + cfg.files["pins/pack-3"].path);
  assert.equal(win.GsCms.layer("quakes").refresh, 60);
  assert.equal(win.GsCms.layer("adsb"), null, "module keys are not CMS keys");
  assert.equal(win.GsCms.legacy("community", "adsb").key, "community-adsb");
  assert.equal(win.GsCms.legacy("sdr", "adsb").key, "sdr-adsb");
  assert.equal(win.GsCms.legacy("community", "adsb").refresh, 20);
});

await t("next visit: UI text, app flags and basemaps from the export", async () => {
  const i18n = JSON.parse(readFileSync(path.join(dir, cfg.files["i18n.en"].path), "utf8"));
  const rt = JSON.parse(readFileSync(path.join(dir, cfg.files.runtime.path), "utf8"));
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.str("welcome.tile.space.title", "x"), i18n.strings.ui["welcome.tile.space.title"]);
  assert.equal(win.GsCms.str("welcome.sim.effects.title", "x"), i18n.strings.ui["welcome.sim.effects.title"] ?? "x");
  assert.equal(win.GsCms.str("no.such.key", "fb"), "fb");
  const streets = rt.basemaps.find((b) => b.key === "streets");
  assert.equal(win.GsCms.basemap("streets").url, streets.url);
  for (const [k, f] of Object.entries(rt.flags)) {
    assert.equal(win.GsCms.flag(k, "fb"), f.scope === "poller" || f.scope === "cms" ? "fb" : f.enabled, k);
  }
});

await t("runtime.hidden from the export: nothing hidden in a fresh seed", async () => {
  const rt = JSON.parse(readFileSync(path.join(dir, cfg.files.runtime.path), "utf8"));
  assert.deepEqual(rt.hidden, { streams: [], amfm: [], grid: [], layers: [], cams: [] });
  assert.deepEqual(rt.labels, { streams: {}, grid: {}, amfm: {} });
  assert.deepEqual(rt.stations, { amfm: {} });
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.hidden("streams", "tippco"), false);
  assert.equal(win.GsCms.label("streams", "tippco", "Live name"), "Live name");
});

// Minimal DOM for the hand-written sidebar: <details data-layer-group><summary><span>,
// <button data-layer-toggle><span class="layer-name"><span class="swatch"></span> TEXT</span>.
function fakeSidebar(rows) {
  const text = (v) => ({ nodeType: 3, nodeValue: v, previousSibling: null });
  const groups = rows.map(([gk, head, btns]) => {
    const span = { textContent: head };
    const buttons = btns.map(([key, label]) => {
      const sw = { nodeType: 1, previousSibling: null };
      const tn = text(" " + label);
      tn.previousSibling = sw;
      const nameEl = { lastChild: tn, get text() { return tn.nodeValue; } };
      return { key, nameEl, getAttribute: () => key, querySelector: (q) => (q === ".layer-name" ? nameEl : null) };
    });
    return { gk, span, buttons, getAttribute: () => gk, querySelector: (q) => (q === "summary > span" ? span : null),
      querySelectorAll: (q) => (q === "button[data-layer-toggle]" ? buttons : []) };
  });
  return { groups, querySelectorAll: (q) => (q === "details[data-layer-group]" ? groups : []) };
}

await t("next visit: hand-written sidebar names from Drupal, plain text, no change when equal", async () => {
  const groupsFile = JSON.parse(readFileSync(path.join(dir, cfg.files.groups.path), "utf8"));
  const layersFile = JSON.parse(readFileSync(path.join(dir, cfg.files.layers.path), "utf8"));
  const tr = groupsFile.items.find((g) => g.key === "transportation");
  const air = layersFile.items.find((l) => l.group === "transportation" && l.legacy_key === "aircraft");
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.groupLabel("transportation", "x"), tr.label);
  const same = fakeSidebar([["transportation", tr.label, [["aircraft", air.name]]]]);
  assert.equal(win.GsCms.applyNames(same), 0, "seeded names equal the bundled text: nothing changes");
  const d = fakeSidebar([["transportation", "OLD GROUP", [["aircraft", "OLD NAME"], ["no-such-layer", "KEEP"]]], ["nope", "KEEP GROUP", []]]);
  assert.equal(win.GsCms.applyNames(d), 2);
  assert.equal(d.groups[0].span.textContent, tr.label);
  assert.equal(d.groups[0].buttons[0].nameEl.text, " " + air.name);
  assert.equal(d.groups[0].buttons[1].nameEl.text, " KEEP", "unknown layers keep their bundled text");
  assert.equal(d.groups[1].span.textContent, "KEEP GROUP");
  assert.equal(win.GsCms.applyNames({}), 0, "no DOM: no-op");
  const hosp = layersFile.items.find((l) => l.legacy_key === "hospitals");
  assert.ok(hosp && !/&[a-z]+;/.test(hosp.name), "layer names are plain text (no HTML entities)");
});

await t("unchanged revision: only app-config.json is fetched", async () => {
  const { win, calls } = makeWindow({ store });
  await win.GsCms.refresh();
  assert.deepEqual(calls, [BASE + "app-config.json"]);
});

await t("CMS down: bundled catalogs, no throw", async () => {
  const { win } = makeWindow({ fail: true });
  assert.equal(await win.GsCms.refresh(), null);
  assert.equal(win.GsCms.source, "bundled");
});

await t("bad registry from the CMS is never cached or adopted", async () => {
  const s2 = new Map();
  const { win } = makeWindow({ store: s2, mangle: () => JSON.stringify({ layers: [{ key: 1 }], newGroups: [] }) });
  assert.equal(await win.GsCms.refresh(), null);
  assert.equal(s2.size, 0);
});

await t("?cms=0 disables the CMS even with a cache", async () => {
  const { win } = makeWindow({ store, search: "?cms=0" });
  assert.equal(win.GSX_CMS_REGISTRY, undefined);
  assert.equal(win.GsCms.packUrl("pack-1.json"), "/layers-data/pack-1.json");
});

console.log(`\n${pass} passed, 0 failed`);
