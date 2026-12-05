// Node unit tests for aviation-incidents.js and its lazy stub (no browser, no network).
// Usage: node scripts/aviation/test_aviation_client.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const gs = (f) => readFileSync(path.join(here, "../../globalstatus", f), "utf8");
let pass = 0;
const t = (name, fn) => { fn(); pass += 1; console.log("ok   " + name); };

const win = {};
const ctx = vm.createContext({ window: win, document: { head: { appendChild() {} }, getElementById: () => null }, fetch: async () => ({ ok: false }), setInterval, clearInterval, console });
vm.runInContext(gs("aviation-incidents.js"), ctx);
const A = win.GsaAviation;

t("module exposes the loader and helpers", () => {
  assert.equal(typeof A.loader.add, "function");
  assert.equal(typeof A.loader.remove, "function");
  assert.equal(typeof A.popupHtml, "function");
});

const year = { y: 2019, mk: ["CESSNA", "BOEING"], ph: ["Landing", "Enroute-cruise"],
  r: [["CEN19LA001", 105, 35.1, -90.2, "N", "A", 0, "172S", "", 0, 0, 0, 0, 1, "91"],
      ["DCA19MA086", 223, 29.8, -94.7, "F", "A", 1, "767", "Atlas Air", 1, 3, 0, 0, 1, "121"]] };

t("decodeYear restores makes, phases and dates", () => {
  const rows = A._decodeYear(year);
  assert.equal(rows.length, 2);
  assert.equal(rows[1].make, "BOEING");
  assert.equal(rows[1].phase, "Enroute-cruise");
  assert.equal(rows[1].mmdd, 223);
  assert.equal(rows[1].fatal, 3);
});

t("decodeRecent skips rows without a date or coordinates", () => {
  const rows = A._decodeRecent({ r: [
    ["CEN27LA049", "2026-11-22", 39.1, -94.6, "N", "A", "CESSNA", "210D", "", "Landing", 0, 0, 0, 1, "91"],
    ["BAD1", "", 1, 1, "N", "A", "", "", "", "", 0, 0, 0, 1, ""],
    ["BAD2", "2026-11-22", null, 1, "N", "A", "", "", "", "", 0, 0, 0, 1, ""],
  ] });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].y, 2026);
  assert.equal(rows[0].mmdd, 1122);
  assert.ok(rows[0].recent);
});

t("card shows the facts and one official NTSB docket link", () => {
  const r = A._decodeYear(year)[1];
  const html = A.popupHtml({ aviation: r });
  assert.match(html, /23 Feb 2019/);
  assert.match(html, /BOEING 767/);
  assert.match(html, /Atlas Air/);
  assert.match(html, /Part 121, airline/);
  assert.match(html, /Enroute-cruise/);
  const links = html.match(/href="[^"]+"/g) || [];
  assert.deepEqual(links, ['href="https://data.ntsb.gov/Docket/?NTSBNumber=DCA19MA086"']);
  assert.match(html, /rel="noopener noreferrer"/);
});

t("card escapes text and drops the link for a malformed NTSB number", () => {
  const r = Object.assign(A._decodeYear(year)[0], { ntsb: "x\"><script>", oper: "<b>Evil</b>" });
  const html = A.popupHtml({ aviation: r });
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<b>Evil"));
  assert.ok(!/href=/.test(html));
});

t("fatal events without a count say so instead of showing 0", () => {
  const r = Object.assign(A._decodeYear(year)[1], { fatal: 0 });
  assert.match(A.popupHtml({ aviation: r }), /count is not in the NTSB record yet/);
});

t("live-feeds-loader registers the lazy aviation-history kind", () => {
  const reg = {};
  const w2 = { GsaExtraLayers: { register: (k, l) => { reg[k] = l; } } };
  vm.runInContext(gs("live-feeds-loader.js"), vm.createContext({ window: w2, document: {}, setTimeout, clearTimeout, AbortController, fetch: async () => ({}) }));
  assert.ok(reg["aviation-history"]);
  assert.equal(typeof reg["aviation-history"].popupHtml, "function");
  assert.match(gs("live-feeds-loader.js"), /\/aviation-incidents\.js\?v=/);
});

t("bundled registry has the layer with a same-origin index", () => {
  const w3 = {};
  vm.runInContext(gs("extra-layers-registry.js"), vm.createContext({ window: w3 }));
  const L = w3.GSX_REGISTRY.layers.find((l) => l.key === "ntsb-aviation-accidents");
  assert.ok(L);
  assert.equal(L.kind, "aviation-history");
  assert.equal(L.group, "transportation");
  assert.equal(L.url, "/layers-data/aviation/index.json");
  assert.match(L.credit, /National Transportation Safety Board/);
  assert.match(L.credit, /FAA/);
});

t("no client code calls NTSB or FAA directly", () => {
  const src = gs("aviation-incidents.js");
  assert.ok(!/fetch\([^)]*ntsb|fetch\([^)]*faa/i.test(src));
  assert.ok(!/OSINT/i.test(src));
});

console.log(`${pass} passed`);
