// Every simulator panel keeps its custom / place-on-the-map picker on top and its historical picker second,
// both as the shared GsaSimUI dropdown, with no leftover preset button grids (Will, Dec 12).
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const G = path.join(path.resolve(__dirname, "..", ".."), "globalstatus");
const read = (f) => fs.readFileSync(path.join(G, f), "utf8");

// [file, custom picker marker, historical picker marker]
const ORDER = [
  ["dambreak-sim.js", 'id="db-prepick"', 'id="db-histpick"'],
  ["volcano-sim.js", 'id="vo-drop"', 'id="vo-histpick"'],
  ["earthquake-sim.js", 'id="eq-prepick"', 'id="eq-histpick"'],
  ["hazard-sim.js", 'id="hz-drop-host"', 'id="hz-histpick"'],
  ["hazard-sim.js", 'id="hz-bio-host"', 'id="hz-chistpick"'],
  ["flood-sim.js", 'id="fl-prepick"', 'id="fl-histpick"'],
  ["asteroid-sim.js", 'id="as-drop"', 'id="as-histpick"']
];
ORDER.forEach(([f, custom, hist]) => {
  const s = read(f);
  assert.ok(s.indexOf(custom) > 0 && s.indexOf(hist) > 0, f + " has both pickers");
  assert.ok(s.indexOf(custom) < s.indexOf(hist), f + ": custom picker " + custom + " above historical " + hist);
});
// Nuke: the Weapon picker first, then the historical detonations picker directly under it.
const nh = read("nuke-history.js");
assert.ok(nh.includes('$("nuke-picker-root")') && nh.includes("wpn.parentNode.insertBefore(wrap, wpn.nextSibling)"), "nuke historical picker sits under the Weapon picker");
assert.ok(read("sim-common.css").includes("#effects-calc > .nh-wrap { grid-column: 1 / -1; }"), "nuke historical picker spans the form");
// Earthquake: historical, then future, both under the custom picker.
const eq = read("earthquake-sim.js");
assert.ok(eq.indexOf('id="eq-histpick"') < eq.indexOf('id="eq-futpick"'), "earthquake: historical before future");
// No preset button grids left on the picker panels (button segments for sliders-like options stay).
["data-db-preset", "data-fl-preset", "db-presets", "fl-presets"].forEach((k) => {
  ["dambreak-sim.js", "flood-sim.js", "dambreak-sim.css", "flood-sim.css"].forEach((f) => assert.ok(!read(f).includes(k), f + " has no " + k));
});
// Every custom picker is the shared dropdown.
["dambreak-sim.js", "flood-sim.js", "earthquake-sim.js"].forEach((f) => {
  const s = read(f);
  assert.ok(/prefix: "(db|fl|eq)-pre"/.test(s), f + " custom picker uses GsaSimUI.dropdown");
});
// A historical picker never shows "Custom" when nothing is chosen (that name belongs to the top picker).
["asteroid-sim.js", "dambreak-sim.js", "earthquake-sim.js", "flood-sim.js", "hazard-sim.js", "hurricane-sim.js", "nuke-history.js", "tornado-sim.js", "volcano-sim.js", "wildfire-sim.js"].forEach((f) => {
  const s2 = read(f);
  assert.ok(!/\{ name: "Custom", sub: "(Historical|Choose potential)/.test(s2), f + ": historical picker default label is not Custom");
  assert.ok(s2.includes('{ id: "custom", name: "None"'), f + ": historical picker has a None entry");
});
console.log("ok sim uniform dropdowns");
