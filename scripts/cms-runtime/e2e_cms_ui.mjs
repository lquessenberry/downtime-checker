// Local e2e for the CMS runtime wiring (UI text, hidden lists, names, layers switched off): app served by php -S, CMS export intercepted
// (stage files with an edited UI string + basemap credit). Visit 1 caches, visit 2 adopts.
// Usage: php -S 127.0.0.1:8890 globalstatus/dev-router.php (from globalstatus/), then
//   PW=/path/to/node_modules/playwright/index.mjs node scripts/cms-runtime/e2e_cms_ui.mjs
// Needs network access to the CMS staging export (read-only).
const { chromium } = await import(process.env.PW || "playwright");
const APP = process.env.APP || "http://127.0.0.1:8890/";
const CMS = "https://globalstatus-cms-stage.fly.dev/api/v1/";
const real = async (p) => (await fetch(CMS + p)).json();
const cfg = await real("app-config.json");
const i18n = await real(cfg.files["i18n.en"].path);
i18n.strings.ui["welcome.tile.space.title"] = "SPACE <i>CMS</i>";
i18n.strings.ui["welcome.sim.effects.title"] = "NUKE SIM (CMS)";
i18n.strings.ui["site.title"] = "Global Status (CMS title)";
const rt = await real(cfg.files.runtime.path);
rt.basemaps.find((b) => b.key === "streets").credit = "Esri (via CMS)";
rt.hidden = { streams: ["tippco"], amfm: [], grid: [], layers: ["conflict-military:conflicts"] };
// Rename one live scanner system (runtime.labels.streams), not the hidden one.
const live = (await (await fetch(APP + "api/streams")).json()).points || [];
const renamed = (live.find((p) => p.id && p.id !== "tippco" && /^[a-z0-9-]+$/.test(p.id)) || {}).id;
rt.labels = { streams: renamed ? { [renamed]: "Renamed <b>by CMS</b>" } : {}, grid: {}, amfm: { "tirana-albania": "Tirana <b>CMS</b>" } };
// AM/FM station list edited in Drupal (runtime.stations.amfm).
rt.stations = { amfm: { "tirana-albania": [{ name: "CMS <i>Radio</i> 1", band: "fm" }, { name: "CMS AM", band: "am" }] } };
// Hand-written sidebar names: rename one toggle and one group heading.
const layersX = await real(cfg.files.layers.path);
const airRow = layersX.items.find((l) => l.group === "transportation" && l.legacy_key === "aircraft");
airRow.name = "AIR <b>(CMS)</b>";
// Order from Drupal: aircraft after airports (note stays with airports), transportation group last.
const LOCAL = !process.env.APP;
if (LOCAL) airRow.weight = 2.5;
const delaysRow = layersX.items.find((l) => l.group === "transportation" && l.legacy_key === "delays");
if (LOCAL && delaysRow) delaysRow.weight = -1; // last toggle moves first; the sub-panels after it stay at the end
const groupsX = cfg.files.groups ? await real(cfg.files.groups.path) : { items: [] };
const trRow = groupsX.items.find((g) => g.key === "transportation");
if (trRow) trRow.label = "TRANSPORT (CMS)";
if (trRow && LOCAL) trRow.weight = 1000;
const browser = await chromium.launch({ executablePath: process.env.GS_CHROME || "/usr/bin/google-chrome" });
const ctx = await browser.newContext();
const errors = [];
// The stage page reads the same-origin mirror (/cms/v1/); older builds read the CMS directly.
const seen = [];
const handler = async (route) => {
  const p = route.request().url().split("/v1/").slice(1).join("/v1/");
  seen.push(route.request().url());
  const body = p === cfg.files["i18n.en"].path ? i18n : p === cfg.files.runtime.path ? rt
    : p === cfg.files.layers.path ? layersX : (cfg.files.groups && p === cfg.files.groups.path) ? groupsX : await real(p);
  route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
};
await ctx.route(CMS + "**", handler);
await ctx.route(APP + "cms/v1/**", handler);
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(APP, { waitUntil: "load" });
await page.waitForFunction(() => localStorage.getItem("gs-cms-v1"), null, { timeout: 30000 });
const t1 = await page.title();
const first = await page.locator("[data-welcome-list]").innerText().catch(() => "");
await page.reload({ waitUntil: "load" });
await page.waitForTimeout(3000);
const t2 = await page.title();
const html = await page.locator("[data-welcome-list]").innerHTML().catch(() => "");
const credit = await page.evaluate(() => BASEMAPS.streets.credit);
const out = { t1, t2, firstHasBundled: first.includes("SPACE"), escaped: html.includes("SPACE &lt;i&gt;CMS&lt;/i&gt;"),
  sim: html.includes("NUKE SIM (CMS)"), grid: html.includes("GRID TESTER"), credit, source: await page.evaluate(() => window.GsCms.source), errors };
out.cmsBase = await page.evaluate(() => window.GsCms.base);
// Hidden scanner system (runtime.hidden.streams) is dropped from the live list.
out.streams = await page.evaluate(async () => {
  await loadStreams();
  const all = (await (await fetch("/api/streams")).json()).points.length;
  return { all, shown: state.streamPoints.length, tippco: state.streamPoints.some((p) => p.id === "tippco") };
});
out.renamed = await page.evaluate((id) => {
  const p = state.streamPoints.find((x) => x.id === id);
  return { id, name: p && p.name, html: p ? esc(p.name) : "" };
}, renamed);
out.sidebar = await page.evaluate(() => {
  const b = document.querySelector('#group-transportation [data-layer-toggle="aircraft"] .layer-name');
  const h = document.querySelector('#group-transportation summary > span');
  const hosp = document.querySelector('[data-layer-toggle="hospitals"] .layer-name');
  return { air: b && b.textContent.trim(), swatch: Boolean(b && b.querySelector(".swatch")), bold: Boolean(b && b.querySelector("b")),
    head: h && h.textContent, hosp: hosp && hosp.textContent.trim(), applied: window.GsCms.namesApplied };
});
// Layer switched off in Drupal (runtime.hidden.layers): sidebar + rail toggles gone, never turned on.
out.offLayer = await page.evaluate(() => {
  const before = document.querySelectorAll('[data-layer-toggle="conflicts"]').length;
  window.GsaMap.setLayer("conflicts", true);
  return { buttons: before, hiddenCount: window.GsCms.layersHidden, on: Boolean(state.layers.conflicts),
    group: Boolean(document.querySelector("#group-conflict-military")), otherOn: (window.GsaMap.setLayer("hospitals", true), Boolean(state.layers.hospitals)) };
});
out.order = await page.evaluate(() => {
  const g = document.querySelector("#group-transportation");
  const kids = Array.from(g.children).map((c) => c.getAttribute("data-layer-toggle") || (c.matches("[data-infra-note]") ? "note:" + c.getAttribute("data-infra-note") : c.tagName));
  const groups = Array.from(document.querySelectorAll("details[data-layer-group]")).map((d) => d.getAttribute("data-layer-group"));
  return { applied: window.GsCms.orderApplied, kids: kids.join(","), lastGroup: groups[groups.length - 1], groups: groups.length };
});
out.amfm = await page.evaluate(async () => {
  await loadAmfm();
  const p = state.live.amfm.points.find((x) => x.country === "Albania" && /Tirana/.test(x.name));
  return p ? { name: p.name, stations: p.stations.map((x) => x.name + "|" + x.band).join(","), html: liveHtml({ ...p, kind: "AM FM", layer: "amfm" }) } : null;
});
out.sameOrigin = seen.length > 0 && seen.every((u) => u.startsWith(APP + "cms/v1/"));
console.log(JSON.stringify(out, null, 1));
// ?cms=0: bundled
await page.goto(APP + "?cms=0", { waitUntil: "load" });
await page.waitForTimeout(1500);
console.log("cms=0", await page.title(), (await page.locator("[data-welcome-list]").innerHTML().catch(() => "")).includes("NUKE SIMULATOR"));
await browser.close();
const ok = t1 === "Global Status App" && t2 === "Global Status (CMS title)" && out.escaped && out.sim && out.grid && credit === "Esri (via CMS)" && errors.length === 0
  && out.streams.shown === out.streams.all - 1 && !out.streams.tippco
  && Boolean(renamed) && out.renamed.name === "Renamed <b>by CMS</b>" && out.renamed.html.includes("&lt;b&gt;")
  && out.sidebar.air === "AIR <b>(CMS)</b>" && out.sidebar.swatch && !out.sidebar.bold
  && (LOCAL ? out.order.applied === 2 && out.order.kids === "SUMMARY,delays,P,ships,airports,note:airports,aircraft,tfr,P,DETAILS,DETAILS,DETAILS" && out.order.lastGroup === "transportation"
    : out.order.applied === 0)
  && out.amfm && out.amfm.name === "Tirana <b>CMS</b>" && out.amfm.stations === "CMS <i>Radio</i> 1|fm,CMS AM|am"
  && out.amfm.html.includes("Tirana &lt;b&gt;CMS&lt;/b&gt;") && out.amfm.html.includes("CMS &lt;i&gt;Radio&lt;/i&gt; 1") && !out.amfm.html.includes("<i>")
  && out.offLayer.buttons === 0 && out.offLayer.hiddenCount === 1 && !out.offLayer.on && out.offLayer.otherOn
  && out.sidebar.head === (trRow ? "TRANSPORT (CMS)" : "TRANSPORTATION") && out.sidebar.hosp === "USA HOSPITALS & TRAUMA CENTERS";
console.log(ok ? "E2E PASS" : "E2E FAIL");
process.exit(ok ? 0 : 1);
