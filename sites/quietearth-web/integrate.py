"""Build the quietearth.app-only Website View while preserving its 3D globe."""
import os
import re
import shutil
import subprocess


def add_quietearth_web(site, dest):
    if site["folder"] != "quietearth":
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

    out = os.path.join(dest, "quietearth-web")
    os.makedirs(out, exist_ok=True)
    subprocess.run(["node", os.path.join(here, "extract.js"), dest,
                    os.path.join(sites, "site-layers.json"),
                    os.path.join(out, "catalog.json")], check=True)
    for name in ("data.js", "web.js", "web.css", "globe.js", "pres.js"):
        shutil.copyfile(os.path.join(here, name), os.path.join(out, name))
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(sites, "shared-presentation", name), os.path.join(out, name))
    for name in ("img", "vendor", "fallback"):
        src = os.path.join(here, name)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(out, name), dirs_exist_ok=True)

    globe = read(os.path.join(dest, "index.html"))
    # Nested globe routes must resolve relative assets from the site root.
    for name in ("cesium.js", "nuke-history.js", "effects-radius.js"):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(icons|images|sounds)/""", r"\1/\2/", source)
            if updated != source:
                write(path, updated)

    css = """<style id="qe-website-view-style">
html.qe-layers-collapsed #welcome,html.qe-layers-collapsed aside.rail{display:none!important}

.hud-top #qe-website-view{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;white-space:nowrap;padding:7px 13px;margin:0 8px;border:1px solid #8ee0b5;border-radius:20px;background:#8ee0b5;color:#082016!important;font:700 12px/1.2 system-ui,sans-serif;text-decoration:none;pointer-events:auto;position:relative;z-index:5}
@media(max-width:800px){
.hud-top{flex-wrap:nowrap!important;gap:3px!important;padding-left:6px!important;padding-right:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important}
.hud-top .brand h1{font-size:11px!important;line-height:1.15!important;white-space:normal!important}
.hud-top #clock{display:none!important}
.hud-top #qe-website-view{padding:6px 8px;margin:0 2px;font-size:11px}
}
@media(max-width:600px){
.hud-top{display:flex!important;flex-wrap:wrap!important;height:auto!important;padding-top:6px!important;padding-bottom:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important;overflow:hidden}
.hud-top .brand h1{font-size:14px!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis}
.hud-top #qe-website-view{margin-left:auto!important}
.hud-top .mobile-nav{flex:0 0 100%!important;width:100%!important;justify-content:space-between!important;margin:2px 0 0!important}
}
</style>
"""
    early = read(os.path.join(here, "globe-start.html"))
    assert "<head>" in globe
    globe = globe.replace("<head>", "<head>" + chr(10) + early, 1)
    bridge = '<script id="qe-globe-bridge" src="/quietearth-web/globe.js?v=%s" defer></script>' % version
    globe = globe.replace("</head>", css + "</head>", 1)
    globe = globe.replace("</body>", "  " + bridge + "\n</body>", 1)
    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)
    web = read(os.path.join(here, "index.html")).replace("__VERSION__", version)
    write(os.path.join(dest, "index.html"), web)
    write(os.path.join(dest, "app", "index.html"), web)
