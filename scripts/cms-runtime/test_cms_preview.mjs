// Node tests for the CMS live preview (gs-cms-preview.js + gs-cms-loader.js). No network.
// Usage: node scripts/cms-runtime/test_cms_preview.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const previewSrc = readFileSync(path.join(here, "../../globalstatus/gs-cms-preview.js"), "utf8");
const loaderSrc = readFileSync(path.join(here, "../../globalstatus/gs-cms-loader.js"), "utf8");
const CMS = "https://cms.test";
const TOKEN = "gsp1." + "a".repeat(40) + "." + "b".repeat(43);
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log("ok   " + name); };
const tick = () => new Promise((r) => setTimeout(r, 0));
const settle = async () => { for (let i = 0; i < 8; i++) await tick(); };

const snapshot = (name = "Global earthquakes", extra = {}) => ({
  v: 1, preview: true, drafts: true, rev: 100, revision: "p1", files: Object.assign({
    registry: { layers: [{ key: "quakes", group: "natural-disasters", kind: "geojson", name }], newGroups: [] },
    layers: { items: [{ key: "quakes", name, group: "natural-disasters", color: "#ff0000", weight: 1 }] },
    groups: { items: [{ key: "natural-disasters", label: "Natural disasters", weight: 1 }] },
    runtime: { flags: { "demo": { enabled: true, scope: "app" } }, basemaps: [] },
    "i18n.en": { strings: { ui: { "site.title": "Global Status" } } },
    acknowledgement: null,
  }, extra),
});

function makeWindow({ search = "?preview=1", hash = "#gs-preview=" + TOKEN, meta = CMS, responses = [], framed = true } = {}) {
  const session = new Map(), local = new Map(), sent = [], fetches = [], replaced = [], listeners = {};
  const parent = { postMessage: (m, o) => sent.push({ m: JSON.parse(JSON.stringify(m)), o }) };
  const doc = {
    readyState: "complete",
    visibilityState: "visible",
    title: "Global Status",
    body: { appendChild() {} },
    createElement() { return { style: {}, setAttribute() {}, textContent: "" }; },
    querySelector(sel) {
      if (sel === 'meta[name="gs-cms-preview-origin"]') return meta ? { getAttribute: () => meta } : null;
      if (sel === 'meta[name="gs-cms-base"]') return { getAttribute: () => "/cms/v1/" };
      return null;
    },
    querySelectorAll() { return []; },
    addEventListener() {},
    dispatchEvent() { return true; },
  };
  const win = {
    console: { debug() {} },
    document: doc,
    location: { search, hash, pathname: "/", reload() { win.reloaded = (win.reloaded || 0) + 1; } },
    history: { state: null, replaceState: (s, _t, url) => { replaced.push(url); win.location.hash = url.includes("#") ? url.slice(url.indexOf("#")) : ""; } },
    sessionStorage: { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, String(v)) },
    localStorage: { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => local.set(k, String(v)) },
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
    setTimeout: (fn, ms) => (ms >= 1000 ? 0 : setTimeout(fn, ms)), // no polling loop in tests
    clearTimeout,
    AbortController,
    CustomEvent: function () {},
    fetch: (url, opts) => {
      fetches.push({ url, opts });
      const r = responses.length ? responses.shift() : { status: 200, body: { rev: 100 } };
      return Promise.resolve({ ok: r.status < 300, status: r.status, json: () => Promise.resolve(r.body) });
    },
  };
  win.parent = framed ? parent : win;
  win.opener = null;
  win.window = win;
  const ctx = vm.createContext(win);
  vm.runInContext(previewSrc, ctx);
  vm.runInContext(loaderSrc, ctx);
  const dispatch = (data, origin = CMS, source = parent) => (listeners.message || []).forEach((fn) => fn({ data, origin, source }));
  return { win, session, local, sent, fetches, replaced, dispatch, parent };
}

await t("inactive without ?preview=1 (public app unchanged)", async () => {
  const w = makeWindow({ search: "" });
  assert.equal(w.win.GsCmsPreview.active, false);
  assert.equal(w.fetches.length, 0);
  assert.equal(w.session.size, 0);
});

await t("inactive without a CMS origin meta", async () => {
  const w = makeWindow({ meta: "" });
  assert.equal(w.win.GsCmsPreview.active, false);
  const w2 = makeWindow({ meta: "javascript:alert(1)" });
  assert.equal(w2.win.GsCmsPreview.active, false);
});

await t("token is taken from the fragment and removed from the address bar", async () => {
  const w = makeWindow({ responses: [{ status: 200, body: snapshot() }] });
  assert.equal(w.win.GsCmsPreview.active, true);
  assert.equal(w.session.get("gs-cms-preview-token"), TOKEN);
  assert.equal(w.replaced.length, 1);
  assert.ok(!w.replaced[0].includes("gs-preview="), "token left in URL");
  assert.equal(w.replaced[0], "/?preview=1");
});

await t("snapshot: POST text/plain to the CMS origin, no cookies, no cache; sessionStorage only", async () => {
  const w = makeWindow({ responses: [{ status: 200, body: snapshot() }] });
  await settle();
  const f = w.fetches[0];
  assert.equal(f.url, CMS + "/gs/preview/v1/snapshot");
  assert.equal(f.opts.method, "POST");
  assert.equal(f.opts.credentials, "omit");
  assert.equal(f.opts.cache, "no-store");
  assert.equal(f.opts.headers["Content-Type"], "text/plain");
  assert.equal(JSON.parse(f.opts.body).token, TOKEN);
  assert.ok(!f.url.includes(TOKEN), "token in URL");
  assert.ok(w.session.get("gs-cms-preview-base"), "draft store not saved");
  assert.equal(w.local.size, 0, "preview data leaked into the public localStorage cache");
  assert.equal(w.win.GsCms.source, "cms-preview");
  assert.equal(w.win.GsCms.layer("quakes").name, "Global earthquakes");
  const ready = w.sent.find((s) => s.m.type === "gs-preview:ready");
  assert.ok(ready && ready.o === CMS, "ready not sent to the CMS origin only");
});

await t("live patch from the CMS frame parent changes the layer name in place", async () => {
  const w = makeWindow({ responses: [{ status: 200, body: snapshot() }] });
  await settle();
  const entity = { type: "node", bundle: "gs_layer", id: 556, key: "quakes" };
  w.dispatch({ v: 1, type: "gs-preview:reset", entity, values: { title: "Global earthquakes", machine_name: "quakes", color: "#ff0000" } });
  w.dispatch({ v: 1, type: "gs-preview:patch", entity, values: { title: "QUAKES LIVE", machine_name: "quakes", color: "#00ff00" } });
  assert.equal(w.win.GsCms.layer("quakes").name, "QUAKES LIVE");
  assert.equal(w.win.GsCms.layer("quakes").color, "#00ff00");
  assert.equal(w.win.GSX_CMS_REGISTRY.layers[0].name, "QUAKES LIVE");
  const applied = w.sent.filter((s) => s.m.type === "gs-preview:applied").pop();
  assert.deepEqual(applied.m.live, ["name", "color"]);
  assert.equal(applied.o, CMS);
});

await t("group heading, UI text and flags from the form", async () => {
  const w = makeWindow({ responses: [{ status: 200, body: snapshot() }] });
  await settle();
  w.dispatch({ v: 1, type: "gs-preview:reset", entity: { bundle: "gs_layer_group", key: "natural-disasters" }, values: { title: "Hazards" } });
  assert.equal(w.win.GsCms.groupLabel("natural-disasters", "x"), "Hazards");
  w.dispatch({ v: 1, type: "gs-preview:reset", entity: { bundle: "gs_ui_string", key: "site.title" }, values: { ui_text: "GS Preview" } });
  assert.equal(w.win.GsCms.str("site.title", ""), "GS Preview");
  assert.equal(w.win.document.title, "GS Preview");
  // A reset for another entity drops the earlier overrides.
  assert.equal(w.win.GsCms.groupLabel("natural-disasters", "x"), "Natural disasters");
  w.dispatch({ v: 1, type: "gs-preview:reset", entity: { bundle: "gs_feature_flag", key: "demo" }, values: { enabled: false } });
  assert.equal(w.win.GsCms.flag("demo", true), false);
  w.dispatch({ v: 1, type: "gs-preview:reset", entity: { bundle: "gs_sim_ring", key: null }, values: { title: "Ring" } });
  assert.equal(w.sent.filter((s) => s.m.type === "gs-preview:applied").pop().m.unwired, true);
});

await t("origin check: messages from another origin or another window are ignored", async () => {
  const w = makeWindow({ responses: [{ status: 200, body: snapshot() }] });
  await settle();
  const entity = { bundle: "gs_layer", key: "quakes" };
  w.dispatch({ v: 1, type: "gs-preview:patch", entity, values: { title: "EVIL" } }, "https://evil.test");
  assert.equal(w.win.GsCms.layer("quakes").name, "Global earthquakes");
  w.dispatch({ v: 1, type: "gs-preview:patch", entity, values: { title: "EVIL" } }, CMS, { postMessage() {} });
  assert.equal(w.win.GsCms.layer("quakes").name, "Global earthquakes");
  w.dispatch({ v: 2, type: "gs-preview:patch", entity, values: { title: "EVIL" } });
  assert.equal(w.win.GsCms.layer("quakes").name, "Global earthquakes");
  // A malformed token from the right origin is refused.
  w.dispatch({ v: 1, type: "gs-preview:token", token: "not-a-token" });
  assert.equal(w.session.get("gs-cms-preview-token"), TOKEN);
});

await t("expired token: tells the CMS, then resumes with the renewed token", async () => {
  const w = makeWindow({ responses: [{ status: 401, body: { error: "expired" } }, { status: 200, body: snapshot("After renew") }] });
  await settle();
  const exp = w.sent.find((s) => s.m.type === "gs-preview:expired");
  assert.ok(exp, "no expired message");
  assert.equal(exp.o, CMS);
  assert.equal(exp.m.error, "expired");
  const fresh = "gsp1." + "c".repeat(40) + "." + "d".repeat(43);
  w.dispatch({ v: 1, type: "gs-preview:token", token: fresh });
  await settle();
  assert.equal(JSON.parse(w.fetches[1].opts.body).token, fresh);
  assert.equal(w.win.GsCms.layer("quakes").name, "After renew");
});

await t("saved structural change reloads the frame; a rename applies in place", async () => {
  const w = makeWindow({ responses: [{ status: 200, body: snapshot() }] });
  await settle();
  // Same layers, new name: in place.
  w.win.fetch = (url, opts) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(snapshot("Renamed")) });
  await w.win.GsCmsPreview.snapshot();
  assert.equal(w.win.GsCmsPreview.needsReload, false);
  // A layer added: reload.
  const s2 = snapshot("Renamed");
  s2.files.registry.layers.push({ key: "new-layer", group: "natural-disasters", kind: "geojson", name: "New" });
  w.win.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(s2) });
  await w.win.GsCmsPreview.snapshot();
  assert.equal(w.win.GsCmsPreview.needsReload, true);
});

console.log(`\n${pass} tests passed`);
