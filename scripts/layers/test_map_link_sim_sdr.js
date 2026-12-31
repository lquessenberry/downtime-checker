"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "../..");
const sims = ["disease","chembio","tornado","asteroid","volcano","wildfire","hurricane","flood","dambreak","earthquake"];
const sdr = ["hfspots","repeaters","rfcov"];
const globalHtml = fs.readFileSync(path.join(root, "globalstatus/index.html"), "utf8");

function make(site, initial, late = []) {
  const buttons = new Map();
  const clicks = [];
  const queue = new Map();
  let next = 1;
  const host = { dataset: {} };
  function add(attr, key) {
    const b = {
      pressed: "false",
      getAttribute(name) { return name === "aria-pressed" ? this.pressed : null; },
      click() { this.pressed = this.pressed === "true" ? "false" : "true"; clicks.push(attr + ":" + key); },
    };
    buttons.set("[" + attr + '="' + key + '"]', b);
  }
  for (const k of initial.sims || []) add("data-sim-toggle", k);
  for (const k of initial.sdr || []) add("data-sdr-toggle", k);
  const location = { pathname: "/globe/", search: initial.search || "", hash: "", href: "" };
  const listeners = {};
  const document = {
    readyState: "complete",
    querySelector(sel) {
      for (const part of sel.split(",")) {
        const b = buttons.get(part.trim());
        if (b) return b;
      }
      return null;
    },
    getElementById(id) { return id === "cesium" ? host : null; },
    addEventListener() {},
  };
  const ctx = {
    URLSearchParams, console, document, location,
    history: { state: null, replaceState(_s, _t, url) {
      const u = new URL(url, "https://example.test");
      location.search = u.search;
    } },
  };
  const events = { addEventListener() {} };
  const viewer = {
    camera: {
      positionWC: {}, moveEnd: events,
      cancelFlight() {}, setView() {},
    },
    scene: { canvas: { dataset: {}, addEventListener() {} } },
  };
  ctx.Cesium = {
    Cartographic: { fromCartesian() { return { latitude: 0.1, longitude: 0.1, height: 10000 }; } },
    Math: { toDegrees(v) { return v * 180 / Math.PI; }, toRadians(v) { return v * Math.PI / 180; } },
    Cartesian3: { fromDegrees() { return {}; } },
  };
  const layers = { roads: false, old: true };
  const setLayers = [];
  ctx.GsaMap = {
    layerKeys: () => Object.keys(layers),
    isOn: k => layers[k],
    setLayer(k, on) { layers[k] = on; setLayers.push([k, on]); },
    onKeys: () => Object.keys(layers).filter(k => layers[k]),
  };
  ctx.window = ctx;
  ctx.setTimeout = cb => { const id = next++; queue.set(id, cb); return id; };
  ctx.clearTimeout = id => queue.delete(id);
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, site, "map-link.js"), "utf8"), ctx);
  ctx.GsaMapLink.arm(viewer);
  function flush() {
    let iterations = 0;
    while (queue.size && iterations++ < 200) {
      if (iterations === 3) for (const item of late) add(item[0], item[1]);
      const [id, cb] = queue.entries().next().value;
      queue.delete(id);
      cb();
    }
    assert.equal(queue.size, 0, "timers stop");
    return iterations;
  }
  function button(attr, key) { return buttons.get("[" + attr + '="' + key + '"]'); }
  return { ctx, clicks, flush, button, layers, setLayers, host, location };
}

let count = 0;
for (const k of sims) assert(globalHtml.includes('data-sim-toggle="' + k + '"'), k);
for (const k of sdr) assert(globalHtml.includes('data-rf-layer="' + k + '"'), k);

for (const site of ["globalstatus", "noglobe", "site-base"]) {
  for (const k of sims) {
    const t = make(site, { search: "?sim=" + k, sims, sdr });
    assert.equal(t.ctx.GsaMapLink.applyLayers(), true);
    t.flush();
    assert.deepEqual(t.clicks, ["data-sim-toggle:" + k]);
    assert.equal(t.setLayers.length, 0, "other layers unchanged without on=");
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.equal(t.clicks.length, 1, "already active simulator is not toggled off");
    t.ctx.GsaMapLink.write();
    assert.equal(new URLSearchParams(t.location.search).get("sim"), k);
    count++;
  }
  {
    const t = make(site, { search: "?sdr=hfspots,REPEATERS,rfcov,rf|", sims, sdr });
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.deepEqual(t.clicks, sdr.map(k => "data-sdr-toggle:" + k));
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.equal(t.clicks.length, 3);
    t.ctx.GsaMapLink.write();
    assert(new URLSearchParams(t.location.search).has("sdr"));
    count++;
  }
  {
    const t = make(site, { search: "?sim=" + encodeURIComponent('"] , [x') + "&sdr=sdr,usb,transmit,pyrate,__proto__,constructor", sims, sdr });
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.deepEqual(t.clicks, []);
    count++;
  }
  for (const bad of ["__proto__", "constructor", "toString", "nuke"]) {
    const t = make(site, { search: "?sim=" + bad, sims, sdr });
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.deepEqual(t.clicks, []);
    count++;
  }
  {
    const t = make(site, { search: "?on=roads&sim=volcano&sdr=rfcov" }, [["data-sim-toggle","volcano"],["data-rf-layer","rfcov"]]);
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.deepEqual(t.layers, { roads: true, old: false });
    assert.deepEqual(t.clicks, ["data-sim-toggle:volcano", "data-rf-layer:rfcov"]);
    count++;
  }
  {
    const t = make(site, { search: "", sims, sdr });
    assert.equal(t.ctx.GsaMapLink.applyLayers(), false);
    t.flush();
    assert.deepEqual(t.clicks, []);
    count++;
  }
  {
    const t = make(site, { search: "?on=roads", sims, sdr });
    assert.equal(t.ctx.GsaMapLink.applyLayers(), true);
    t.flush();
    assert.deepEqual(t.layers, { roads: true, old: false });
    assert.deepEqual(t.clicks, []);
    count++;
  }
  {
    const t = make(site, { search: "?sim=disease&sdr=hfspots" });
    t.ctx.GsaMapLink.applyLayers();
    t.flush();
    assert.deepEqual(t.clicks, []);
    count++;
  }
}
console.log(count + " simulator/SDR map-link scenarios passed");
