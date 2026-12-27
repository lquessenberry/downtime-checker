/* Node checks for the Earthquake Simulator model, presets, photos and wiring. No browser. Not part of the site. */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
global.window = global;
require(path.join(G, "sim-common.js"));
require(path.join(G, "earthquake-history.js"));
require(path.join(G, "earthquake-sim.js"));
const M = global.GsaEarthquakeModel;
const H = global.GsaEarthquakeHistory;
const eq = read("earthquake-sim.js");
const hist = read("earthquake-history.js");
const html = read("index.html");
const sw = read("sw.js");
const css = read("hazard-sim.css");
const welcome = read("welcome.js");

// 1. Model.
assert.deepStrictEqual(M.faultIds, ["megathrust", "strike", "normal", "intraplate"]);
assert.deepStrictEqual(Object.keys(M.faults).map((k) => M.faults[k].label), ["Megathrust / Subduction", "Strike-Slip", "Normal / Dip-Slip", "Intraplate"]);
const i0 = M.inputs({ mw: 12, depthKm: 900, fault: "nope", strike: -30 });
assert.strictEqual(i0.mw, 9.5); assert.strictEqual(i0.depthKm, 300); assert.strictEqual(i0.fault, "strike"); assert.strictEqual(i0.strike, 330);
assert.strictEqual(M.inputs({ mw: 1, depthKm: 0 }).mw, 4.5);
assert.strictEqual(M.inputs({ depthKm: 0 }).depthKm, 5);
// Energy: each magnitude step is about 31.6 times the energy.
assert.ok(Math.abs(M.energyJ(7) / M.energyJ(6) - Math.pow(10, 1.5)) < 1e-6);
assert.ok(Math.abs(Math.log10(M.energyJ(9.1)) - 18.45) < 0.01, "Sumatra-size energy");
// Rupture length grows with magnitude and megathrusts are longest at the top end.
assert.ok(M.ruptureKm(9.1, "megathrust") > 600 && M.ruptureKm(9.1, "megathrust") < 900);
assert.ok(M.ruptureKm(6.7, "normal") > 15 && M.ruptureKm(6.7, "normal") < 50);
assert.ok(M.ruptureKm(8, "strike") > M.ruptureKm(7, "strike"));
// Intensity falls with distance and depth, grows with magnitude.
for (const m of [5, 6.5, 8, 9.3]) {
  let prev = 99;
  for (const d of [0, 10, 30, 60, 120, 250, 500, 1000]) { const v = M.mmiAt(m, d, 15, "strike"); assert.ok(v <= prev + 1e-9, "monotonic " + m + " " + d); prev = v; }
}
assert.ok(M.mmiAt(7, 0, 10, "strike") > M.mmiAt(7, 0, 200, "strike"), "deeper is weaker");
assert.ok(M.mmiAt(7.7, 300, 10, "intraplate") > M.mmiAt(7.7, 300, 10, "strike"), "intraplate shaking carries farther");
assert.ok(M.mmiAt(7, 0, 10, "intraplate", "active") === M.mmiAt(7, 0, 10, "strike"), "region override");
const q = M.quake({ mw: 7, depthKm: 10, fault: "strike" });
assert.strictEqual(q.zones.length, 5);
assert.deepStrictEqual(q.zones.map((z) => z.label), ["Extreme (IX–X)", "Severe (VIII)", "Very strong (VII)", "Strong (VI)", "Moderate (V)"]);
for (let i = 1; i < q.zones.length; i += 1) assert.ok(q.zones[i].km >= q.zones[i - 1].km, "zones nest");
assert.ok(q.pgaG > 0.3 && q.pgaG < 2, "PGA " + q.pgaG);
assert.ok(M.quake({ mw: 4.5, depthKm: 300 }).zones.every((z) => z.km === 0), "small deep quake shakes little");
// Timeline: tsunami runs spend the first 55% on the seismic waves.
const qt = M.quake({ mw: 9, depthKm: 25, fault: "megathrust", tsunami: true });
assert.ok(Math.abs(M.secAt(qt, 0.55) - qt.seismicSec) < 1e-6 && Math.abs(M.secAt(qt, 1) - qt.endSec) < 1e-6 && qt.endSec >= 9000);
assert.strictEqual(M.secAt(q, 1), q.seismicSec);
assert.strictEqual(M.waveKm(3.6, 1, 10), 0);
assert.ok(Math.abs(M.waveKm(6.5, 100, 0) - 650) < 1e-9);
// Geometry.
const r = M.rupture(-120, 35, 0, 200, 0.5);
assert.ok(Math.abs(r.km - 200) < 1e-9 && r.b.lat > 35 && r.a.lat < 35);
const st = M.stadium(r.a, r.b, 0, 50);
assert.ok(st.length > 40 && st[0][0] === st[st.length - 1][0]);
assert.ok(Math.abs(M.stadiumKm2(10, 0) - Math.PI * 100) < 1e-9);
assert.strictEqual(M.mmiRoman(9.6), "IX"); assert.strictEqual(M.mmiRoman(10), "X");
// Counts.
const t = M.toll({ x: 1000, viii: 10000, vii: 100000, vi: 1e6, v: 5e6 });
assert.strictEqual(Math.round(t.people), 5e6);
assert.ok(t.deathsLo < t.deathsLikely && t.deathsLikely < t.deathsHi && t.injuredHi > t.injuredLo && t.usdHi > t.usdLo);
const half = M.toll({ x: 1000, viii: 10000, vii: 100000, vi: 1e6, v: 5e6 }, { x: 0.5, viii: 0.5, vii: 0.5, vi: 0.5, v: 0.5 });
assert.ok(Math.abs(half.people - 2.5e6) < 1);

// 2. Presets: 13 historical, 5 potential future, in order.
const HISTORICAL = ["shaanxi", "tangshan", "haiyuan", "antioch", "sumatra2004", "sf1906", "alaska1964", "newmadrid1811", "cascadia1700", "lomaprieta", "northridge", "ratislands", "andreanof"];
const FUTURE = ["nankai", "cascadia", "tokyo", "sanandreas", "newmadrid"];
assert.deepStrictEqual(H.filter((h) => h.group === "historical").map((h) => h.id), HISTORICAL);
assert.deepStrictEqual(H.filter((h) => h.group === "future").map((h) => h.id), FUTURE);
assert.strictEqual(H.length, 18);
const text = (v) => typeof v === "string" && v.trim().length > 0;
const TSUNAMI = new Set(["sumatra2004", "alaska1964", "cascadia1700", "ratislands", "andreanof", "nankai", "cascadia"]);
let photos = 0, bytes = 0;
const seen = new Set();
H.forEach((h) => {
  ["name", "sub", "date", "location", "magnitude", "toll", "depth", "fault", "geology", "damage", "aftermath"].forEach((k) => assert.ok(text(h[k]), h.id + " " + k));
  assert.ok(h.summary.length > 300, h.id + " summary");
  assert.ok(h.site[0] >= -90 && h.site[0] <= 90 && h.site[1] >= -180 && h.site[1] <= 180, h.id + " site");
  const s = M.inputs(h.sim);
  assert.strictEqual(s.mw, h.sim.mw, h.id + " mw within slider");
  assert.strictEqual(s.depthKm, h.sim.depthKm, h.id + " depth within slider");
  assert.strictEqual(s.fault, h.sim.fault, h.id + " fault");
  assert.strictEqual(s.tsunami, TSUNAMI.has(h.id), h.id + " tsunami only for offshore megathrusts");
  if (TSUNAMI.has(h.id)) assert.strictEqual(h.sim.fault, "megathrust", h.id + " megathrust");
  if (h.group === "future") assert.ok(/not a prediction/.test(h.date), h.id + " scenario wording");
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), h.id + " no links");
  assert.ok(!/\bWorld\b(?! Series)/.test(all), h.id + " says World");
  assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3, h.id + " 2-3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/earthquake/" + h.id + "-" + (i + 1) + ".webp", h.id + " src");
    assert.ok(!seen.has(p.src)); seen.add(p.src);
    const buf = fs.readFileSync(path.join(G, p.src));
    assert.ok(buf.length > 2000 && buf.length <= 100 * 1024, p.src + " size " + buf.length);
    assert.strictEqual(buf.slice(0, 4).toString(), "RIFF", p.src);
    assert.strictEqual(buf.slice(8, 12).toString(), "WEBP", p.src);
    for (const k of ["caption", "credit"]) {
      assert.ok(text(p[k]) && p[k].length > 3, h.id + " " + k);
      assert.ok(!/https?:|www\.|<a\b|\.(com|org|gov|net)\b|[<>]/i.test(p[k]), h.id + " " + k + " link");
    }
    assert.ok(/Public Domain|CC0|CC BY/.test(p.credit), h.id + " license");
    assert.ok(!/\bNC\b|Getty|Reuters|AP Photo/i.test(p.credit), h.id + " non-free");
    photos += 1; bytes += buf.length;
  });
});
const near = (id, lat, lon, d) => { const s = H.find((h) => h.id === id).site; assert.ok(Math.abs(s[0] - lat) < d && Math.abs(s[1] - lon) < d, id + " epicenter"); };
near("tangshan", 39.6, 118.2, 0.2); near("sumatra2004", 3.3, 95.9, 0.2); near("sf1906", 37.75, -122.55, 0.2);
near("alaska1964", 61.0, -147.7, 0.2); near("lomaprieta", 37.04, -121.88, 0.05); near("northridge", 34.21, -118.54, 0.05);
assert.ok(H.find((h) => h.id === "tangshan").toll.includes("242,769"));
assert.ok(H.find((h) => h.id === "lomaprieta").aftermath.includes("World Series"));
assert.ok(H.find((h) => h.id === "nankai").toll.includes("298,000"));
// Model sanity on the presets.
const big = M.quake(H.find((h) => h.id === "alaska1964").sim);
assert.ok(big.ruptureKm > 600 && big.zones[4].km > 300, "great quake reach");
const nr = M.quake(H.find((h) => h.id === "northridge").sim);
assert.ok(nr.peakMmi >= 7 && nr.peakMmi < 9.5, "Northridge peak " + nr.peakMmi);
const nm = M.quake(H.find((h) => h.id === "newmadrid").sim);
assert.ok(nm.zones[4].km > 500, "New Madrid shaking carries far");

// 3. Wiring.
assert.ok(eq.includes('GsaSimRegistry.register("earthquake"'), "registered");
assert.ok(eq.includes("root.GsaSimCommon.historyPhotosHtml(h.photos, h.name)"), "photo strip");
// Two separate stacked pickers like the Nuke Simulator (no tabs inside one picker).
assert.ok(eq.includes('prefix: "eq-hist"') && eq.includes('prefix: "eq-fut"') && eq.includes("GsaSimUI.dropdown"), "two separate shared pickers");
assert.ok(!eq.includes("onGroup") && !/groups:\s*\[\{/.test(eq), "no group tabs");
assert.ok(eq.includes('Historical earthquakes</p>') && eq.includes('Potential future earthquakes</p>'), "picker titles");
assert.ok(eq.indexOf('id="eq-prepick"') < eq.indexOf('id="eq-histpick"'), "custom earthquake picker on top, historical second");
assert.ok(eq.indexOf('id="eq-histpick"') < eq.indexOf('id="eq-futpick"'), "historical picker above potential future picker");
assert.ok(eq.includes('{ name: "None selected", sub: "Historical earthquakes" }') && eq.includes('{ name: "None selected", sub: "Potential future earthquakes" }'), "custom defaults");
assert.ok(/function chooseIn\(group, id\)/.test(eq) && eq.includes('chooseIn("historical", id)') && eq.includes('chooseIn("future", id)'), "picking in one resets the other");
const run = 'ui.go.addEventListener("click", runAtAim);';
const fold = "root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });";
assert.ok(eq.indexOf(run) > 0 && eq.indexOf(fold) > eq.indexOf(run), "phone fold on Run");
assert.ok(eq.includes('"/sounds/earthquake-rumble.mp3?v=20261212eq1"') && /ui\.sound\(\{[^}]*storageKey: SOUND_KEY/.test(eq), "rumble on the shared sound chip");
assert.ok(fs.statSync(path.join(G, "sounds/earthquake-rumble.mp3")).size > 10000, "rumble file");
assert.ok(eq.includes("#67e8f9") && eq.includes("#f97316") && eq.includes("#38bdf8"), "P, S and tsunami colors");
assert.ok(!/https?:\/\/|<a\s/i.test(eq.replace(/^\/\*[\s\S]*?\*\//, "")), "no links in the simulator");
assert.ok(!/\bWorld\b/.test(eq), "no World");
assert.ok(html.includes('data-sim-toggle="earthquake"') && html.includes('data-sim-count="earthquake"') && html.includes("EARTHQUAKE SIMULATOR"), "rail button");
assert.ok(html.indexOf('data-sim-toggle="dambreak"') < html.indexOf('data-sim-toggle="earthquake"'), "after Dam Break");
assert.ok(html.indexOf('/sim-common.js?v=') < html.indexOf('/earthquake-history.js?v=20261212eq1') && html.indexOf('/earthquake-history.js?v=') < html.indexOf('/earthquake-sim.js?v=20261212ud2') && html.indexOf('/earthquake-sim.js?v=') < html.indexOf('/hazard-sim.js?v='), "script order");
assert.ok(/\/hazard-sim\.css\?v=2026\d{4}[a-z0-9]+/.test(html), "css version");
assert.ok(/1\.128/.test(html), "Cesium 1.128");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
assert.ok(css.includes("#eq-hud .eq-toggle.on .switch { background: #12b76a; }"), "green switch");
assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(css.slice(css.indexOf("Earthquake Simulator"))), "no picker z-index override");
assert.ok(welcome.includes('hz: "earthquake"') && welcome.includes("I.earthquake"), "welcome entry");
// 4. Click anywhere on the map (like the Nuke Simulator): pin a custom epicenter, then pick an earthquake or run your own.
const F = M.flow;
assert.ok(F && typeof F.click === "function" && typeof F.choose === "function" && typeof F.target === "function", "placement rules exported");
const fresh = () => ({ hist: "custom", group: "historical", pin: null, aim: null, mw: 7, depthKm: 15, fault: "strike", strike: 315, ruptureFrac: 0.5, region: null, tsunami: false, tsunamiAuto: true, ocean: null });
const preset = (id) => H.find((h) => h.id === id);
const AUSTIN = { lon: -97.74, lat: 30.27 };
{
  // (a) Click the map, set your own magnitude / depth / fault, Run: runs at the clicked coordinates.
  const s = fresh();
  assert.strictEqual(F.target(s), null, "nothing to run before a click");
  F.click(s, AUSTIN.lon, AUSTIN.lat);
  assert.deepStrictEqual(s.pin, AUSTIN); assert.deepStrictEqual(s.aim, AUSTIN);
  s.mw = 6.4; s.depthKm = 22; s.fault = "normal";
  assert.deepStrictEqual(F.target(s), AUSTIN, "run at the clicked spot");
  const own = M.quake({ mw: s.mw, depthKm: s.depthKm, fault: s.fault });
  assert.strictEqual(own.mw, 6.4); assert.strictEqual(own.depthKm, 22); assert.strictEqual(own.fault, "normal");
  s.aim = null; // after a run the aim is consumed but the pinned spot stays, so Run Simulation can run again right there
  assert.deepStrictEqual(F.target(s), AUSTIN, "pinned spot survives a run");
  // Clicking again moves the pin with no Clear in between.
  F.click(s, 2.35, 48.85);
  assert.deepStrictEqual(F.target(s), { lon: 2.35, lat: 48.85 });
  F.clear(s);
  assert.strictEqual(F.target(s), null, "Clear forgets the spot");
}
{
  // (b) Click the map, THEN choose a historical or future earthquake: its settings run at the clicked spot, not at its real site.
  ["sf1906", "sumatra2004", "newmadrid", "cascadia", "northridge"].forEach((id) => {
    const h = preset(id), s = fresh();
    F.click(s, AUSTIN.lon, AUSTIN.lat);
    s.ocean = id === "sumatra2004" || id === "cascadia" ? true : false;
    assert.strictEqual(F.choose(s, h), "pin", id + " applied at the pin");
    assert.deepStrictEqual(F.target(s), AUSTIN, id + " runs at the clicked spot");
    assert.notDeepStrictEqual(F.target(s), { lon: h.site[1], lat: h.site[0] });
    const i = M.inputs(h.sim);
    assert.strictEqual(s.mw, i.mw); assert.strictEqual(s.depthKm, i.depthKm); assert.strictEqual(s.fault, i.fault);
    assert.strictEqual(s.strike, i.strike); assert.strictEqual(s.ruptureFrac, i.ruptureFrac); assert.strictEqual(s.region, h.sim.region || null);
    assert.strictEqual(s.hist, id);
    // A tsunami only runs where the pin is offshore and the fault is a megathrust.
    assert.strictEqual(s.tsunami, i.fault === "megathrust" && s.ocean === true, id + " tsunami follows the spot");
  });
  const inland = fresh();
  F.click(inland, AUSTIN.lon, AUSTIN.lat); inland.ocean = false;
  F.choose(inland, preset("sumatra2004"));
  assert.strictEqual(inland.tsunami, false, "no tsunami front on land");
  assert.strictEqual(M.quake({ mw: inland.mw, depthKm: inland.depthKm, fault: inland.fault, tsunami: inland.tsunami }).tsunami, false);
}
{
  // (c) Choose an earthquake FIRST, then click a new spot: the epicenter moves there and keeps that quake's settings.
  const h = preset("northridge"), s = fresh();
  assert.strictEqual(F.choose(s, h), "site", "no pin: goes to its historical site");
  assert.deepStrictEqual(F.target(s), { lon: h.site[1], lat: h.site[0] });
  assert.strictEqual(s.pin, null);
  F.click(s, AUSTIN.lon, AUSTIN.lat);
  assert.deepStrictEqual(F.target(s), AUSTIN, "moved to the clicked spot");
  assert.strictEqual(s.hist, "northridge", "the earthquake stays chosen");
  const i = M.inputs(h.sim);
  assert.strictEqual(s.mw, i.mw); assert.strictEqual(s.depthKm, i.depthKm); assert.strictEqual(s.fault, i.fault);
  assert.strictEqual(s.region, h.sim.region || null); assert.strictEqual(s.ruptureFrac, i.ruptureFrac);
  // Picking another quake keeps the pinned spot; Reset to historical location goes back to the real site.
  F.choose(s, preset("sf1906"));
  assert.deepStrictEqual(F.target(s), AUSTIN);
  F.resetSite(s);
  assert.strictEqual(F.target(s), null);
  assert.strictEqual(F.choose(s, preset("sf1906")), "site");
  assert.deepStrictEqual(F.target(s), { lon: preset("sf1906").site[1], lat: preset("sf1906").site[0] });
}
{
  // (d) Fresh open, no click: every earthquake still goes to its real location with its info card and photos.
  H.forEach((h) => {
    const s = fresh();
    assert.strictEqual(F.choose(s, h), "site", h.id);
    assert.deepStrictEqual(F.target(s), { lon: h.site[1], lat: h.site[0] }, h.id + " historical site");
    assert.strictEqual(s.pin, null, h.id);
    assert.ok(Array.isArray(h.photos) && h.photos.length >= 2 && h.photos.length <= 3 && text(h.summary), h.id + " info card and photos");
    const i = M.inputs(h.sim);
    assert.strictEqual(s.tsunami, i.tsunami, h.id + " keeps its own tsunami setting at home");
  });
}
// Wiring: the map click always works, in Custom mode and after an earthquake was chosen.
assert.ok(/function handleClick\(position\)[\s\S]{0,200}return placeAt\(g\.lon, g\.lat\);/.test(eq), "map click places the epicenter");
const placeFn = eq.slice(eq.indexOf("function placeAt("), eq.indexOf("function pinOcean("));
assert.ok(placeFn.includes("M.flow.click(st, lon, lat)") && !placeFn.includes("leaveHist()"), "a click keeps the chosen earthquake and its settings");
assert.ok(placeFn.includes("cancelFlight()"), "a click during a fly-to cancels the auto run");
assert.ok(eq.includes("M.flow.choose(st, h)") && eq.includes('if (mode === "pin") return true;'), "choosing with a pinned spot applies it there");
assert.ok(eq.includes("data-eq-site") && eq.includes("Reset to historical location") && eq.includes("function resetToSite()"), "reset to historical location");
assert.ok(eq.includes("ui.go.disabled = !M.flow.target(st);"), "Run Simulation enabled for a pinned spot");
assert.ok(eq.includes("Click anywhere on the globe to place an epicenter"), "readout and lede say click anywhere");
const data = JSON.parse(read("sims/earthquake.json"));
assert.deepStrictEqual(data.presets, HISTORICAL.concat(FUTURE));
console.log("earthquake checks passed (" + photos + " photos, " + Math.round(bytes / 1024) + " KB)");
