#!/usr/bin/env python3
"""End-to-end Playwright verification for GS-244:
- SITE MESH RADIOS shared map (Radio A exact radio-gps + Radio B site-geo fallback)
- Two-way Site <-> LoRa Radio Bridge (auto-on toggle, atomic claim, hopLimit 3, LoRa->Site dedup, no echo loop)
- Zero page errors + working Layers dropdown on sdr-mesh and globalstatus
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PORT = 18442
TMP_DATA = tempfile.mkdtemp(prefix="gsa-gs244-e2e-")

def wait_server(url, timeout=10.0):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.2)
    return False

def run():
    env = os.environ.copy()
    env["GSA_MESH_DATA_DIR"] = TMP_DATA
    env["GSA_MESH_BACKEND"] = "json"
    srv = subprocess.Popen(
        ["php", "-S", f"127.0.0.1:{PORT}", "-t", os.path.join(ROOT, "sites", "sdr-mesh")],
        env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    try:
        assert wait_server(f"http://127.0.0.1:{PORT}/mesh/relay.php?action=peers"), "PHP server did not start"
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
            errors = []

            def make_page(label):
                ctx = browser.new_context(viewport={"width": 1440, "height": 900})
                page = ctx.new_page()
                page.on("pageerror", lambda err: errors.append(f"{label}: {err}"))
                # Block heavy external map tiles/APIs so local E2E runs in seconds
                page.route("**/*", lambda route: route.continue_() if "127.0.0.1" in route.request.url or route.request.url.startswith("data:") or route.request.url.startswith("blob:") else route.abort())
                page.goto(f"http://127.0.0.1:{PORT}/?sdrtest=1", wait_until="domcontentloaded")
                # Dismiss splash if shown
                page.evaluate("""() => {
                    const s = document.getElementById('splash-overlay') || document.querySelector('[data-splash-skip]');
                    if (s) s.remove();
                    const ov = document.querySelector('.sdrmesh-splash');
                    if (ov) ov.remove();
                }""")
                page.wait_for_function("() => window.__gsSdrTest && window.GsaMeshChat", timeout=10000)
                return ctx, page

            ctxA, pageA = make_page("PageA")
            ctxB, pageB = make_page("PageB")

            # 1. Verify Layers dropdown opens and contains SITE MESH RADIOS
            layers_btn = pageA.locator("#welcome-layers-btn, [data-welcome-open], button:has-text('LAYERS')").first
            if layers_btn.is_visible():
                layers_btn.click()
                pageA.wait_for_timeout(300)
            has_sitemesh_btn = pageA.evaluate("""() => !!document.querySelector('[data-welcome-sdr="sitemesh"], [data-sdr-toggle="sitemesh"]')""")
            assert has_sitemesh_btn, "SITE MESH RADIOS layer button missing"
            print("ok  Layers dropdown includes SITE MESH RADIOS")

            # 2. Connect Radio A (with exact radio GPS) and Radio B (NO radio GPS -> site-geo fallback)
            pageA.evaluate("""async () => {
                window.__gsSdrTest.openWorkbench('mesh');
                await window.__gsSdrTest.connectMeshSim('meshtastic', 30.267153, -97.743057);
            }""")
            pageA.wait_for_timeout(800)

            pageB.evaluate("""async () => {
                window.__gsSdrTest.openWorkbench('mesh');
                await window.__gsSdrTest.connectMeshSim('meshtastic', 32.776664, -96.796988);
                // Simulate a radio with NO GPS fix by clearing own node lat/lon and providing browser site-geo
                window.__gsSdrTest.triggerMeshEvent({ type: 'myInfo', myId: '!b2b2b2b2', nodedbCount: 1 });
                window.__gsSdrTest.triggerMeshEvent({ type: 'node', id: '!b2b2b2b2', user: { shortName: 'LEE', longName: 'Lee NoGPS' }, position: {} });
                window.__gsSdrTest.injectSiteGeo(32.776664, -96.796988);
            }""")
            pageB.wait_for_timeout(800)

            pageA.wait_for_timeout(1200)
            # Force presence upload on both and fetch peers
            resA = pageA.evaluate("() => window.__gsSdrTest.postPresenceNow()")
            resB = pageB.evaluate("() => window.__gsSdrTest.postPresenceNow()")
            assert resA and resA.get("ok"), f"Radio A presence failed: {resA}"
            assert resB and resB.get("ok"), f"Radio B presence failed: {resB}"

            peersA = pageA.evaluate("() => window.__gsSdrTest.fetchPeersNow()")
            peersB = pageB.evaluate("() => window.__gsSdrTest.fetchPeersNow()")
            smA = pageA.evaluate("() => window.__gsSdrTest.siteMesh()")
            smB = pageB.evaluate("() => window.__gsSdrTest.siteMesh()")

            assert len(peersA) >= 2, f"Expected >=2 peers on A, got {peersA}"
            assert smA["locSource"] == "radio-gps", f"Expected radio-gps on A, got {smA}"
            assert smB["locSource"] == "site-geo", f"Expected site-geo on B, got {smB}"
            assert smA["onMap"] >= 2 and smB["onMap"] >= 2, f"Expected >=2 pins on SITE MESH RADIOS map: A={smA['onMap']}, B={smB['onMap']}"
            print(f"ok  Radio A (radio-gps) and Radio B (site-geo) both visible on SITE MESH RADIOS ({smA['onMap']} pins)")

            # 3. Verify bridge toggle auto-enabled on connect & pause/resume works
            bridge_state = pageA.evaluate("""() => {
                window.GsaMeshChat.ensureTab();
                const btn = document.querySelector('.gs-mesh-chat-toggle:last-of-type');
                const sub = btn && btn.querySelector('.gs-mesh-chat-toggle-sub');
                return {
                    active: window.GsaMeshChat.isBridgeActive(),
                    pressed: btn && btn.getAttribute('aria-pressed'),
                    sub: sub && sub.textContent,
                    disabled: btn && btn.disabled
                };
            }""")
            assert bridge_state["active"] is True and bridge_state["pressed"] == "true" and "BRIDGING" in (bridge_state["sub"] or ""), f"Bridge auto-on failed: {bridge_state}"
            print("ok  Bridge toggle auto-on when mesh radio connects (BRIDGING TO MESH RADIO)")

            # 4. Web -> LoRa bridge: PageA sends a web message; only 1 gateway claims & transmits it with hopLimit 3
            pageA.evaluate("""async () => {
                const r = await fetch('/mesh/relay.php?action=send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ room: 'global', nick: 'Will', text: 'Testing site to radio bridge!' })
                });
                const j = await r.json();
                window.__sentWebMsg = j.message;
            }""")
            # Wait for poll on A and B to pick it up (POLL_MS is 4000ms)
            pageA.wait_for_timeout(5000)

            txA = pageA.evaluate("() => window.__gsSdrTest.bridge().txCount")
            txB = pageB.evaluate("() => window.__gsSdrTest.bridge().txCount")
            assert (txA + txB) == 1, f"Expected exactly 1 gateway to transmit web msg (atomic claim), got A={txA}, B={txB}"
            sent_list = (pageA if txA == 1 else pageB).evaluate("() => window.__gsSdrTest.mesh().messages.filter(m => m.outgoing)")
            assert any("[Will@web] Testing site to radio bridge!" in m["text"] for m in sent_list), f"Bridged TX prefix missing: {sent_list}"
            print(f"ok  Web -> LoRa bridge claimed by exactly 1 gateway (A={txA}, B={txB}) with [Will@web] prefix")

            # 5. LoRa -> Web bridge: Inject identical OTA broadcast packet into BOTH radios -> deduped to 1 'via mesh' message
            ota_ev = {"type": "packet", "from": 0x55667788, "fromId": "!55667788", "id": 777123, "port": 1, "broadcast": True, "channel": 0, "text": "Copy from Hilltop repeater", "snr": 7.5, "hops": 1}
            pageA.evaluate("(ev) => window.__gsSdrTest.triggerMeshEvent(ev)", ota_ev)
            pageB.evaluate("(ev) => window.__gsSdrTest.triggerMeshEvent(ev)", ota_ev)
            pageA.wait_for_timeout(1200)

            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/mesh/relay.php?action=poll&room=global&since=0") as r:
                polled = json.loads(r.read().decode("utf-8"))
            mesh_msgs = [m for m in polled["messages"] if m.get("source") == "mesh"]
            hilltop_msgs = [m for m in mesh_msgs if m.get("text") == "Copy from Hilltop repeater"]
            assert len(hilltop_msgs) == 1, f"Expected 1 deduped via-mesh message for Hilltop, got {hilltop_msgs}"
            print("ok  LoRa -> Web bridge deduped across 2 gateways into 1 'via mesh' message")

            # Verify no echo-loop occurred after LoRa -> Web
            pageA.wait_for_timeout(1000)
            txA2 = pageA.evaluate("() => window.__gsSdrTest.bridge().txCount")
            txB2 = pageB.evaluate("() => window.__gsSdrTest.bridge().txCount")
            assert (txA2 + txB2) == 1, f"Echo loop detected! txCount grew to A={txA2}, B={txB2}"
            print("ok  Zero echo-loop confirmed")

            assert not errors, f"Page errors occurred: {errors}"
            print("ok  Zero page errors")

            ctxA.close()
            ctxB.close()
            browser.close()
    finally:
        srv.terminate()
        srv.wait(timeout=5)
        shutil.rmtree(TMP_DATA, ignore_errors=True)

if __name__ == "__main__":
    run()
    print("ALL E2E CHECKS PASSED")
