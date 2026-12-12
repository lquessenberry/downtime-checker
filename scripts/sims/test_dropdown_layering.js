// Checks that an open simulator dropdown paints above the pickers and controls below it
// on every simulator (Will: "The drop down needs to cover up the selections behind it").
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const G = path.join(ROOT, "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");

const css = read("hazard-sim.css");
const ui = read("sim-ui.js");
const html = read("index.html");

// 1. Every simulator picker is the shared .hz-drop built by GsaSimUI (or hazard-sim for Disease / Chem-Bio).
assert.ok(/\.hz-drop \{ position: relative; z-index: 6; margin: 0 0 8px; \}/.test(css), "shared picker base rule");
assert.ok(/wrap\.className = "hz-drop sim-drop";/.test(ui), "shared picker class");
["asteroid-sim.js", "tornado-sim.js", "hurricane-sim.js", "flood-sim.js", "wildfire-sim.js", "volcano-sim.js", "earthquake-sim.js", "hazard-sim.js", "nuke-picker.js"].forEach((f) => {
  const s = read(f);
  assert.ok(/GsaSimUI\.(dropdown|enhanceSelect|timeline)\(/.test(s), f + " uses the shared picker");
});

// 2. An open picker is raised well above the closed pickers (z-index 6).
const openRule = css.match(/\.hz-drop:has\(> \.hz-drop-btn\[aria-expanded="true"\]\),\s*\.hz-drop\.is-open \{ z-index: (\d+); \}/);
assert.ok(openRule, "open picker z-index rule");
assert.ok(Number(openRule[1]) >= 60 && Number(openRule[1]) > 6, "open picker z-index " + openRule[1] + " is above 6");

// 3. Timeline length pickers sit in positioned wrappers; the wrapper holding the open picker is raised too.
const tlRule = css.match(/\.sim-tl-n:has\(\.hz-drop-btn\[aria-expanded="true"\]\),\s*\.sim-tl-u:has\(\.hz-drop-btn\[aria-expanded="true"\]\) \{ z-index: (\d+); \}/);
assert.ok(tlRule && Number(tlRule[1]) >= 60, "timeline wrapper z-index rule");
const uiCss = read("sim-ui.css");
assert.ok(/\.sim-tl-n \{[^}]*position: relative;/.test(uiCss) && /\.sim-tl-u \{[^}]*position: relative;/.test(uiCss), "timeline wrappers positioned");

// 4. The open menu has a fully opaque background.
assert.ok(/\.hz-drop-menu \{[^}]*background: #101820;/.test(css), "menu background opaque");
assert.ok(/\.hz-drop > \.hz-drop-menu \{ background: #101820; opacity: 1; \}/.test(css), "menu stays opaque");

// 5. The shared picker marks itself open, and opening one closes every other open picker.
assert.ok(/wrap\.classList\.toggle\("is-open", state\.open\);/.test(ui), "is-open class follows open state");
assert.ok(/if \(on\) drops\.forEach\(function \(d\) \{ if \(d !== api && d\.isOpen\(\)\) d\.setOpen\(false\); \}\);/.test(ui), "opening one picker closes the others");

// 5b. An open menu is fitted to the bottom edge of its scrolling panel, so nothing below peeks out.
assert.ok(/function fitMenu\(\)/.test(ui) && /menu\.style\.maxHeight = Math\.floor\(avail\) \+ "px";/.test(ui), "open menu fitted to the panel bottom");
assert.ok(!/onGroup/.test(read("earthquake-sim.js")) && !/onGroup/.test(read("hazard-sim.js")), "no tabbed pickers in any simulator");

// 6. No simulator stylesheet overrides the picker stacking with its own z-index.
["sim-common.css", "sim-ui.css", "asteroid-sim.css", "tornado-sim.css", "hurricane-sim.css", "flood-sim.css", "wildfire-sim.css", "volcano-sim.css", "dambreak-sim.css", "nuke-picker.css"].forEach((f) => {
  const s = read(f);
  assert.ok(!/\.(hz-drop|sim-drop)[^{]*\{[^}]*z-index/.test(s), f + " does not override picker z-index");
});

// 7. Cache busting.
const sw = read("sw.js");
assert.ok(/var CACHE = "gs-splash-2026\d{4}[a-z0-9]+";/.test(sw), "sw cache");
assert.ok(/<link rel="stylesheet" href="\/hazard-sim\.css\?v=[0-9a-z]+" \/>/.test(html), "hazard-sim.css version");
assert.ok(/<script src="\/sim-ui\.js\?v=[0-9a-z]+"><\/script>/.test(html), "sim-ui.js version");
assert.ok(/1\.128/.test(html), "Cesium 1.128");

console.log("dropdown layering checks passed");
