"""Build the globalwarhistory.app-only Website View while preserving its 3D globe."""
import json
import os
import re
import shutil


def add_war_web(site, dest):
    if site["folder"] != "globalwarhistory":
        return
    here = os.path.dirname(os.path.abspath(__file__))
    sites = os.path.dirname(here)
    version = site["v"]

    def read(path):
        with open(path, encoding="utf-8") as f:
            return f.read()

    def write(path, text):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)

    out = os.path.join(dest, "globalwarhistory-web")
    os.makedirs(out, exist_ok=True)
    for name in ("web.js", "web.css", "globe.js", "globe-layers.js", "pres.js"):
        shutil.copyfile(os.path.join(here, name), os.path.join(out, name))
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(sites, "shared-presentation", name), os.path.join(out, name))
    for name in ("img", "vendor", "data"):
        shutil.copytree(os.path.join(here, name), os.path.join(out, name), dirs_exist_ok=True)

    with open(os.path.join(sites, "site-layers.json"), encoding="utf-8") as f:
        rows = json.load(f)["globalwarhistory"]
    allowed = {}
    for row in rows:
        attr, value = row["attrs"].split()[0].split("=", 1)
        allowed[value] = row

    # Keep only this site's extra layers and place every retained layer under
    # Conflict or History. This changes only the generated war-site files.
    reg_path = os.path.join(dest, "extra-layers-registry.js")
    reg_text = read(reg_path)
    marker = "window.GSX_REGISTRY = "
    start = reg_text.index(marker) + len(marker)
    reg, end = json.JSONDecoder().raw_decode(reg_text[start:])
    kept = []
    for layer in reg["layers"]:
        row = allowed.get(layer["key"])
        if row:
            layer = dict(layer)
            layer["group"] = row["group"]
            layer["credit"] = ""
            layer.pop("note", None)
            kept.append(layer)
    reg["layers"] = kept
    reg["newGroups"] = [g for g in reg.get("newGroups", []) if g.get("id") in ("history-archaeology", "conflict-military")]
    write(reg_path, reg_text[:start] + json.dumps(reg, ensure_ascii=False, separators=(",", ":")) + reg_text[start + end:])

    # Register definitions before the sidebar is built, then attach the loader.
    layer_js = read(os.path.join(out, "globe-layers.js"))
    split = "  var esc = function"
    if split not in layer_js:
        raise SystemExit("globalwarhistory: globe layer split missing")
    # The definitions are duplicated into the registry at build time below.
    defs = [
        {"key": "war-web-conflicts", "name": "World Wars and Battles", "group": "conflict-military",
         "color": "#f97316", "warGroup": "Conflict", "desc": "Wars and battles from antiquity to the present."},
        {"key": "war-web-history", "name": "Military History and Historical Context", "group": "history-archaeology",
         "color": "#60a5fa", "warGroup": "History", "desc": "Commanders, treaties, military innovations, and the history of the Khazar Khaganate."},
    ]
    with open(os.path.join(here, "data", "index.json"), encoding="utf-8") as f:
        entries = json.load(f)["entries"]
    for d in defs:
        d.update({"sub": "War History", "kind": "war-web", "credit": "",
                  "count": sum(1 for e in entries if e["layer"] == d["warGroup"])})
        reg["layers"].append(d)
    write(reg_path, reg_text[:start] + json.dumps(reg, ensure_ascii=False, separators=(",", ":")) + reg_text[start + end:])

    welcome_path = os.path.join(dest, "welcome.js")
    welcome = read(welcome_path)
    welcome = welcome.replace('title: "CONFLICT & MILITARY"', 'title: "CONFLICT"')
    welcome = welcome.replace('title: "HISTORY & ARCHAEOLOGY"', 'title: "HISTORY"')
    welcome = welcome.replace('sub: "Ancient ruins, shipwrecks, battles, explorers and fossil sites"',
                              'sub: "Historical battles, campaigns, commanders, and military history"')
    write(welcome_path, welcome)

    for name in ("cesium.js", "nuke-history.js", "effects-radius.js"):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(icons|images|sounds)/""", r"\1/\2/", source)
            if updated != source:
                write(path, updated)

    globe = read(os.path.join(dest, "index.html"))
    globe = globe.replace("<summary class=\"layer-group-head\"><span>CONFLICT &amp; MILITARY</span>",
                          "<summary class=\"layer-group-head\"><span>CONFLICT</span>")
    globe = globe.replace("<summary class=\"layer-group-head\"><span>HISTORY &amp; ARCHAEOLOGY</span>",
                          "<summary class=\"layer-group-head\"><span>HISTORY</span>")

    css = """<style id="war-website-view-style">
html.war-layers-collapsed #welcome,html.war-layers-collapsed aside.rail{display:none!important}
.hud-top #war-website-view{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;white-space:nowrap;padding:7px 13px;margin:0 8px;border:1px solid #e2bd7d;border-radius:20px;background:#e2bd7d;color:#21180a!important;font:700 12px/1.2 system-ui,sans-serif;text-decoration:none;pointer-events:auto;position:relative;z-index:5}
.rail [aria-pressed="true"] .swatch,.rail [aria-pressed="true"] .gsx-swatch,#welcome [aria-pressed="true"] .swatch,#welcome [aria-pressed="true"] .gsx-swatch{background:#22c55e!important;color:#22c55e!important}
.rail [aria-pressed="true"] svg,.rail [aria-pressed="true"] .layer-icon,#welcome [aria-pressed="true"] svg{color:#22c55e!important}
.war-globe-image{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px;margin:6px 0}
.war-globe-read,#war-launch-card a{color:#e2bd7d;font-weight:600}
#war-launch-card{position:fixed;z-index:1200;right:18px;bottom:24px;width:360px;max-width:calc(100vw - 20px);max-height:calc(100dvh - 90px);display:flex;flex-direction:column;background:#1b1915;color:#f1ebdf;border:1px solid #6b5a3d;border-radius:12px;box-shadow:0 15px 45px #000a;overflow:hidden;font:14px/1.45 system-ui,sans-serif}
.war-card-head{display:flex;align-items:center;gap:5px;padding:9px 10px;background:#292319;cursor:move;touch-action:none;user-select:none;flex:none}
.war-card-head strong{flex:1;min-width:0;font:600 16px/1.3 Georgia,serif}
.war-card-head button{width:30px;height:30px;flex:none;border:1px solid #514533;border-radius:6px;background:#1b1915;color:#f1ebdf;cursor:pointer}
.war-card-body{padding:12px;overflow:auto;flex:1;min-height:0}
.war-card-body img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:7px}
.war-card-body p{margin:8px 0}.war-card-meta{color:#e2bd7d;font-weight:600}
.war-card-resize{position:absolute;right:0;bottom:0;width:24px;height:24px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 50%,#a88b59 52%,transparent 62%)}
#war-launch-card.war-min{height:auto!important}#war-launch-card.war-min .war-card-body,#war-launch-card.war-min .war-card-resize{display:none}
#war-launch-card.war-full{inset:0!important;left:0!important;top:0!important;width:100vw!important;max-width:none;height:100dvh!important;max-height:none;border-radius:0}
@media(max-width:800px){
.hud-top{flex-wrap:nowrap!important;gap:3px!important;padding-left:6px!important;padding-right:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important}
.hud-top .brand h1{font-size:11px!important;line-height:1.15!important;white-space:normal!important}
.hud-top #clock{display:none!important}
.hud-top #war-website-view{padding:6px 8px;margin:0 2px;font-size:11px}
#war-launch-card{right:10px;left:10px;bottom:12px;width:auto;max-height:55dvh}
}
@media(max-width:600px){
.hud-top{display:flex!important;flex-wrap:wrap!important;height:auto!important;padding-top:6px!important;padding-bottom:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important;overflow:hidden}
.hud-top .brand h1{font-size:14px!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis}
.hud-top #war-website-view{margin-left:auto!important}
.hud-top .mobile-nav{flex:0 0 100%!important;width:100%!important;justify-content:space-between!important;margin:2px 0 0!important}
}
</style>
"""
    early = read(os.path.join(here, "globe-start.html"))
    assert "<head>" in globe
    globe = globe.replace("<head>", "<head>\n" + early, 1)
    globe = globe.replace("</head>", css + "</head>", 1)
    m = re.search(r'<script src="/custom-packs-loader\.js[^"]*"></script>', globe)
    if not m:
        raise SystemExit("globalwarhistory: custom packs script missing")
    globe = globe[:m.end()] + '\n  <script src="/globalwarhistory-web/globe-layers.js?v=%s"></script>' % version + globe[m.end():]
    bridge = '<script id="war-globe-bridge" src="/globalwarhistory-web/globe.js?v=%s" defer></script>' % version
    globe = globe.replace("</body>", "  " + bridge + "\n</body>", 1)
    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)
    web = read(os.path.join(here, "index.html")).replace("__VERSION__", version)
    write(os.path.join(dest, "index.html"), web)
    write(os.path.join(dest, "app", "index.html"), web)
