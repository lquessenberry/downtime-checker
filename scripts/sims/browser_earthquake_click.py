"""Headless-Chrome check: Earthquake Simulator runs anywhere on the map (manual; needs playwright + Chrome).

  python3 scripts/sims/browser_earthquake_click.py http://127.0.0.1:8933/ [shots_dir]

Click map -> custom quake -> Run; click map -> pick quake -> Run; pick quake -> click new spot -> Run;
fresh pick still flies to the historical site with the info card and photos. Desktop 1440x900 and phone 390x844.
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8933/"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else "/tmp/eq-click-shots"
os.makedirs(SHOTS, exist_ok=True)
POS = """([lon,lat]) => { const v = window.GsaInfra.viewer(), C = window.Cesium;
  const p = C.SceneTransforms.worldToWindowCoordinates(v.scene, C.Cartesian3.fromDegrees(lon,lat));
  const r = v.canvas.getBoundingClientRect(); return p ? [r.left+p.x, r.top+p.y] : null; }"""
STATE = "window.GsaEarthquakeSim.state()"


def near(a, b, d=0.05):
    return abs(a - b) < d


async def boot(b, vp):
    pg = await b.new_page(viewport=vp)
    pg.set_default_timeout(20000)
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    await pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    await pg.wait_for_function("window.GsaEarthquakeSim && window.Cesium && window.GsaInfra && window.GsaInfra.viewer && window.GsaInfra.viewer()", timeout=90000)
    await pg.evaluate("var s=document.getElementById('boot-splash'); if(s) s.remove(); document.documentElement.classList.remove('booting')")
    await pg.evaluate("window.GsaWelcome && window.GsaWelcome.close && window.GsaWelcome.close()")
    await pg.wait_for_timeout(500)
    await pg.evaluate("var w=document.getElementById('welcome'); if(w) w.style.display='none'")
    await pg.evaluate("window.GsaEarthquakeSim.setActive(true)")
    await pg.wait_for_timeout(800)
    return pg, errs


async def click_map(pg, lon, lat):
    await pg.evaluate("([lon,lat]) => { const v=window.GsaInfra.viewer(); v.camera.cancelFlight(); v.camera.setView({destination: window.Cesium.Cartesian3.fromDegrees(lon,lat,9000000), orientation:{heading:0,pitch:-Math.PI/2,roll:0}}); v.scene.requestRender(); }", [lon, lat])
    await pg.wait_for_timeout(900)
    xy = await pg.evaluate(POS, [lon, lat])
    assert xy, "spot is off screen"
    # On a phone the panel is a bottom sheet over the map: fold it away (the X) like a user would, then tap the map.
    covered = await pg.evaluate("([x,y]) => { const h=document.getElementById('eq-hud'); if (h.hidden) return false; const r=h.getBoundingClientRect(); return x>=r.left && x<=r.right && y>=r.top && y<=r.bottom; }", xy)
    if covered:
        await pg.evaluate("document.getElementById('eq-close').click()")
        await pg.wait_for_timeout(300)
    await pg.mouse.click(xy[0], xy[1])
    await pg.wait_for_timeout(800)


async def pick(pg, group, item):
    await pg.evaluate("document.querySelector('#eq-%s-drop-btn').click()" % group)
    await pg.wait_for_timeout(300)
    await pg.evaluate("(i) => document.querySelector('[data-sim-item=' + i + ']').click()", item)
    await pg.wait_for_timeout(600)


async def open_panel(pg):
    if await pg.evaluate("document.getElementById('eq-hud').hidden"):
        await pg.evaluate("document.querySelector('#eq-reopen, [data-eq-reopen]') && document.querySelector('#eq-reopen, [data-eq-reopen]').click()")
        await pg.wait_for_timeout(300)


async def run_all(b, name, vp):
    pg, errs = await boot(b, vp)
    S = lambda: pg.evaluate(STATE)
    # 1. click first, custom quake, Run at the clicked coordinates
    await click_map(pg, -97.7, 30.3)
    s = await S()
    assert s["aim"] and near(s["aim"]["lon"], -97.7) and near(s["aim"]["lat"], 30.3), s
    assert s["pin"] and s["hist"] == "custom"
    assert "Epicenter: 30.30" in await pg.evaluate("document.getElementById('eq-place').textContent")
    await pg.screenshot(path="%s/%s-1-click.png" % (SHOTS, name))
    await pg.evaluate("(()=>{const e=document.getElementById('eq-mw'); e.value='6.2'; e.dispatchEvent(new Event('input',{bubbles:true}));})()")
    await pg.evaluate("document.querySelector('[data-eq-fault=normal]').click()")
    await pg.evaluate("document.getElementById('eq-go').click()")
    await pg.wait_for_timeout(2500)
    s = await S()
    assert s["run"] and near(s["run"]["lon"], -97.7) and near(s["run"]["lat"], 30.3) and s["run"]["mw"] == 6.2 and s["fault"] == "normal", s
    await pg.screenshot(path="%s/%s-2-custom-run.png" % (SHOTS, name))
    # 2. click first, then choose a historical quake: runs at the clicked spot
    await click_map(pg, -97.7, 30.3)
    await open_panel(pg)
    await pick(pg, "hist", "sf1906")
    s = await S()
    assert s["hist"] == "sf1906" and s["mw"] == 7.9 and s["pin"] and near(s["aim"]["lon"], -97.7), s
    assert await pg.evaluate("!document.getElementById('eq-hist').hidden && !!document.querySelector('[data-eq-site]')")
    await pg.screenshot(path="%s/%s-3-hist-at-pin.png" % (SHOTS, name))
    await pg.evaluate("document.getElementById('eq-go').click()")
    await pg.wait_for_timeout(2500)
    s = await S()
    assert s["run"] and near(s["run"]["lon"], -97.7) and s["run"]["mw"] == 7.9, s
    # 2b. a potential future quake at a clicked spot
    await click_map(pg, 10.0, 50.0)
    await open_panel(pg)
    await pick(pg, "fut", "tokyo")
    s = await S()
    assert s["hist"] == "tokyo" and near(s["aim"]["lon"], 10.0), s
    await pg.evaluate("document.getElementById('eq-go').click()")
    await pg.wait_for_timeout(2000)
    s = await S()
    assert s["run"] and near(s["run"]["lon"], 10.0) and near(s["run"]["lat"], 50.0), s
    # 3. choose first, then click a new spot: epicenter moves, quake settings kept
    await pg.evaluate("document.getElementById('eq-clear').click()")
    await open_panel(pg)
    await pick(pg, "hist", "northridge")
    await pg.wait_for_timeout(6000)
    s = await S()
    assert s["hist"] == "northridge" and s["run"] and near(s["run"]["lon"], -118.54, 0.1), s
    await click_map(pg, -100.0, 38.0)
    s = await S()
    assert s["hist"] == "northridge" and s["mw"] == 6.7 and s["fault"] == "normal" and near(s["aim"]["lon"], -100.0) and not s["run"], s
    await pg.evaluate("document.getElementById('eq-go').click()")
    await pg.wait_for_timeout(2000)
    s = await S()
    assert s["run"] and near(s["run"]["lon"], -100.0) and near(s["run"]["lat"], 38.0) and s["run"]["mw"] == 6.7, s
    await pg.screenshot(path="%s/%s-4-moved-run.png" % (SHOTS, name))
    # 4. Reset to historical location, and a fresh (no click) pick: fly to the real site with info card and 3 photos
    await click_map(pg, -100.0, 38.0)
    await open_panel(pg)
    await pg.evaluate("document.querySelector('[data-eq-site]').click()")
    await pg.wait_for_timeout(6000)
    s = await S()
    assert s["pin"] is None and s["run"] and near(s["run"]["lon"], -118.54, 0.1), s
    await pg.evaluate("document.getElementById('eq-clear').click()")
    await open_panel(pg)
    await pick(pg, "hist", "sf1906")
    await pg.wait_for_timeout(6000)
    s = await S()
    assert s["pin"] is None and s["run"] and near(s["run"]["lon"], -122.55, 0.1) and near(s["run"]["lat"], 37.75, 0.1), s
    assert await pg.evaluate("document.querySelectorAll('#eq-hist .sim-photo img').length") == 3
    assert await pg.evaluate("!document.getElementById('eq-hist').hidden && !document.querySelector('[data-eq-site]')")
    await pg.screenshot(path="%s/%s-5-fresh-hist.png" % (SHOTS, name))
    assert not errs, errs
    await pg.close()
    print(name, "ok")


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        await run_all(b, "desktop", {"width": 1440, "height": 900})
        await run_all(b, "mobile", {"width": 390, "height": 844})
        await b.close()
    print("earthquake click-anywhere browser checks passed")

asyncio.run(main())
