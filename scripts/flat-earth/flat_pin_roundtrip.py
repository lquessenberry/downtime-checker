"""Global Status: Flat Earth pin round-trip check (manual, needs Playwright + Chrome).

Places pins in 3D (visitor location at Chicago, an address search, layer-style pins at
Tokyo, Sydney, Cape Town and London), then switches 3D -> FLAT -> 3D -> FLAT -> 2D -> FLAT
-> 2.5D -> FLAT -> 3D -> FLAT -> FLAT tilted (2.5D) -> straight down -> 2D -> FLAT tilted -> 3D -> FLAT, moves the location to Miami and adds a Buenos Aires pin while FLAT, goes
back to 3D, and repeats with the MY AREA / MY EXACT LOCATION buttons. At every step it
prints, per pin, how many billboards it has (1 = nothing lost or duplicated) and how far
(px) the drawn pin is from its projected coordinate.

Usage: python flat_pin_roundtrip.py <url> desktop|mobile <screenshot-dir>
"""
import json, sys, time
from playwright.sync_api import sync_playwright
BASE, NAME, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
MOB = NAME == "mobile"
def no_radius(pg):
    try:
        n = pg.locator("button", has_text="No").filter(has_text="No")
        for i in range(n.count()):
            el = n.nth(i)
            if el.is_visible() and el.inner_text().strip() == "No": el.click(); time.sleep(1); return True
    except Exception: pass
    return False
CHECK = """(tag) => {
  const v = GsaFlatEarth && GsaFlatEarth.viewer ? GsaFlatEarth.viewer() : null; const C = Cesium, sc = v.scene, t = v.clock.currentTime;
  const cols = [v.dataSourceDisplay.defaultDataSource.clustering];
  for (let i = 0; i < v.dataSources.length; i++) cols.push(v.dataSources.get(i).clustering);
  const bbs = new Map();
  for (const cl of cols) { const bc = cl && cl._billboardCollection; if (!bc) continue; for (let i = 0; i < bc.length; i++) { const b = bc.get(i); if (!b.show || !b.id) continue; const k = b.id.id || b.id; if (!bbs.has(k)) bbs.set(k, []); bbs.get(k).push(b); } }
  const ids = ['gsa-visitor-origin', 'address-search-pin', 'pt-tokyo', 'pt-sydney', 'pt-capetown', 'pt-london', 'pt-ba'];
  const out = { tag, mode: sc.mode, flat: GsaFlatEarth.isActive ? GsaFlatEarth.isActive() : false, pins: {} };
  const all = [...v.entities.values]; for (let i = 0; i < v.dataSources.length; i++) all.push(...v.dataSources.get(i).entities.values);
  out.entityCount = all.length;
  const cw = sc.canvas.clientWidth, ch = sc.canvas.clientHeight;
  for (const id of ids) {
    const e = all.find(x => x.id === id); if (!e) { out.pins[id] = null; continue; }
    const p = e.position.getValue(t), c = C.Cartographic.fromCartesian(p);
    const lon = c.longitude * 180 / Math.PI, lat = c.latitude * 180 / Math.PI;
    const exp = C.SceneTransforms.worldToWindowCoordinates(sc, C.Cartesian3.fromDegrees(lon, lat, 0));
    const list = bbs.get(id) || [];
    let err = null, act = null;
    if (list[0] && exp) { const s = list[0].computeScreenSpacePosition(sc); if (s) { const po = list[0].pixelOffset || { x: 0, y: 0 }; act = [s.x - po.x, s.y - po.y]; err = Math.hypot(act[0] - exp.x, act[1] - exp.y); } }
    let front = true;
    if (sc.mode === C.SceneMode.SCENE3D) { const n = C.Cartesian3.normalize(p, new C.Cartesian3()); const d = C.Cartesian3.subtract(v.camera.positionWC, p, new C.Cartesian3()); front = C.Cartesian3.dot(n, d) > 0; }
    const onScreen = exp && exp.x >= 0 && exp.y >= 0 && exp.x <= cw && exp.y <= ch;
    out.pins[id] = { lon: +lon.toFixed(2), lat: +lat.toFixed(2), billboards: list.length, err: err === null ? null : +err.toFixed(1), checked: !!(onScreen && front), exp: exp && [Math.round(exp.x), Math.round(exp.y)] };
  }
  return out;
}"""
ADD = """(spec) => { const C = Cesium, v = GsaFlatEarth.viewer(); let ds = v.dataSources.getByName('pin-test')[0]; if (!ds) { ds = new C.CustomDataSource('pin-test'); v.dataSources.add(ds); }
  const img = new C.PinBuilder().fromColor(C.Color.fromCssColorString('#3ea8ff'), 36).toDataURL();
  for (const [id, n, lo, la] of spec) ds.entities.add({ id, name: n, position: C.Cartesian3.fromDegrees(lo, la, 0),
    billboard: { image: img, verticalOrigin: C.VerticalOrigin.BOTTOM, heightReference: C.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY },
    label: { text: n, font: '12px IBM Plex Mono', pixelOffset: new C.Cartesian2(0, 8), verticalOrigin: C.VerticalOrigin.TOP, heightReference: C.HeightReference.CLAMP_TO_GROUND, showBackground: true } });
  return ds.entities.values.length; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    vp = {"width": 390, "height": 844} if MOB else {"width": 1440, "height": 900}
    ctx = b.new_context(viewport=vp, is_mobile=MOB, has_touch=MOB, device_scale_factor=2 if MOB else 1, geolocation={"latitude": 41.88, "longitude": -87.63}, permissions=["geolocation"])
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(BASE, wait_until="domcontentloaded", timeout=180000)
    pg.wait_for_function("() => window.GsaFlatBoot && document.getElementById('mode-flat')", timeout=150000)
    pg.wait_for_function("() => { const s = document.getElementById('boot-splash'); return !s || s.hidden || getComputedStyle(s).display === 'none'; }", timeout=150000)
    time.sleep(4)
    pg.evaluate("() => { try { GsaWelcome.close(); } catch (e) {} }"); time.sleep(1)
    # Load the flat modules (enter + exit once) so GsaFlatEarth.viewer() exists for the checks, then start in 3D.
    pg.evaluate("() => document.getElementById('mode-flat').click()")
    pg.wait_for_function("() => window.GsaFlatEarth && GsaFlatEarth.isActive()", timeout=60000); time.sleep(2)
    pg.evaluate("() => document.getElementById('mode-3d').click()"); time.sleep(3)
    pg.evaluate(ADD, [["pt-tokyo", "Tokyo", 139.69, 35.69], ["pt-sydney", "Sydney", 151.21, -33.87], ["pt-capetown", "Cape Town", 18.42, -33.92], ["pt-london", "London", -0.13, 51.51]])
    pg.evaluate("() => GsaOrigin.set({ name: 'My location', lat: 41.88, lon: -87.63, approx: false, accuracy: 12 })"); time.sleep(3)
    # address search
    try:
        inp = pg.locator("input[type=search], input[placeholder^='Search address']").first
        inp.click(); inp.fill("Paris, France"); inp.press("Enter"); time.sleep(8)
        first = pg.locator(".gsa-geo-results button, .geo-results button, [data-gsa-result]").first
        if first.count(): first.click(); time.sleep(5)
        no_radius(pg)
    except Exception as e:
        errs.append("search " + str(e)[:120])
    pg.evaluate("() => GsaFlatEarth.viewer().camera.setView({ destination: Cesium.Cartesian3.fromDegrees(-40, 40, 18000000) })"); time.sleep(3)
    res = [pg.evaluate(CHECK, "3d-start")]
    pg.screenshot(path=f"{OUT}/pins-{NAME}-0-3d.png")
    seq = [("mode-flat", "flat-1"), ("mode-3d", "3d-2"), ("mode-flat", "flat-2"), ("mode-2d", "2d-1"), ("mode-flat", "flat-3"), ("mode-25d", "25d-1"), ("mode-flat", "flat-4"),
           # Tilted disc (VIEW panel 2.5D beside FLAT EARTH): tilt, untilt, 2D, enter FLAT tilted, 3D.
           ("mode-3d", "3d-3"), ("mode-flat", "flat-5"), ("mode-flat-tilt", "flat-tilt-1"), ("mode-flat-tilt", "flat-untilt-1"),
           ("mode-2d", "2d-2"), ("mode-flat-tilt", "flat-tilt-2"), ("mode-3d", "3d-4"), ("mode-flat", "flat-6")]
    for i, (btn, tag) in enumerate(seq):
        pg.evaluate(f"() => document.getElementById('{btn}').click()"); time.sleep(6)
        if tag.startswith("3d"): pg.evaluate("() => GsaFlatEarth.viewer().camera.setView({ destination: Cesium.Cartesian3.fromDegrees(-40, 40, 18000000) })"); time.sleep(2)
        res.append(pg.evaluate(CHECK, tag))
        pg.screenshot(path=f"{OUT}/pins-{NAME}-{i+1}-{tag}.png")
    # while flat: move location to Miami and add a pin
    ctx.set_geolocation({"latitude": 25.76, "longitude": -80.19})
    pg.evaluate("() => GsaOrigin.set({ name: 'My location', lat: 25.76, lon: -80.19, approx: false, accuracy: 12 })"); time.sleep(3)
    pg.evaluate("() => GsaFlatEarth.isActive() && document.getElementById('mode-flat') && null")
    pg.evaluate("() => { const r = document.querySelector('#flat-reset, [data-flat-reset]'); }")
    pg.evaluate(ADD, [["pt-ba", "Buenos Aires", -58.38, -34.6]]); time.sleep(2)
    res.append(pg.evaluate(CHECK, "flat-miami-zoomed"))
    pg.evaluate("() => { const fe = window.FlatEarth; const v = GsaFlatEarth.viewer(); if (fe && fe.frameDisc) fe.frameDisc(v); else document.getElementById('mode-flat').click(); }"); time.sleep(3)
    res.append(pg.evaluate(CHECK, "flat-miami-added"))
    pg.screenshot(path=f"{OUT}/pins-{NAME}-8-flat-miami.png")
    pg.evaluate("() => document.getElementById('mode-3d').click()"); time.sleep(6)
    pg.evaluate("() => GsaFlatEarth.viewer().camera.setView({ destination: Cesium.Cartesian3.fromDegrees(-70, 0, 18000000) })"); time.sleep(2)
    res.append(pg.evaluate(CHECK, "3d-after"))
    pg.screenshot(path=f"{OUT}/pins-{NAME}-9-3d-after.png")
    pg.evaluate("() => GsaOrigin.clear()"); time.sleep(1)
    pg.evaluate("() => { const b = document.querySelector('[data-gsa-locate=approx]'); b && b.click(); }"); time.sleep(10)
    pg.evaluate("() => document.getElementById('mode-flat').click()"); time.sleep(6)
    res.append(pg.evaluate(CHECK, "flat-approx"))
    pg.screenshot(path=f"{OUT}/pins-{NAME}-10-flat-approx.png")
    pg.evaluate("() => document.getElementById('mode-3d').click()"); time.sleep(6)
    res.append(pg.evaluate(CHECK, "3d-approx"))
    pg.evaluate("() => GsaOrigin.clear()"); time.sleep(1)
    pg.evaluate("() => document.getElementById('mode-flat').click()"); time.sleep(6)
    pg.evaluate("() => { const b = document.querySelector('[data-gsa-locate=exact]'); b && b.click(); }"); time.sleep(12)
    pg.evaluate("() => FlatEarth.frameDisc(GsaFlatEarth.viewer())"); time.sleep(2)
    res.append(pg.evaluate(CHECK, "flat-exact-button"))
    pg.screenshot(path=f"{OUT}/pins-{NAME}-11-flat-exact-button.png")
    pg.evaluate("() => document.getElementById('mode-2d').click()"); time.sleep(6)
    res.append(pg.evaluate(CHECK, "2d-exact-button"))
    pg.screenshot(path=f"{OUT}/pins-{NAME}-12-2d.png")
    print(json.dumps({"res": res, "errors": errs}))
    b.close()
