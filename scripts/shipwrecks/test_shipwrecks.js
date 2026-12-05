// Unit test for globalstatus/shipwrecks.js (card, chart, year filter) in a stub browser: node test_shipwrecks.js
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "../../globalstatus/shipwrecks.js"), "utf8");
const listeners = {};
const registered = {};
const win = {
  document: { addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); }, getElementById() { return null; }, createElement() { return {}; }, head: { appendChild() {} } },
  fetch: async () => { throw new Error("no network in unit test"); },
  GsaExtraLayers: { register(kind, ld) { registered[kind] = ld; } },
  Cesium: {},
};
win.window = win;
vm.createContext(win);
vm.runInContext(src.replace(/\}\)\(window\);\s*$/, "})(window);"), win);
const SW = win.GsaShipwrecks, st = SW.state;
assert(registered.shipwrecks, "registers the shipwrecks loader kind");

st.manifest = {
  total: 1000, dated: 40, hazard: 300, year_min: 1850, year_max: 2005, tile_deg: 10, cats: ["Not categorised", "Dangerous wreck", "Non-dangerous wreck"],
  decades: [[1700, 2], [1850, 5], [1990, 30], [2000, 3]], bins: [], tiles: [],
};
st.from = 1850; st.to = 2005;

// -- card from a tile row: every field, only fixed source links, hazard flag only when set
const tile = { lon: [1], lat: [1], y: [1944], c: [1], d: [125], f: [1 | (3 << 2)], x: { 0: { n: "ALPHA <b>", nt: "note <script>", q: "Q1", t: "steamship", k: "torpedo", dd: 12, ch: 2010 } } };
const html = SW.popupHtml({ wreck: { t: tile, i: 0 } });
assert(html.includes("HAZARD TO NAVIGATION"));
assert(html.includes("1944") && html.includes("steamship") && html.includes("torpedo"));
assert(html.includes("charted 12.5 m"), "depth in metres");
assert(html.includes("https://nauticalcharts.noaa.gov/learn/encdirect/"));
assert(html.includes("https://www.fisheries.noaa.gov/inport/item/70439"));
assert(!html.includes("<script>") && !html.includes("<b>ALPHA"), "text is escaped");
const none = SW.popupHtml({ wreck: { row: { y: 0, c: 0, d: null, h: 0, s: 4, q: "Q42" } } });
assert(!none.includes("HAZARD"), "no hazard flag where the source has none");
assert(none.includes("Date sunk</dt><dd>not recorded") && none.includes("not charted"));
assert(none.includes("https://www.wikidata.org/wiki/Q42"));
assert(!/Depth<\/dt><dd>\d/.test(none), "no invented depth");

// -- chart + filter wording: dated count is stated and years are never inferred
let note = SW.noteHtml();
assert(note.includes("40</b> of 1,000") && note.includes("no years are inferred"));
assert(note.includes('data-sw-dec="0"'), "pre-1800 bucket");
assert(note.includes('data-sw-dec="1990"'));
assert(/All 1,000 wrecks \(40 dated\)/.test(note));
st.dated = { rows: [{ y: 1900, n: "A", lat: 1, lon: 1 }, { y: 1944, n: "B", lat: 1, lon: 1 }, { y: 1990, n: "C", lat: 1, lon: 1 }] };
st.s = { on: false };
SW.applyRange(1940, 1995);
assert.strictEqual(st.active, true);
note = SW.noteHtml();
assert(/Showing 2 wrecks sunk 1940–1995/.test(note), note.match(/Showing[^<]*/));
SW.applyRange(1700, 2100);
assert.strictEqual(st.active, false, "full range = no filter");
console.log("shipwrecks.js unit tests OK");
