/* Node checks for the Nuke Simulator's Historical Detonations (Hiroshima and Nagasaki, 1945).
   No browser. Not part of the site. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "../..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");
const src = read("nuke-history.js");
const html = read("index.html");
const css = read("sim-common.css");
const hz = read("hazard-sim.css");
const sw = read("sw.js");
const er = read("effects-radius.js");

global.window = global;
require(path.join(G, "effects-radius.js"));
require(path.join(G, "nuke-history.js"));
const H = global.GsaNukeHistory;
const E = global.GsaEffectsRadius;
assert.ok(H && Array.isArray(H.list), "history list");
assert.deepStrictEqual(H.list.map((h) => h.id), ["hiroshima", "nagasaki"]);
const text = (v) => typeof v === "string" && v.trim().length > 0;
let photos = 0, bytes = 0;
H.list.forEach((h) => {
  const id = h.id;
  ["name", "sub", "date", "location", "weapon", "yieldText", "delivery", "burst", "population", "area", "deathsNow", "deaths1945", "longTerm", "effects", "outcome"].forEach((k) => assert.ok(text(h[k]), id + " " + k));
  assert.ok(h.summary.length > 500, id + " summary");
  assert.ok(Array.isArray(h.site) && h.site.length === 2, id + " site");
  assert.strictEqual(h.sim.burst, "air", id + " airburst");
  assert.strictEqual(h.photos.length, 3, id + " has 3 photos");
  h.photos.forEach((p, i) => {
    assert.strictEqual(p.src, "assets/history/nuke/" + id + "-" + (i + 1) + ".webp", id + " src");
    assert.ok(text(p.caption) && text(p.credit), id + " caption and credit");
    assert.ok(/Public Domain/.test(p.credit), id + " public domain credit");
    const f = path.join(G, p.src);
    assert.ok(fs.existsSync(f), "missing " + p.src);
    const b = fs.readFileSync(f);
    assert.ok(b.length > 5000 && b.length < 300000, p.src + " size " + b.length);
    assert.strictEqual(b.toString("ascii", 0, 4), "RIFF", p.src + " RIFF");
    assert.strictEqual(b.toString("ascii", 8, 12), "WEBP", p.src + " WEBP");
    assert.strictEqual(b.readUInt32LE(4) + 8, b.length, p.src + " complete file");
    photos += 1; bytes += b.length;
  });
  const all = JSON.stringify(h);
  assert.ok(!/https?:|www\.|<a\s|href/i.test(all), id + " no links");
});
const by = (id) => H.byId(id);
const near = (p, lat, lon, d) => Math.abs(p[0] - lat) < d && Math.abs(p[1] - lon) < d;
assert.ok(near(by("hiroshima").site, 34.3947, 132.4547, 0.0005), "Hiroshima hypocenter");
assert.ok(near(by("nagasaki").site, 32.7737, 129.8633, 0.0005), "Nagasaki hypocenter");
assert.strictEqual(by("hiroshima").sim.kt, 15, "Little Boy 15 kt");
assert.strictEqual(by("nagasaki").sim.kt, 21, "Fat Man 21 kt");
assert.strictEqual(by("hiroshima").sim.realHeightM, 600);
assert.strictEqual(by("nagasaki").sim.realHeightM, 503);
assert.ok(by("hiroshima").date.includes("August 6, 1945") && by("hiroshima").date.includes("8:15 AM"), "Hiroshima date");
assert.ok(by("nagasaki").date.includes("August 9, 1945") && by("nagasaki").date.includes("11:02 AM"), "Nagasaki date");
assert.ok(by("hiroshima").delivery.includes("Enola Gay") && by("hiroshima").delivery.includes("Tibbets"), "Enola Gay");
assert.ok(by("nagasaki").delivery.includes("Bockscar") && by("nagasaki").delivery.includes("Sweeney") && by("nagasaki").delivery.includes("Kokura"), "Bockscar");
assert.ok(by("nagasaki").outcome.includes("September 2, 1945"), "surrender");
assert.ok(!/https?:/i.test(src.replace(/^\/\*[\s\S]*?\*\//, "")), "no links in the file body");

// Locked nuke math is untouched: same equations section and the same rings at the historical yields.
const mathPart = er.slice(0, er.indexOf("  function formatRadiusMiKm("));
assert.strictEqual(crypto.createHash("sha256").update(mathPart).digest("hex"), "2cb27bf4b107939d1f90db616c1dbebf6d4d8340b6016d7cfef6b6da8fce52a1", "nuke equations unchanged");
assert.strictEqual(Math.round(E.optimumHeightFeet(15, 5)), 2320, "15 kt optimum height");
assert.strictEqual(Math.round(E.optimumHeightFeet(21, 5)), 2595, "21 kt optimum height");
assert.strictEqual(E.blastMiles(15, 5, true).toFixed(4), "1.0665", "15 kt 5 psi");
assert.strictEqual(E.blastMiles(21, 5, true).toFixed(4), "1.1930", "21 kt 5 psi");
assert.ok(!src.includes("blastMiles(") && !src.includes("CEX") && !src.includes("thermalSlantMiles"), "history file does no blast math");

// Wiring: shared picker, info card, photo strip, launch through the simulator's own API.
assert.ok(src.includes('prefix: "nh-hist"') && src.includes("GsaSimUI.dropdown"), "shared picker");
assert.ok(src.includes("Historical Event Info") && src.includes('id="nh-hist"'), "info card");
assert.ok(src.includes("C.historyPhotosHtml(h.photos, h.name)"), "shared photo strip and lightbox");
assert.ok(src.includes("e.setGroundZero(h.site[1], h.site[0])") && src.includes("e.setInputs(h.sim.kt, 1, h.sim.burst)") && src.includes("e.submit()"), "launch via the simulator");
assert.ok(src.includes("camera.flyTo"), "flies to the hypocenter");
assert.ok(src.includes("data-nh-replay"), "replay");
assert.ok(src.includes('{ id: "custom", name: "None"'), "Custom first");
assert.ok(css.includes(".nh-hist .nh-facts") && css.includes(".nh-replay"), "card styles");
assert.ok(hz.includes("#effects-hud .nh-wrap:has(.hz-drop.is-open)"), "dropdown layering");
assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(css), "sim-common.css leaves picker z-index alone");

// Load order and cache busting.
const iE = html.indexOf('<script src="/effects-radius.js?v=');
const iU = html.indexOf('<script src="/sim-ui.js?v=');
const iC = html.indexOf('<script src="/sim-common.js?v=');
const iN = html.search(/<script src="\/nuke-history\.js\?v=20261212(n[dhm]|ud)[0-9]+"><\/script>/);
assert.ok(iE > 0 && iU > 0 && iC > 0 && iN > iC && iN > iE && iN > iU, "load order");
// Later pushes may bump hazard-sim.css and the splash cache again; any newer version is fine.
assert.ok(/\/sim-common\.css\?v=2026\d{4}[a-z0-9]+"/.test(html) && /\/hazard-sim\.css\?v=2026\d{4}[a-z0-9]+"/.test(html) && !html.includes('/hazard-sim.css?v=20261212dz1"'), "css versions");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw) && !sw.includes('"gs-splash-20261212ac1"'), "sw cache");
console.log("nuke history checks passed (" + H.list.length + " detonations, " + photos + " photos, " + Math.round(bytes / 1024) + " KB)");


// B-29 flyover assets: real files, GIF plays once for its full 12,010 ms, MP3 is a real MP3.
{
  const gif = fs.readFileSync(path.join(G, "images/nuke-b29-flyover.gif"));
  const mp3 = fs.readFileSync(path.join(G, "sounds/nuke-b29-engine.mp3"));
  assert.strictEqual(gif.toString("ascii", 0, 6), "GIF89a", "B-29 GIF header");
  assert.strictEqual(gif.readUInt16LE(6), 640, "GIF width");
  assert.strictEqual(gif.readUInt16LE(8), 362, "GIF height");
  // Sum the per-frame delays from the graphic control extensions (units of 10 ms).
  let total = 0, frames = 0;
  for (let i = 0; i < gif.length - 7; i += 1) {
    if (gif[i] === 0x21 && gif[i + 1] === 0xf9 && gif[i + 2] === 4) { total += gif.readUInt16LE(i + 4) * 10; frames += 1; }
  }
  assert.strictEqual(frames, 96, "GIF frame count");
  assert.strictEqual(total, 12010, "GIF total duration in ms");
  assert.ok(mp3.length > 100000 && (mp3.toString("ascii", 0, 3) === "ID3" || (mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0)), "MP3 header");
  assert.ok(src.includes("ms: 12010"), "flyover timed to the GIF's full duration");
  assert.ok(src.includes('gif: "images/nuke-b29-flyover.gif"') && src.includes('mp3: "sounds/nuke-b29-engine.mp3"'), "asset paths");
  assert.ok(!/loop\s*=\s*true/.test(src), "engine sound never loops");
  // Missile delivery (ICBM + SLBM): 640x360, 26 frames, 1040 ms; its sound is a real MP3 of about 1045 ms.
  const ig = fs.readFileSync(path.join(G, "images/nuke-icbm-delivery.gif"));
  const im = fs.readFileSync(path.join(G, "sounds/nuke-icbm-delivery.mp3"));
  assert.strictEqual(ig.toString("ascii", 0, 6), "GIF89a", "ICBM GIF header");
  assert.strictEqual(ig.readUInt16LE(6), 640, "ICBM GIF width");
  assert.strictEqual(ig.readUInt16LE(8), 360, "ICBM GIF height");
  let it = 0, ifr = 0;
  for (let i = 0; i < ig.length - 7; i += 1) {
    if (ig[i] === 0x21 && ig[i + 1] === 0xf9 && ig[i + 2] === 4) { it += ig.readUInt16LE(i + 4) * 10; ifr += 1; }
  }
  assert.strictEqual(ifr, 26, "ICBM GIF frame count");
  assert.strictEqual(it, 1040, "ICBM GIF total duration in ms");
  assert.ok(im.length > 10000 && (im.toString("ascii", 0, 3) === "ID3" || (im[0] === 0xff && (im[1] & 0xe0) === 0xe0)), "ICBM MP3 header");
  assert.ok(src.includes('icbm: { gif: "images/nuke-icbm-delivery.gif", mp3: "sounds/nuke-icbm-delivery.mp3", ms: 1040, w: 640, h: 360') && src.includes('gif: "images/nuke-icbm-delivery.gif"') && src.includes('mp3: "sounds/nuke-icbm-delivery.mp3"'), "ICBM timed to its GIF and its asset paths");
  // Six aircraft: 640x360 top-down 56-frame GIFs of 2250 ms each, with a 2.25 s clip of its own sound, 128 kbps stereo.
  const AIR = { f16: [640, 360], mirage2000: [640, 360], b52: [640, 360], b2: [640, 360], b36: [640, 360], tu95: [640, 360] };
  for (const [k, [w, h]] of Object.entries(AIR)) {
    const g = fs.readFileSync(path.join(G, "images/nuke-" + k + "-delivery.gif"));
    const m = fs.readFileSync(path.join(G, "sounds/nuke-" + k + "-delivery.mp3"));
    assert.strictEqual(g.toString("ascii", 0, 6), "GIF89a", k + " GIF header");
    assert.strictEqual(g.readUInt16LE(6), w, k + " GIF width"); assert.strictEqual(g.readUInt16LE(8), h, k + " GIF height");
    let tot = 0, fr = 0;
    for (let i = 0; i < g.length - 7; i += 1) {
      if (g[i] === 0x21 && g[i + 1] === 0xf9 && g[i + 2] === 4) { tot += g.readUInt16LE(i + 4) * 10; fr += 1; }
    }
    assert.strictEqual(fr, 56, k + " GIF frames"); assert.strictEqual(tot, 2250, k + " GIF duration in ms");
    assert.ok(m.toString("ascii", 0, 3) === "ID3" || (m[0] === 0xff && (m[1] & 0xe0) === 0xe0), k + " MP3 header");
    const secs = m.length * 8 / 128000;
    assert.ok(secs > 2.2 && secs < 2.6 && m.length < 60000, k + " MP3 is a trimmed ~2.25 s clip (" + secs.toFixed(2) + " s, " + m.length + " B)");
    assert.ok(src.includes(k + ': { gif: "images/nuke-' + k + '-delivery.gif", mp3: "sounds/nuke-' + k + '-delivery.mp3", ms: 2250, w: ' + w + ', h: ' + h), k + " DELIVERY entry matches the files");
  }
  // Every delivery weapon is a real option in the weapon list, with the yield the page ships.
  for (const w of ["little-boy", "fat-man", "w87", "w78", "topol", "w59", "df4", "df5", "w53", "b61-mod3", "pakistan", "india", "tn8081", "w80", "b61-mod7", "b83", "ivy-king", "tsar-tested", "tsar-designed", "w76", "w88", "r12"]) {
    assert.ok(html.includes('<option value="' + w + '" data-amount="'), "weapon option " + w);
  }
  assert.ok(!src.includes('"davy-crockett": "') && !src.includes('"castle-bravo": "') && !src.includes('"w39": "'), "other weapons have no delivery system");
  const animatedWeapons = {};
  /var WEAPON_DELIVERY = \{([\s\S]*?)\};/.exec(src)[1].replace(/"?([\w-]+)"?:\s*"(\w+)"/g, (_, id, sys) => { animatedWeapons[id] = sys; return _; });
  assert.deepStrictEqual(Object.keys(animatedWeapons).filter((k) => animatedWeapons[k] === "icbm").sort(), ["df4", "df5", "r12", "topol", "w53", "w59", "w76", "w78", "w87", "w88"], "every ICBM, SLBM and MRBM uses the missile delivery");
}

// Regression + flyover: Hiroshima -> Nagasaki -> Hiroshima with a virtual clock and a fake page.
{
  const mkEl = (tag) => ({ tagName: tag.toUpperCase(), id: "", hidden: false, children: [], attrs: {}, handlers: {}, value: "", parentNode: null, style: {}, scrollTop: 0, onload: null, onerror: null,
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    addEventListener(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c) { c.parentNode = this; this.children.push(c); return c; },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; },
    querySelector() { return null; }, closest() { return null; } });
  const els = {};
  for (const id of ["effects-hud", "effects-calc", "effects-weapon", "effects-yield", "effects-unit", "effects-burst", "effects-presets", "effects-results", "effects-impact"]) els[id] = mkEl("div");
  els["effects-calc"].parentNode = els["effects-hud"];
  const opt = (value, amount, unit) => ({ value, getAttribute: (k) => (k === "data-amount" ? amount : k === "data-unit" ? unit : null) });
  els["effects-weapon"].options = [opt("", null, null), opt("little-boy", "15", "1"), opt("fat-man", "20", "1"), opt("w76", "100", "1"), opt("w87", "300", "1"), opt("w78", "350", "1"), opt("topol", "800", "1"), opt("w59", "1", "1000"), opt("df4", "3.3", "1000"), opt("df5", "5", "1000"), opt("w53", "9", "1000"), opt("castle-bravo", "15", "1000"), opt("b61-mod3", "300", "0.001"), opt("pakistan", "45", "1"), opt("india", "60", "1"), opt("tn8081", "300", "1"), opt("w80", "150", "1"), opt("b61-mod7", "340", "1"), opt("b83", "1.2", "1000"), opt("ivy-king", "500", "1"), opt("tsar-tested", "50", "1000"), opt("tsar-designed", "100", "1000"), opt("davy-crockett", "20", "0.001"), opt("w88", "455", "1"), opt("r12", "2.42", "1000")];
  els["effects-weapon"].selectedIndex = 0;
  els["effects-yield"].value = "15"; els["effects-unit"].value = "1";
  const body = mkEl("body");
  const docHandlers = {};
  const doc = { readyState: "complete", body, getElementById: (id) => els[id] || null,
    createElement: (t) => { const el = mkEl(t); if (t === "div") Object.defineProperty(el, "innerHTML", { set(v) { this._html = v; for (const m of String(v).matchAll(/id="([^"]+)"/g)) { els[m[1]] = mkEl("div"); els[m[1]].id = m[1]; } }, get() { return this._html || ""; } }); return el; },
    addEventListener: (t, f) => { (docHandlers[t] = docHandlers[t] || []).push(f); } };
  // Virtual clock.
  let now = 0, nextId = 1; const timers = new Map();
  const setT = (fn, ms) => { const id = nextId++; timers.set(id, { at: now + (ms || 0), fn, every: 0 }); return id; };
  const setI = (fn, ms) => { const id = nextId++; timers.set(id, { at: now + ms, fn, every: ms }); return id; };
  const clr = (id) => { timers.delete(id); };
  const advance = async (ms) => {
    const end = now + ms;
    const tick = async () => { for (let k = 0; k < 20; k += 1) await Promise.resolve(); };
    for (;;) {
      await tick();
      let best = null, bid = 0;
      for (const [id, t] of timers) if (t.at <= end && (!best || t.at < best.at)) { best = t; bid = id; }
      if (!best) break;
      now = Math.max(now, best.at);
      if (best.every) best.at += best.every; else timers.delete(bid);
      best.fn();
    }
    now = end;
    await tick();
  };
  // Fake audio: records plays, pauses and resets.
  const audios = [];
  class FakeAudio { constructor(src) { this.src = src; this.paused = true; this.currentTime = 0; this.plays = 0; this.stops = 0; audios.push(this); }
    play() { this.paused = false; this.plays += 1; return Promise.resolve(); }
    pause() { if (!this.paused) this.stops += 1; this.paused = true; } }
  let muted = false, active = true;
  const REAL_ALARM = { real: true, error: false };
  const sounds = { alarm: REAL_ALARM, blast: null };
  const sim = { gz: null, kt: null, burst: null, blasts: [], clears: 0, submits: [], sirenSkipped: [] };
  const log = [];
  const win = { setTimeout: setT, clearTimeout: clr, setInterval: setI, clearInterval: clr, document: doc, innerWidth: 1440, addEventListener() {}, MutationObserver: null,
    Audio: FakeAudio, fetch: () => Promise.resolve({ ok: true, blob: () => Promise.resolve({ size: 1 }) }),
    URL: { createObjectURL: () => "blob:gif" + (nextId++), revokeObjectURL() {} },
    GsaSimUI: { dropdown: () => ({ render() {} }) }, GsaSimCommon: null };
  win.window = win;
  win.GsaEffectsRadius = {
    optimumHeightFeet: () => 2000,
    isLaunching: () => false, cancelLaunch() {}, isMuted: () => muted, isActive: () => active,
    clear() { sim.clears += 1; sim.blasts = []; sim.gz = null; log.push("clear"); },
    setGroundZero(lon, lat) { sim.gz = { lon, lat }; },
    setInputs(a, u, b) { sim.kt = a; sim.burst = b; },
    getSounds: () => sounds,
    submit() { sim.blasts.push({ gz: sim.gz, kt: sim.kt }); sim.submits.push([sim.gz.lat, sim.gz.lon, sim.kt, sim.burst]); sim.sirenSkipped.push(sounds.alarm !== REAL_ALARM && sounds.alarm.error === true && sounds.alarm.networkState === 3); log.push("launch"); return true; },
    getGroundZero: () => sim.gz, getBlasts: () => sim.blasts,
  };
  let flyDone = null;
  win.GsaInfra = { viewer: () => ({ camera: { transform: {}, flyTo: (o) => { flyDone = o.complete; }, lookAtTransform() {} } }) };
  win.Cesium = { Matrix4: { IDENTITY: {}, equals: () => true }, Rectangle: { fromDegrees: (...a) => a } };
  require("vm").createContext(win);
  require("vm").runInContext(src, win);
  const docEvent = (type, ev) => { for (const f of docHandlers[type] || []) f(ev); };
  const docClick = (tag) => docEvent("click", { target: { tagName: tag } });
  const finishFly = async () => { const d = flyDone; flyDone = null; if (d) d(); await advance(1); };
  const gifImg = () => body.children.find((c) => /^nh-delivery /.test(c.className)) || null;
  const gifLoaded = async () => { const i = gifImg(); assert.ok(i, "B-29 GIF is on the page"); i.onload(); await advance(1); };
  const NH = win.GsaNukeHistory;
  const playing = () => audios.filter((a) => !a.paused).length;
  (async () => {
    // --- Hiroshima: fly, then the B-29 over the target with engine sound, then the blast.
    NH.apply("hiroshima"); await finishFly();
    assert.strictEqual(NH.current().id, "hiroshima");
    assert.strictEqual(sim.blasts.length, 0, "no blast during the flyover");
    assert.ok(gifImg() && NH.flyover.active(), "B-29 GIF shown after the fly-to");
    assert.deepStrictEqual([sim.gz.lat, sim.gz.lon], [34.3947, 132.4547], "aimed at the hypocenter");
    await gifLoaded();
    assert.strictEqual(playing(), 1, "engine sound plays with the GIF");
    assert.ok(/nuke-b29-engine\.mp3/.test(audios[audios.length - 1].src), "engine file");
    await advance(12000);
    assert.ok(gifImg() && playing() === 1 && sim.blasts.length === 0, "still flying 10 ms before the GIF ends");
    await advance(15);
    assert.strictEqual(gifImg(), null, "GIF removed when it ends");
    assert.strictEqual(playing(), 0, "engine sound stopped when the GIF ends");
    assert.strictEqual(audios[audios.length - 1].currentTime, 0, "engine sound reset");
    assert.deepStrictEqual(sim.submits[0], [34.3947, 132.4547, 15, "air"], "Hiroshima 15 kt airburst launches right after");
    assert.strictEqual(sim.sirenSkipped[0], true, "Hiroshima: siren skipped, the blast sound fires as the B-29 ends");
    assert.strictEqual(sounds.alarm, REAL_ALARM, "the real siren is put back for other weapons");
    assert.deepStrictEqual(log.slice(-1), ["launch"]);
    assert.ok(!NH.flyover.active());
    // A map-panel click right after must keep historical mode.
    docClick("BUTTON"); await advance(5);
    assert.strictEqual(NH.current().id, "hiroshima");

    // --- Switch to Nagasaki mid-flyover cancels the first flyover cleanly, then runs its own.
    NH.apply("hiroshima"); await finishFly(); await gifLoaded();
    assert.strictEqual(playing(), 1);
    NH.apply("nagasaki"); docClick("BUTTON");
    assert.strictEqual(gifImg(), null, "switching removes the old GIF");
    assert.strictEqual(playing(), 0, "switching stops the old engine sound");
    assert.strictEqual(NH.flyover.active(), false);
    await advance(30000);
    assert.strictEqual(sim.submits.length, 1, "the cancelled flyover never launches a blast");
    await finishFly(); await gifLoaded();
    assert.ok(NH.current() && NH.current().id === "nagasaki", "Hiroshima -> Nagasaki stays historical");
    assert.deepStrictEqual([sim.gz.lat, sim.gz.lon], [32.7737, 129.8633], "Nagasaki aimed");
    assert.strictEqual(playing(), 1);
    await advance(12011);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "engine stopped before the blast");
    assert.deepStrictEqual(sim.submits[1], [32.7737, 129.8633, 21, "air"], "Nagasaki 21 kt airburst");
    assert.strictEqual(sim.blasts.length, 1, "one blast on the map");

    // --- Nagasaki -> Hiroshima (old blast cleared).
    const c0 = sim.clears;
    NH.apply("hiroshima"); docClick("BUTTON"); await finishFly(); await gifLoaded();
    assert.ok(sim.clears > c0 && sim.blasts.length === 0, "previous blast cleared before the flyover");
    assert.ok(NH.current() && NH.current().id === "hiroshima", "Nagasaki -> Hiroshima stays historical");
    await advance(12011);
    assert.deepStrictEqual(sim.submits[2], [34.3947, 132.4547, 15, "air"]);
    assert.strictEqual(sim.blasts.length, 1);
    assert.strictEqual(playing(), 0);

    // --- Clear mid-flyover.
    NH.apply("nagasaki"); await finishFly(); await gifLoaded();
    assert.strictEqual(playing(), 1);
    win.GsaEffectsRadius.clear(); await advance(250);
    assert.strictEqual(gifImg(), null, "Clear removes the GIF"); assert.strictEqual(playing(), 0, "Clear stops the engine");
    const n = sim.submits.length; await advance(20000);
    assert.strictEqual(sim.submits.length, n, "Clear: no blast afterwards");

    // --- Closing the simulator mid-flyover.
    NH.apply("hiroshima"); await finishFly(); await gifLoaded();
    active = false; await advance(250);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "closing the simulator stops the engine");
    active = true; await advance(20000);
    assert.strictEqual(sim.submits.length, n, "closed: no blast afterwards");

    // --- Switching to Custom (editing the yield) mid-flyover.
    NH.apply("nagasaki"); await finishFly(); await gifLoaded();
    for (const f of els["effects-yield"].handlers.input || []) f();
    assert.strictEqual(NH.current(), null, "editing leaves historical mode");
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "Custom stops the engine");
    await advance(20000);
    assert.strictEqual(sim.submits.length, n, "Custom: no historical blast");

    // --- Muted: GIF plays, no engine sound.
    muted = true; const a0 = audios.length;
    NH.apply("hiroshima"); await finishFly(); await gifLoaded();
    assert.strictEqual(playing(), 0, "muted: no engine sound"); assert.ok(gifImg(), "muted: GIF still plays");
    await advance(12011);
    assert.strictEqual(sim.submits.length, n + 1, "muted: blast follows");
    muted = false;

    // --- GIF that never loads is skipped after 8 s straight to the blast.
    NH.apply("nagasaki"); await finishFly();
    assert.ok(gifImg()); await advance(8001);
    assert.strictEqual(gifImg(), null); assert.strictEqual(sim.submits.length, n + 2, "unloaded GIF: straight to the blast");
    assert.strictEqual(playing(), 0);

    // --- Escape skips the flyover; the blast still follows and the sound stops.
    NH.apply("hiroshima"); await finishFly(); await gifLoaded();
    docEvent("keydown", { key: "Escape" }); await advance(1);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0); assert.strictEqual(sim.submits.length, n + 3, "Escape: straight to the blast");

    // --- Little Boy / Fat Man from the normal weapon list, detonated on any map target.
    const submitEv = () => { const ev = { target: { id: "effects-calc" }, prevented: false, preventDefault() { this.prevented = true; }, stopImmediatePropagation() {} }; docEvent("submit", ev); return ev; };
    const setWeapon = (i, yieldVal, unit) => { els["effects-weapon"].selectedIndex = i; els["effects-yield"].value = yieldVal; els["effects-unit"].value = unit || "1"; };
    const subs0 = () => sim.submits.length;
    sim.gz = { lat: 40.0, lon: -100.0 };
    // No weapon / other weapons: straight through, untouched.
    setWeapon(0, "15"); let ev = submitEv();
    assert.ok(!ev.prevented && !NH.flyover.active(), "no weapon: not intercepted");
    setWeapon(11, "15", "1000"); ev = submitEv();
    assert.ok(!ev.prevented && !NH.flyover.active(), "Castle Bravo: not intercepted");
    assert.strictEqual(sim.sirenSkipped.length, subs0(), "other weapons never touch the siren (their own submit is not routed through the flyover)");
    // Little Boy at a custom target.
    setWeapon(1, "15"); assert.strictEqual(NH.flyover.bombSelected(), true);
    let before = subs0();
    ev = submitEv();
    assert.ok(ev.prevented && NH.flyover.active(), "Little Boy launch is held for the B-29");
    await advance(1); await gifLoaded();
    assert.strictEqual(playing(), 1, "engine sound plays for Little Boy");
    assert.strictEqual(subs0(), before, "no blast during the flyover");
    await advance(12011);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "engine stops when the GIF ends");
    assert.strictEqual(subs0(), before + 1, "then the normal launch runs");
    assert.deepStrictEqual(sim.submits[before].slice(0, 2), [40.0, -100.0], "at the tapped target");
    assert.strictEqual(sim.sirenSkipped[before], true, "custom Little Boy: siren skipped");
    assert.strictEqual(sounds.alarm, REAL_ALARM, "siren restored after the launch");
    // Fat Man, then press Launch again mid-flyover: restarts, one engine, one blast.
    setWeapon(2, "20"); before = subs0();
    submitEv(); await advance(1); await gifLoaded();
    await advance(3000); submitEv(); await advance(1); await gifLoaded();
    assert.strictEqual(playing(), 1, "a second Launch restarts with one engine sound");
    assert.strictEqual(body.children.filter((c) => /^nh-delivery /.test(c.className)).length, 1, "one GIF only");
    await advance(12011);
    assert.strictEqual(subs0(), before + 1, "one blast after the restarted flyover"); assert.strictEqual(playing(), 0);
    assert.strictEqual(sim.sirenSkipped[before], true, "Fat Man: siren skipped");
    // Clear mid-flyover.
    before = subs0(); submitEv(); await advance(1); await gifLoaded();
    win.GsaEffectsRadius.clear(); await advance(250);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "Clear stops the engine (Fat Man)");
    await advance(20000); assert.strictEqual(subs0(), before, "Clear: no blast");
    // Changing the weapon mid-flyover.
    sim.gz = { lat: 40.0, lon: -100.0 }; setWeapon(1, "15"); submitEv(); await advance(1); await gifLoaded();
    for (const f of els["effects-weapon"].handlers.change || []) f();
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "switching weapon stops the engine");
    await advance(20000); assert.strictEqual(subs0(), before, "switched: no blast");
    // Moving ground zero mid-flyover cancels it; closing the simulator too.
    setWeapon(1, "15"); submitEv(); await advance(1); await gifLoaded();
    sim.gz = { lat: 41.0, lon: -101.0 }; await advance(250);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "new ground zero cancels the flyover");
    sim.gz = { lat: 40.0, lon: -100.0 }; submitEv(); await advance(1); await gifLoaded();
    active = false; await advance(250); active = true;
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "closing stops the engine");
    // Yield edited after picking the bomb: ordinary launch, no flyover.
    els["effects-yield"].value = "16"; ev = submitEv();
    assert.ok(!ev.prevented, "edited yield is a normal launch");
    // Historical preset then Little Boy: the preset's own launch is not double-held.
    setWeapon(1, "15");
    assert.strictEqual(subs0(), before);

    // --- Missile delivery: the seven ICBM warheads, the two SLBM warheads (W76, W88) and the MRBM (R-12), anywhere on the map. Same sequence and rules.
    const W = { w87: [4, "300", "1"], w78: [5, "350", "1"], topol: [6, "800", "1"], w59: [7, "1", "1000"], df4: [8, "3.3", "1000"], df5: [9, "5", "1000"], w53: [10, "9", "1000"], w76: [3, "100", "1"], w88: [23, "455", "1"], r12: [24, "2.42", "1000"] };
    const lastAudio = () => audios[audios.length - 1];
    for (const [name, [idx, yv, un]] of Object.entries(W)) {
      sim.gz = { lat: 51.0, lon: 10.0 }; setWeapon(idx, yv, un);
      assert.strictEqual(NH.flyover.selectedDelivery(), "icbm", name + " uses the ICBM delivery");
      before = subs0(); ev = submitEv();
      assert.ok(ev.prevented && NH.flyover.active(), name + " launch is held for the ICBM");
      await advance(1); await gifLoaded();
      assert.strictEqual(gifImg().className, "nh-delivery nh-delivery-icbm", name + " ICBM GIF");
      assert.ok(/nuke-icbm-delivery\.mp3/.test(lastAudio().src) && !lastAudio().paused, name + " ICBM sound plays");
      assert.strictEqual(playing(), 1, name + " only the ICBM sound");
      assert.strictEqual(subs0(), before, name + " no blast during the ICBM animation");
      await advance(1030);
      assert.ok(gifImg() && playing() === 1 && subs0() === before, name + " still on 10 ms before the GIF ends");
      await advance(15);
      assert.strictEqual(gifImg(), null, name + " GIF removed at 1040 ms");
      assert.strictEqual(playing(), 0, name + " ICBM sound stopped"); assert.strictEqual(lastAudio().currentTime, 0);
      assert.strictEqual(subs0(), before + 1, name + " detonation right away");
      assert.strictEqual(sim.sirenSkipped[before], true, name + " siren skipped");
      assert.deepStrictEqual(sim.submits[before].slice(0, 2), [51.0, 10.0], name + " at the target");
    }
    assert.strictEqual(sounds.alarm, REAL_ALARM, "siren restored after the ICBM launches");
    // ICBM cancel paths: Clear, weapon switch, new detonation, closing.
    sim.gz = { lat: 51.0, lon: 10.0 }; setWeapon(4, "300"); before = subs0();
    submitEv(); await advance(1); await gifLoaded(); win.GsaEffectsRadius.clear(); await advance(250);
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "Clear stops the ICBM sound");
    await advance(5000); assert.strictEqual(subs0(), before, "Clear: no ICBM blast");
    sim.gz = { lat: 51.0, lon: 10.0 }; setWeapon(4, "300"); submitEv(); await advance(1); await gifLoaded();
    setWeapon(2, "20"); for (const f of els["effects-weapon"].handlers.change || []) f();
    assert.strictEqual(gifImg(), null); assert.strictEqual(playing(), 0, "switching weapon stops the ICBM sound");
    await advance(5000); assert.strictEqual(subs0(), before, "switched: no blast");
    sim.gz = { lat: 51.0, lon: 10.0 }; setWeapon(4, "300"); submitEv(); await advance(1); await gifLoaded();
    await advance(1000); sim.gz = { lat: 52.0, lon: 11.0 }; submitEv(); await advance(1); await gifLoaded();
    assert.strictEqual(playing(), 1, "new detonation restarts with one ICBM sound");
    assert.strictEqual(body.children.filter((c) => /^nh-delivery /.test(c.className)).length, 1, "one GIF only");
    await advance(1055); assert.strictEqual(subs0(), before + 1, "one blast for the restarted ICBM"); assert.strictEqual(playing(), 0);
    // --- Aircraft delivery: ten weapons, six systems, every one on the same rules.
    const AIRW = [
      ["b61-mod3", 12, "300", "0.001", "f16"], ["pakistan", 13, "45", "1", "f16"],
      ["india", 14, "60", "1", "mirage2000"], ["tn8081", 15, "300", "1", "mirage2000"],
      ["w80", 16, "150", "1", "b52"],
      ["b61-mod7", 17, "340", "1", "b2"], ["b83", 18, "1.2", "1000", "b2"],
      ["ivy-king", 19, "500", "1", "b36"],
      ["tsar-tested", 20, "50", "1000", "tu95"], ["tsar-designed", 21, "100", "1000", "tu95"]
    ];
    const WMAP = NH.flyover.weapons, SYS = NH.flyover.systems;
    for (const [name, idx, yv, un, sys] of AIRW) {
      assert.strictEqual(WMAP[name], sys, name + " maps to " + sys);
      sim.gz = { lat: 48.0, lon: 2.0 }; setWeapon(idx, yv, un);
      assert.strictEqual(NH.flyover.selectedDelivery(), sys, name + " delivery system");
      before = subs0(); ev = submitEv();
      assert.ok(ev.prevented && NH.flyover.active(), name + " launch is held for the " + sys);
      await advance(1); await gifLoaded();
      assert.strictEqual(gifImg().className, "nh-delivery nh-delivery-" + sys, name + " GIF");
      assert.ok(lastAudio().src.indexOf("sounds/nuke-" + sys + "-delivery.mp3") === 0 && !lastAudio().paused, name + " plays the " + sys + " sound");
      assert.strictEqual(playing(), 1, name + " only the delivery sound");
      assert.strictEqual(subs0(), before, name + " no blast during the animation");
      await advance(SYS[sys].ms - 10);
      assert.ok(gifImg() && playing() === 1 && subs0() === before, name + " still on 10 ms before the GIF ends");
      await advance(15);
      assert.strictEqual(gifImg(), null, name + " GIF removed when it ends");
      assert.strictEqual(playing(), 0, name + " sound stopped"); assert.strictEqual(lastAudio().currentTime, 0, name + " sound reset");
      assert.strictEqual(subs0(), before + 1, name + " detonation right away");
      assert.strictEqual(sim.sirenSkipped[before], true, name + " siren skipped");
    }
    assert.strictEqual(sounds.alarm, REAL_ALARM, "siren restored after the aircraft launches");
    // Aircraft cancel paths: Clear, weapon switch, moved ground zero, new detonation.
    const airStart = async (idx, yv, un) => { sim.gz = { lat: 48.0, lon: 2.0 }; setWeapon(idx, yv, un); submitEv(); await advance(1); await gifLoaded(); };
    before = subs0();
    await airStart(18, "1.2", "1000"); win.GsaEffectsRadius.clear(); await advance(250);
    assert.ok(gifImg() === null && playing() === 0, "Clear stops the B-2");
    await airStart(20, "50", "1000"); setWeapon(2, "20"); for (const f of els["effects-weapon"].handlers.change || []) f();
    assert.ok(gifImg() === null && playing() === 0, "switching weapon stops the Tu-95");
    await airStart(12, "300", "0.001"); sim.gz = { lat: 49.0, lon: 3.0 }; await advance(250);
    assert.ok(gifImg() === null && playing() === 0, "moving ground zero stops the F-16");
    await airStart(19, "500", "1"); await advance(800); sim.gz = { lat: 48.0, lon: 2.0 }; submitEv(); await advance(1); await gifLoaded();
    assert.strictEqual(playing(), 1, "new detonation restarts with one sound");
    await advance(2265); assert.strictEqual(subs0(), before + 1, "one blast for the restarted B-36"); assert.strictEqual(playing(), 0);
    // Davy Crockett and Castle Bravo have no delivery system: straight through, siren untouched.
    for (const [idx, yv, un] of [[22, "20", "0.001"], [11, "15", "1000"]]) {
      sim.gz = { lat: 48.0, lon: 2.0 }; setWeapon(idx, yv, un);
      assert.strictEqual(NH.flyover.selectedDelivery(), "");
      ev = submitEv(); assert.ok(!ev.prevented && !NH.flyover.active(), "option " + idx + " keeps the siren path");
    }
    // A historical preset in between uses the B-29, not the ICBM.
    NH.apply("nagasaki"); await finishFly(); assert.ok(/nh-delivery-b29/.test(gifImg().className), "historical presets keep the B-29");
    NH.leave(); await advance(250); assert.strictEqual(gifImg(), null);
    // Castle Bravo and Davy Crockett: no delivery animation, siren untouched.
    for (const [idx, yv, un] of [[11, "15", "1000"], [22, "20", "0.001"]]) {
      sim.gz = { lat: 51.0, lon: 10.0 }; setWeapon(idx, yv, un);
      assert.strictEqual(NH.flyover.selectedDelivery(), "", "no delivery system for option " + idx);
      ev = submitEv(); assert.ok(!ev.prevented && !NH.flyover.active(), "option " + idx + " goes straight through");
    }

    // --- A real map tap elsewhere still leaves historical mode.
    sim.gz = { lat: 35.0, lon: 139.0 }; docClick("CANVAS"); await advance(5);
    assert.strictEqual(NH.current(), null, "map tap elsewhere leaves historical mode");
    // Custom launches never touch the flyover.
    assert.strictEqual(NH.flyover.active(), false);
    console.log("nuke history flyover + switch checks passed (Hiroshima -> Nagasaki -> Hiroshima, 12010 ms B-29 GIF, 1040 ms missile GIF x10 ICBM/SLBM/MRBM weapons, 2250 ms aircraft GIFs x10 weapons / 6 systems, sounds stop, siren skipped, cancel paths)");
  })().catch((e) => { console.error(e); process.exit(1); });
}
