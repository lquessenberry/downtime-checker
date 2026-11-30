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
    BASE + cfg.files.runtime.path, BASE + cfg.files["i18n.en"].path]);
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
  assert.deepEqual(rt.hidden, { streams: [], amfm: [], grid: [] });
  assert.deepEqual(rt.labels, { streams: {}, grid: {} });
  const { win } = makeWindow({ store });
  assert.equal(win.GsCms.hidden("streams", "tippco"), false);
  assert.equal(win.GsCms.label("streams", "tippco", "Live name"), "Live name");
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
