#!/usr/bin/env python3
"""GS-247 local Playwright verification (desktop 1440x900 + mobile 390x844)."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PORT = int(os.environ.get("PORT", "18447"))
SITE = sys.argv[1] if len(sys.argv) > 1 else "sdr-mesh"
SHOTS = os.environ.get("SHOTS", "")
TMP_DATA = tempfile.mkdtemp(prefix="gsa-gs247-e2e-")
fails = []

def check(ok, label):
    print(("ok  " if ok else "FAIL ") + label)
    if not ok: fails.append(label)

def wait_server(url, timeout=10.0):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                if r.status == 200: return True
        except Exception: time.sleep(0.2)
    return False

def post(path, body):
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}{path}", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as r: return json.loads(r.read().decode())

def run():
    docroot = os.path.join(ROOT, "globalstatus") if SITE == "globalstatus" else os.path.join(ROOT, "sites", SITE)
    env = os.environ.copy(); env["GSA_MESH_DATA_DIR"] = TMP_DATA; env["GSA_MESH_BACKEND"] = "json"
    srv = subprocess.Popen(["php", "-S", f"127.0.0.1:{PORT}", "-t", docroot], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        assert wait_server(f"http://127.0.0.1:{PORT}/mesh/relay.php?action=peers")
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
            for label, vp, mobile in [("desktop", {"width": 1440, "height": 900}, False), ("mobile", {"width": 390, "height": 844}, True)]:
                if SITE == "globalstatus" and mobile: continue
                errors = []
                ctx = browser.new_context(viewport=vp, is_mobile=mobile, has_touch=mobile)
                page = ctx.new_page()
                page.on("pageerror", lambda err: errors.append(str(err)))
                page.route("**/*", lambda route: route.continue_() if "127.0.0.1" in route.request.url or route.request.url.startswith("data:") or route.request.url.startswith("blob:") else route.abort())
                page.goto(f"http://127.0.0.1:{PORT}/?sdrtest=1", wait_until="domcontentloaded")
                for _ in range(12):
                    gone = page.evaluate("""() => { const b = [...document.querySelectorAll('button, a')].find(x => /^\s*SKIP/i.test(x.textContent || '') && x.offsetParent !== null); if (b) { b.click(); return false; } return !document.querySelector('.sdrmesh-splash, #splash-overlay'); }""")
                    page.wait_for_timeout(700)
                    if gone: break
                page.evaluate("""() => { for (const s of document.querySelectorAll('#splash-overlay, .sdrmesh-splash, [data-splash]')) s.remove(); }""")
                page.wait_for_function("() => window.__gsSdrTest && window.GsaMeshChat", timeout=15000)
                tag = f"{SITE}-{label}"

                # second site radio (Lee) reported through the relay, hearing our simulated radio
                post("/mesh/relay.php?action=presence", {"nodeId": "!1ee51ee5", "shortName": "LEE", "longName": "Lee Radio", "protocol": "meshtastic",
                     "lat": 29.95, "lon": -95.1, "locSource": "site-geo", "telemetry": {"battery": 73, "voltage": 3.98},
                     "neighbors": [{"nodeId": "!433a1b2c", "shortName": "GSB", "lat": 29.764, "lon": -95.373, "snr": -2.5, "rssi": -104, "hopsAway": 0}]})

                page.evaluate("""async () => { window.__gsSdrTest.openWorkbench('mesh'); await window.__gsSdrTest.connectMeshSim('meshtastic', 29.76, -95.37); }""")
                page.wait_for_timeout(1500)
                page.evaluate("() => window.__gsSdrTest.postPresenceNow()")
                page.evaluate("""() => { window.__gsSdrTest.setLayer('sitemesh', true); }""")
                page.evaluate("() => window.__gsSdrTest.fetchPeersNow()")
                page.wait_for_timeout(1200)

                ui = page.evaluate("""() => ({
                    chan: !!document.querySelector('[data-mesh-channel]'),
                    chanOpts: [...document.querySelectorAll('[data-mesh-channel] option')].map(o => o.textContent),
                    to: [...document.querySelectorAll('[data-mesh-chat-to] option')].map(o => o.textContent),
                    hopToggle: !!document.querySelector('[data-mesh-hop-lines]'),
                    hopChecked: (document.querySelector('[data-mesh-hop-lines]') || {}).checked,
                    pingAll: !!document.querySelector('[data-sdr-act="mesh-ping-all"]'),
                    dmBtns: document.querySelectorAll('[data-sdr-act="mesh-dm"]').length,
                    pingBtns: document.querySelectorAll('[data-sdr-act="mesh-ping"]').length,
                    heads: [...document.querySelectorAll('.gsr-mesh-nodes th')].map(t => t.textContent),
                    nodeText: (document.querySelector('.gsr-mesh-nodes') || {}).textContent || ''
                })""")
                check(ui["chan"] and len(ui["chanOpts"]) >= 2, f"{tag}: channel switcher present {ui['chanOpts']}")
                check(ui["to"] and ui["to"][0] == "Broadcast (All)" and any("Ridge Router" in x for x in ui["to"]), f"{tag}: To selector Broadcast (All) + nodes {ui['to'][:3]}")
                check(ui["hopToggle"] and ui["hopChecked"], f"{tag}: Show hop lines toggle (default ON)")
                check(ui["pingAll"] and ui["dmBtns"] >= 5 and ui["pingBtns"] >= 5, f"{tag}: DM/PING per node + PING MESH ({ui['dmBtns']} DM, {ui['pingBtns']} ping)")
                check("CH UTIL" in ui["heads"] and "AIR UTIL TX" in ui["heads"] and "VOLTAGE" in ui["heads"] and "4." in ui["nodeText"], f"{tag}: telemetry columns {ui['heads']}")

                hops = page.evaluate("() => window.__gsSdrTest.hopLines()")
                site_links = hops["sitemesh"]
                check(len(site_links) >= 4, f"{tag}: SITE MESH RADIOS hop lines drawn ({len(site_links)})")
                colors = sorted(set(l["color"] for l in site_links))
                check("#12b76a" in colors and "#f59e0b" in colors, f"{tag}: hop line colours {colors} example tip: {site_links[0]['tip'] if site_links else ''}")
                check(any(l.get("quality") == "medium" for l in site_links), f"{tag}: peer-to-peer / medium link present")
                check(len(hops["mesh"]) >= 4, f"{tag}: LOCAL MESH NODES hop lines drawn ({len(hops['mesh'])})")

                # layer icon green when on
                green = page.evaluate("""() => { const b = document.querySelector('[data-welcome-sdr="sitemesh"], [data-sdr-toggle="sitemesh"]'); if (!b) return 'missing';
                    const cs = getComputedStyle(b); return {cls: b.className, pressed: b.getAttribute('aria-pressed'), color: cs.color, border: cs.borderColor}; }""")
                print("    layer button:", green)

                if SHOTS:
                    os.makedirs(SHOTS, exist_ok=True)
                    page.screenshot(path=os.path.join(SHOTS, f"{tag}-mesh-tab.png"))

                # DM via button
                page.evaluate("""() => { const b = [...document.querySelectorAll('[data-sdr-act="mesh-dm"]')].find(x => x.dataset.node === '!deadbeef'); b.click(); }""")
                to_val = page.evaluate("() => document.querySelector('[data-mesh-chat-to]').value")
                check(to_val == "dm:!deadbeef", f"{tag}: DM button selects node ({to_val})")
                page.evaluate("() => window.__gsSdrTest.sendMeshChat(null, 'Private hello Lee')")
                page.wait_for_timeout(900)
                msgs = page.evaluate("() => window.__gsSdrTest.mesh().messages.filter(m => m.outgoing)")
                dm = [m for m in msgs if m["text"] == "Private hello Lee"]
                check(dm and dm[0]["ch"].startswith("DM \u2192 Ridge Router"), f"{tag}: DM badged {dm[0]['ch'] if dm else None}")
                check(dm and dm[0]["status"] == "delivered", f"{tag}: DM ACK status {dm[0]['status'] if dm else None}")
                badges = page.evaluate("() => [...document.querySelectorAll('[data-mesh-ack]')].map(b => b.textContent)")
                check(any("\u2713 ACK" in b for b in badges), f"{tag}: ACK badge shown {badges}")
                sent = page.evaluate("() => window.__gsSdrTest.mesh().simSent.texts")
                dsent = [x for x in sent if x.get("text") == "Private hello Lee"]
                check(dsent and dsent[0]["to"] == 0xdeadbeef, f"{tag}: DM sent as unicast to node")

                # channel switcher: broadcast on channel 1
                page.evaluate("""() => { const c = document.querySelector('[data-mesh-channel]'); c.value = '1'; c.dispatchEvent(new Event('change', {bubbles: true}));
                    const t = document.querySelector('[data-mesh-chat-to]'); t.value = 'broadcast'; t.dispatchEvent(new Event('change', {bubbles: true})); }""")
                page.evaluate("() => window.__gsSdrTest.sendMeshChat(null, 'Channel one broadcast')")
                page.wait_for_timeout(900)
                sent = page.evaluate("() => window.__gsSdrTest.mesh().simSent.texts")
                bsent = [x for x in sent if x.get("text") == "Channel one broadcast"]
                check(bsent and bsent[0]["channel"] == 1 and bsent[0]["to"] == 0xffffffff, f"{tag}: broadcast goes to selected channel {bsent}")

                # incoming DM never reaches GLOBAL CHAT
                page.evaluate("""() => window.__gsSdrTest.triggerMeshEvent({type: 'packet', from: 0xdeadbeef, fromId: '!deadbeef', to: 0x433a1b2c, broadcast: false, port: 1, text: 'DM secret inbound', channel: 0})""")
                page.wait_for_timeout(800)
                with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/mesh/relay.php?action=poll&room=global&since=0") as r:
                    polled = json.loads(r.read().decode())
                check(not any("DM secret inbound" in m.get("text", "") for m in polled.get("messages", [])), f"{tag}: inbound DM not leaked to GLOBAL CHAT")
                rows = page.evaluate("() => [...document.querySelectorAll('[data-mesh-msglist] tr')].map(r => r.textContent)")
                check(any("DM from Ridge Router" in x for x in rows), f"{tag}: inbound DM badged 'DM from' {[x for x in rows if 'DM' in x][:2]}")

                # ping
                page.evaluate("() => window.__gsSdrTest.ping('!deadbeef')")
                page.wait_for_timeout(1200)
                pings = page.evaluate("() => window.__gsSdrTest.pings()")
                pr = [x for x in pings if x["id"] == "!deadbeef"]
                check(pr and pr[0]["text"].startswith("Pong from Ridge Router") and "ms" in pr[0]["text"], f"{tag}: ping result {pr[0]['text'] if pr else None}")
                if SHOTS: page.screenshot(path=os.path.join(SHOTS, f"{tag}-mesh-tab-dm-ping.png"))

                # map pin popup telemetry
                pop = page.evaluate("""() => { const ts = window.__gsSdrTest.targets('mesh'); const t = ts.find(x => x.id === '!deadbeef'); return t ? window.__gsSdrTest.popup('mesh', '!deadbeef') : ''; }""")
                check("Battery" in pop and "Voltage" in pop, f"{tag}: map pin popup shows telemetry")
                sitepop = page.evaluate("() => window.__gsSdrTest.popup('sitemesh', 'peer-!1ee51ee5')")
                check("73 %" in sitepop, f"{tag}: site radio pin popup shows battery telemetry")

                # hop line toggle off/on
                page.evaluate("() => window.__gsSdrTest.setHopLines(false)")
                off = page.evaluate("() => window.__gsSdrTest.hopLines()")
                page.evaluate("() => window.__gsSdrTest.setHopLines(true)")
                on = page.evaluate("() => window.__gsSdrTest.hopLines()")
                check(len(off["sitemesh"]) == 0 and len(on["sitemesh"]) >= 4, f"{tag}: hop line toggle hides/shows lines")

                # globe screenshot with hop lines
                if SHOTS:
                    page.evaluate("""() => { const ts = window.__gsSdrTest.targets('sitemesh'); window.__gsSdrTest.frame(ts, {scale: 3.2}); }""")
                    page.evaluate("""() => { const wb = document.getElementById('sdr-workbench'); if (wb) { const m = wb.querySelector('[data-gsr-min], [data-wb-min], [aria-label*="inim"]'); if (m) m.click(); } }""")
                    page.wait_for_timeout(1500)
                    page.screenshot(path=os.path.join(SHOTS, f"{tag}-globe-hop-lines.png"))
                    page.evaluate("() => window.__gsSdrTest.openWorkbench('mesh')")

                # offline queue: disconnect, send while disconnected, reconnect -> flushed
                page.evaluate("() => window.__gsSdrTest.disconnectMesh()")
                page.wait_for_timeout(300)
                r1 = page.evaluate("() => window.__gsSdrTest.sendMeshChat('broadcast', 'Queued while unplugged')")
                off = page.evaluate("() => window.__gsSdrTest.offline()")
                check(r1 and r1.get("status") == "queued" and off["queued"] == 1, f"{tag}: message queued while disconnected {r1} {off}")
                note = page.evaluate("() => (document.querySelector('[data-mesh-offline]') || {}).textContent || ''")
                check("Queued (1)" in note and "reconnect" in note, f"{tag}: queued indicator '{note}'")
                if SHOTS: page.screenshot(path=os.path.join(SHOTS, f"{tag}-offline-queued.png"))
                page.evaluate("() => window.__gsSdrTest.connectMeshSim('meshtastic', 29.76, -95.37)")
                page.wait_for_timeout(4500)
                sent = page.evaluate("() => window.__gsSdrTest.mesh().simSent.texts")
                off2 = page.evaluate("() => window.__gsSdrTest.offline()")
                check(any(x.get("text") == "Queued while unplugged" for x in sent) and off2["queued"] == 0, f"{tag}: queued message flushed on reconnect (queued={off2['queued']})")
                msgs = page.evaluate("() => window.__gsSdrTest.mesh().messages.filter(m => m.text === 'Queued while unplugged')")
                check(msgs and msgs[0]["status"] in ("sent", "delivered"), f"{tag}: flushed message status {msgs[0]['status'] if msgs else None}")

                # MeshCore ping via status request
                page.evaluate("() => window.__gsSdrTest.disconnectMesh()")
                page.evaluate("""async () => { window.__gsSdrTest.openWorkbench('mesh'); await window.__gsSdrTest.connectMeshSim('meshcore', 29.76, -95.37); }""")
                page.wait_for_timeout(1500)
                page.evaluate("() => window.__gsSdrTest.ping('!a1b2c3d4')")
                page.wait_for_timeout(1200)
                pings = page.evaluate("() => window.__gsSdrTest.pings()")
                pr = [x for x in pings if x["id"] == "!a1b2c3d4"]
                check(pr and pr[0]["text"].startswith("Pong from Hill Repeater"), f"{tag}: MeshCore ping {pr[0]['text'] if pr else pings}")

                check(not errors, f"{tag}: zero page errors {errors}")
                ctx.close()
            browser.close()
    finally:
        srv.terminate(); srv.wait(timeout=5); shutil.rmtree(TMP_DATA, ignore_errors=True)

if __name__ == "__main__":
    run()
    print("FAILURES:", fails) if fails else print("ALL GS-247 E2E CHECKS PASSED")
    sys.exit(1 if fails else 0)
