// Node tests for the third-party licence acknowledgement gate (no network).
// Usage: node scripts/cms-runtime/test_licence_ack.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const loaderSrc = readFileSync(path.join(here, "../../globalstatus/gs-cms-loader.js"), "utf8");
const ackSrc = readFileSync(path.join(here, "../../globalstatus/gs-licence-ack.js"), "utf8");
const BASE = "https://cms.test/api/v1/";
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log("ok   " + name); };

const registry = { layers: [{ key: "quakes", group: "g", kind: "geojson" }], newGroups: [] };
const ackDoc = {
  schema_version: 1,
  set_version: "abc123def4567890",
  title: "Third-party licences",
  intro: "Acknowledge every third-party licence listed here.",
  items: [
    { source: "HealthMap", licence_label: "HealthMap terms", attribution: "HealthMap / Boston Children's Hospital", url: "https://www.healthmap.org/en/", terms_url: "https://www.healthmap.org/en/" },
    { source: "OpenStreetMap", licence_label: "ODbL 1.0", attribution: "© OpenStreetMap contributors", url: "https://www.openstreetmap.org/copyright", terms_url: "https://www.openstreetmap.org/copyright" },
  ],
};

function files(withAck = true) {
  const cfgFiles = {
    registry: { path: "registry.a.json" },
    layers: { path: "layers.a.json" },
    runtime: { path: "runtime.a.json" },
    "i18n.en": { path: "i18n.en.a.json" },
    groups: { path: "groups.a.json" },
  };
  if (withAck) cfgFiles.acknowledgement = { path: "acknowledgement.a.json" };
  const data = {
    "app-config.json": { api: "v1", revision: withAck ? "r-ack" : "r-none", files: cfgFiles },
    "registry.a.json": registry,
    "layers.a.json": { items: [{ key: "quakes", name: "Quakes", group: "g" }] },
    "runtime.a.json": { flags: {}, basemaps: [] },
    "i18n.en.a.json": { strings: { ui: {} } },
    "groups.a.json": { items: [] },
  };
  if (withAck) data["acknowledgement.a.json"] = ackDoc;
  return data;
}

function el(tag, attrs, kids) {
  const node = {
    tagName: tag.toUpperCase(),
    attrs: Object.assign({}, attrs),
    children: kids || [],
    hidden: Boolean(attrs && attrs.hidden),
    parentNode: null,
    textContent: "",
    innerHTML: "",
    disabled: Boolean(attrs && attrs.disabled),
    checked: false,
    onclick: null,
    onchange: null,
    getAttribute(n) { return this.attrs[n] ?? null; },
    setAttribute(n, v) { this.attrs[n] = String(v); },
    querySelector(sel) { return query(this, sel); },
    querySelectorAll(sel) {
      const out = [];
      walk(this, (n) => { if (matches(n, sel)) out.push(n); });
      return out;
    },
  };
  (node.children || []).forEach((c) => { if (c && typeof c === "object") c.parentNode = node; });
  return node;
}

function walk(n, fn) {
  fn(n);
  (n.children || []).forEach((c) => c && c.tagName && walk(c, fn));
}

function matches(n, sel) {
  if (sel.startsWith("#")) return n.attrs && n.attrs.id === sel.slice(1);
  if (sel.startsWith("[") && sel.endsWith("]")) {
    const body = sel.slice(1, -1);
    const eq = body.indexOf("=");
    if (eq === -1) return n.attrs && Object.prototype.hasOwnProperty.call(n.attrs, body);
    const k = body.slice(0, eq), v = body.slice(eq + 1).replace(/^"|"$/g, "");
    return n.attrs && n.attrs[k] === v;
  }
  return n.tagName === sel.toUpperCase();
}

function query(root, sel) {
  let found = null;
  walk(root, (n) => { if (!found && n !== root && matches(n, sel)) found = n; });
  if (!found && matches(root, sel)) found = root;
  return found;
}

function makeDom() {
  const title = el("h2", { id: "licence-ack-title" });
  const intro = el("p", { "data-licence-intro": "" });
  const list = el("div", { "data-licence-list": "" });
  const input = el("input", { "data-licence-accept": "", type: "checkbox" });
  const btn = el("button", { "data-licence-submit": "", disabled: true });
  const card = el("div", { class: "welcome-card" }, [title, intro, list, input, btn]);
  const rootEl = el("div", { id: "licence-ack", hidden: true }, [card]);
  const doc = {
    readyState: "complete",
    body: el("body", {}, [rootEl]),
    getElementById(id) { return id === "licence-ack" ? rootEl : null; },
    querySelector(sel) { return query(this.body, sel); },
    addEventListener() {},
    dispatchEvent() { return true; },
  };
  return { doc, rootEl, input, btn, title, intro, list };
}

function makeWindow({ store, data, drop = [] }) {
  const { doc, rootEl, input, btn, title, intro, list } = makeDom();
  const calls = [];
  const listeners = {};
  const win = {
    console: { debug() {} },
    location: { search: "" },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: doc,
    addEventListener() {},
    setTimeout,
    clearTimeout,
    AbortController,
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    fetch: async (url) => {
      calls.push(url);
      const rel = url.slice(BASE.length);
      if (drop.includes(rel) || !(rel in data)) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(data[rel])) };
    },
  };
  doc.addEventListener = (type, fn) => { (listeners[type] ||= []).push(fn); };
  doc.dispatchEvent = (ev) => { (listeners[ev.type] || []).forEach((fn) => fn(ev)); return true; };
  win.document.querySelector = (sel) => {
    if (sel === 'meta[name="gs-cms-base"]') return { getAttribute: () => BASE };
    return query(doc.body, sel);
  };
  // Loader reads the base from a meta tag via document.querySelector
  const meta = { getAttribute: (n) => (n === "content" ? BASE : null) };
  const origQ = doc.querySelector.bind(doc);
  doc.querySelector = (sel) => {
    if (sel === 'meta[name="gs-cms-base"]') return meta;
    return query(doc.body, sel);
  };
  win.window = win;
  vm.runInNewContext(loaderSrc, win);
  vm.runInNewContext(ackSrc, win);
  return { win, store, calls, doc, rootEl, input, btn, title, intro, list };
}

await t("missing acknowledgement export does not open the gate", async () => {
  const store = new Map();
  const { win, rootEl } = makeWindow({ store, data: files(false) });
  await win.GsCms.refresh();
  const r = win.GsLicenceAck.apply();
  assert.equal(r.shown, false);
  assert.equal(r.reason, "missing");
  assert.equal(rootEl.hidden, true);
  assert.equal(win.GsCms.acknowledgement(), null);
});

await t("new set_version opens the gate and lists HealthMap", async () => {
  const store = new Map();
  const { win, rootEl, list, btn, input } = makeWindow({ store, data: files(true) });
  await win.GsCms.refresh();
  const r = win.GsLicenceAck.apply();
  assert.equal(r.shown, true);
  assert.equal(r.version, "abc123def4567890");
  assert.equal(rootEl.hidden, false);
  assert.match(list.innerHTML, /HealthMap/);
  assert.match(list.innerHTML, /OpenStreetMap/);
  assert.equal(btn.disabled, true);
  input.checked = true;
  input.onchange();
  assert.equal(btn.disabled, false);
  btn.onclick();
  assert.equal(store.get("gs.licenceAckVersion"), "abc123def4567890");
  assert.equal(rootEl.hidden, true);
});

await t("same set_version is not prompted again", async () => {
  const store = new Map([["gs.licenceAckVersion", "abc123def4567890"]]);
  const { win, rootEl } = makeWindow({ store, data: files(true) });
  await win.GsCms.refresh();
  const r = win.GsLicenceAck.apply();
  assert.equal(r.shown, false);
  assert.equal(r.reason, "accepted");
  assert.equal(rootEl.hidden, true);
});

await t("a new set_version re-prompts", async () => {
  const store = new Map([["gs.licenceAckVersion", "oldoldoldoldold1"]]);
  const { win, rootEl } = makeWindow({ store, data: files(true) });
  await win.GsCms.refresh();
  const r = win.GsLicenceAck.apply();
  assert.equal(r.shown, true);
  assert.equal(r.version, "abc123def4567890");
  assert.equal(rootEl.hidden, false);
});

await t("malformed acknowledgement is ignored and does not block", async () => {
  const data = files(true);
  data["acknowledgement.a.json"] = { schema_version: 1, set_version: "not-a-hash", items: [] };
  const store = new Map();
  const { win, rootEl } = makeWindow({ store, data });
  await win.GsCms.refresh();
  const r = win.GsLicenceAck.apply();
  assert.equal(r.shown, false);
  assert.equal(rootEl.hidden, true);
});

await t("embed mode does not open the gate", async () => {
  const store = new Map();
  const { win, rootEl } = makeWindow({ store, data: files(true) });
  win.location.search = "?welcome=0&embed=1";
  await win.GsCms.refresh();
  const r = win.GsLicenceAck.apply();
  assert.equal(r.shown, false);
  assert.equal(r.reason, "embed");
  assert.equal(rootEl.hidden, true);
});

await t("UI copy does not include OSINT", async () => {
  const src = readFileSync(path.join(here, "../../globalstatus/gs-licence-ack.js"), "utf8")
    + readFileSync(path.join(here, "../../globalstatus/index.html"), "utf8");
  assert.equal(/osint/i.test(src), false);
});

console.log(pass + " tests passed");
