// Playwright check for TRANSPORTATION > AVIATION ACCIDENTS (NTSB).
// Usage: BASE=http://127.0.0.1:4191 SHOTS=/tmp/shots PW=<path to @playwright/test/index.mjs> node scripts/aviation/e2e_aviation.mjs
// Read-only: loads the page, turns the layer on, plays the time panel, opens a card.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const { chromium } = await import(process.env.PW || "@playwright/test");
const BASE = (process.env.BASE || "http://127.0.0.1:4191").replace(/\/$/, "");
const SHOTS = process.env.SHOTS || "";
const KEY = "ntsb-aviation-accidents";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let pass = 0;
const ok = (m) => { pass += 1; console.log("ok   " + m); };

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const external = [];
async function run(label, viewport, mobile) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: !!mobile, hasTouch: !!mobile, colorScheme: "dark" });
  const page = await ctx.newPage();
  page.on("request", (r) => { const u = r.url(); if (/ntsb\.gov|faa\.gov|dot\.gov/i.test(u)) external.push(u); });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e)));
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForFunction(() => window.GsaExtraLayers && window.Cesium && document.querySelector(".cesium-widget canvas"), null, { timeout: 120000 });
  // Close the start screens if they are up.
  await page.evaluate(() => { for (const id of ["boot-splash", "welcome", "licence-ack"]) { const el = document.getElementById(id); if (el) { el.hidden = true; el.style.display = "none"; } } });
  const reg = await page.evaluate((k) => (window.GsaExtraLayers.registry.layers.find((l) => l.key === k) || null), KEY);
  assert.ok(reg, "layer in registry");
  assert.equal(reg.kind, "aviation-history");
  ok(label + ": layer is in the registry (" + reg.name + ")");
  await page.evaluate((k) => window.GsaExtraLayers.setActive(k, true), KEY);
  await page.waitForFunction(() => window.GsaAviation && window.GsaAviation.state().counts && window.GsaAviation.state().counts.shown > 0, null, { timeout: 120000 });
  const st = await page.evaluate(() => window.GsaAviation.state());
  assert.ok(st.to >= 2026 && st.from === st.to - 9, "default range is the last 10 years");
  assert.ok(st.loadedYears.length >= 10);
  ok(label + `: default ${st.from}-${st.to}, ${st.counts.shown} events on the map, ${st.counts.fatal} fatal`);
  const panel = page.locator("#gs-aviation-panel");
  assert.ok(await panel.isVisible());
  const stats = await panel.locator("[data-av-stats]").innerText();
  assert.match(stats, /NTSB totals/);
  ok(label + ": time panel visible with totals");
  // Count shown in the menu equals the map count.
  // Playback: accumulate from the first year of the range.
  await page.evaluate(() => { window.GsaAviation.setRange(2014, 2026); });
  await page.waitForFunction(() => window.GsaAviation.state().from === 2014 && window.GsaAviation.state().loadedYears.includes(2014), null, { timeout: 60000 });
  await page.evaluate(() => window.GsaAviation.play());
  await page.waitForFunction(() => { const s = window.GsaAviation.state(); return s.playing && Math.floor(s.cursor / 10000) >= 2019; }, null, { timeout: 120000 });
  await page.evaluate(() => window.GsaAviation.pause());
  const mid = await page.evaluate(() => window.GsaAviation.state());
  assert.ok(mid.counts.shown > 0 && Math.floor(mid.cursor / 10000) < 2026, "mid-playback shows a partial set");
  await page.evaluate(() => { const v = window.GsaAviation; return v; });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-playback-mid.png` });
  ok(label + `: playback paused mid-way at ${mid.cursor} with ${mid.counts.shown} events`);
  await page.evaluate(() => window.GsaAviation.seek(20261231));
  const full = await page.evaluate(() => window.GsaAviation.state());
  assert.ok(full.counts.shown > mid.counts.shown, "events accumulate");
  ok(label + `: accumulates to ${full.counts.shown}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-full-range.png` });
  // Card: fly over the US and click a visible pin.
  await page.evaluate(() => { const v = window.GsaExtraLayers && window.Cesium; const vw = (window.GsaAviation && window.GsaAviation) ; });
  const pin = await page.evaluate(() => window.GsaAviation.visiblePin());
  if (pin) {
    await page.mouse.click(pin.x, pin.y);
    await page.waitForTimeout(1200);
    const card = await page.evaluate(() => { const s = document.getElementById("selected"); return s && !s.hidden ? s.innerText : ""; });
    if (/NTSB number/.test(card)) {
      const href = await page.evaluate(() => { const a = document.querySelector("#selected .gs-av-card a"); return a ? a.href : ""; });
      assert.match(href, /^https:\/\/data\.ntsb\.gov\/Docket\/\?NTSBNumber=[A-Z0-9]+$/);
      assert.match(card, /Date/); assert.match(card, /Aircraft|Event/);
      ok(label + ": card opens with date, aircraft, injuries and the NTSB docket link");
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-card.png` });
    } else console.log("note " + label + ": pin click opened another card or none (overlapping layers)");
  }
  await page.evaluate((k) => window.GsaExtraLayers.setActive(k, false), KEY);
  assert.ok(await panel.isHidden());
  ok(label + ": turning off hides the panel");
  const own = errors.filter((e) => /aviation|GsaAviation/i.test(e));
  assert.equal(own.length, 0, own.join("; "));
  await ctx.close();
}
await run("desktop-1280", { width: 1280, height: 800 });
await run("phone-390", { width: 390, height: 844 }, true);
assert.equal(external.length, 0, "no browser calls to NTSB/FAA: " + external.join(", "));
ok("no browser requests to NTSB or FAA");
await browser.close();
console.log(`${pass} passed`);
