/* Node checks: on a phone, Run folds the simulator panel away. Not part of the site. */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const G = path.join(__dirname, "../../globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");

// 1. Behaviour of the shared helper: only the phone breakpoint (800 px) folds the panel.
function load(phone) {
  const queries = [];
  const context = {
    console, setTimeout, clearTimeout, Promise, Math, Number, Object, Array, String,
    document: undefined,
    matchMedia(q) { queries.push(q); return { matches: phone }; }
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(read("sim-common.js"), context);
  return { C: context.GsaSimCommon, queries };
}
function fakeUi() {
  const ui = { go: { handlers: [], addEventListener(t, fn) { if (t === "click") this.handlers.push(fn); } } };
  return ui;
}
[true, false].forEach((phone) => {
  const { C, queries } = load(phone);
  assert.strictEqual(typeof C.collapseOnRun, "function", "collapseOnRun exported");
  const ui = fakeUi();
  let folded = 0;
  C.collapseOnRun(ui, () => { folded += 1; });
  assert.strictEqual(ui.go.handlers.length, 1, "one click handler on Run");
  assert.strictEqual(folded, 0, "nothing happens before the click");
  ui.go.handlers[0]();
  assert.strictEqual(folded, phone ? 1 : 0, phone ? "phone: Run folds the panel" : "desktop: Run keeps the panel open");
  assert.ok(queries.every((q) => q === "(max-width: 800px)"), "uses the site's phone breakpoint");
  assert.strictEqual(C.isPhone(), phone);
});
{
  const { C } = load(true);
  C.collapseOnRun(null, () => {});
  C.collapseOnRun({}, () => {});
  C.collapseOnRun(fakeUi(), null);
}

// 2. Every simulator that runs from a Run button folds the panel on phones, and only folds.
const folds = {
  "asteroid-sim.js": "as", "flood-sim.js": "fl", "wildfire-sim.js": "wf",
  "hurricane-sim.js": "hu", "volcano-sim.js": "vo", "dambreak-sim.js": "db", "earthquake-sim.js": "eq"
};
Object.keys(folds).forEach((f) => {
  const src = read(f);
  const run = 'ui.go.addEventListener("click", runAtAim);';
  const fold = "root.GsaSimCommon.collapseOnRun(ui, function () { st.hudClosed = true; renderHud(); });";
  const i = src.indexOf(run);
  assert.ok(i > 0, f + ": Run handler");
  assert.ok(src.indexOf(fold) > i, f + ": fold registered after the run handler");
  // Folding must not stop the run or lift the picture (the x button does that).
  const foldLine = fold;
  assert.ok(!/FX\.hidden = true|fxClear\(\)|st\.playing = false/.test(foldLine), f + ": fold keeps the run going");
  assert.ok(/ui\.reopen\.hidden = !st\.on \|\| !st\.hudClosed;/.test(src), f + ": reopen icon follows the panel");
  assert.ok(/ui\.reopen\.addEventListener\("click"/.test(src), f + ": reopen icon reopens");
});

const tn = read("tornado-sim.js");
assert.ok(/\$\("tn-go"\)\.addEventListener\("click", function \(\) \{\s*runAtAim\(\);[\s\S]{0,200}if \(isPhone\(\) && st\.run\) \{ st\.hudClosed = true; renderHud\(\); \}/.test(tn), "tornado folds on a phone");
assert.ok(/reopen\.addEventListener\("click", function \(\) \{ st\.hudClosed = false; hideCard\(\); renderHud\(\); \}\);/.test(tn), "tornado reopen");

const hz = read("hazard-sim.js");
assert.ok(/var ran = runAtAim\(\);[\s\S]{0,200}if \(ran && isPhone\(\)\) \{ st\.hudClosed = true; st\.runFold = true; renderHud\(\); \}/.test(hz), "disease and chemical fold on a phone");
assert.ok(/var liftFx = Boolean\(st\.hudClosed\) && !st\.runFold;/.test(hz), "run fold keeps the spread picture");
assert.ok(/GsaChemBioFx\.setHidden\(liftFx\)/.test(hz) && !/GsaDiseaseFx/.test(hz), "cloud follows liftFx; disease is rings only");
assert.ok(/\$\("hz-close"\)\.addEventListener\("click", function \(\) \{ st\.hudClosed = true; st\.runFold = false;/.test(hz), "x still lifts the picture");
assert.ok(/reopen\.addEventListener\("click", function \(\) \{ st\.hudClosed = false; st\.runFold = false;/.test(hz), "reopen clears the fold");
assert.ok(/function isPhone\(\) \{ return root\.matchMedia && root\.matchMedia\("\(max-width: 800px\)"\)\.matches; \}/.test(hz), "hazard phone breakpoint");
assert.ok(/function isPhone\(\) \{ return root\.matchMedia && root\.matchMedia\("\(max-width: 800px\)"\)\.matches; \}/.test(tn), "tornado phone breakpoint");

// 3. A folded panel really hides: the has-count layout must not override [hidden].
const css = read("sim-common.css");
assert.ok(/\.sim-common-hud\.sim-has-count\[hidden\] \{ display: none; \}/.test(css), "folded panel with a counter stays hidden");

// 4. The Nuke Simulator already folds its settings on Launch; keep it that way.
const er = read("effects-radius.js");
assert.ok(/function startLaunch\(effects\) \{\s*cancelLaunch\(\);\s*var hud = el\("effects-hud"\);\s*if \(hud\) hud\.hidden = true;/.test(er), "nuke folds settings on Launch");
assert.ok(/if \(hudBtn\) hudBtn\.hidden = !\(active && hud && hud\.hidden\);/.test(er), "nuke reopen icon");

// 5. Cache busting: every changed file has a fresh version, and the service worker cache moved.
const html = read("index.html");
const sw = read("sw.js");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
["sim-common.js", "asteroid-sim.js", "flood-sim.js", "wildfire-sim.js", "hurricane-sim.js", "volcano-sim.js", "dambreak-sim.js", "tornado-sim.js", "hazard-sim.js"].forEach((f) => {
  assert.ok(new RegExp('<script src="/' + f.replace(".", "\\.") + '\\?v=[0-9a-z]+"></' + 'script>').test(html), f + " version");
});
assert.ok(/<link rel="stylesheet" href="\/sim-common\.css\?v=[0-9a-z]+" \/>/.test(html), "sim-common.css version");
assert.ok(/1\.128/.test(html), "Cesium 1.128");

console.log("mobile sim auto-close checks passed");
