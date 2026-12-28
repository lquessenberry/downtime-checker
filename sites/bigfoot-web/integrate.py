"""Build the globalbigfootsightings.app-only Website View and preserve its 3D globe."""
import json
import os
import re
import shutil


def add_bigfoot_web(site, dest):
    if site["folder"] != "globalbigfootsightings":
        return
    here = os.path.dirname(os.path.abspath(__file__))
    version = site["v"]

    def read(path):
        with open(path, encoding="utf-8") as f:
            return f.read()

    def write(path, text):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)

    out = os.path.join(dest, "bigfoot-web")
    os.makedirs(out, exist_ok=True)
    for name in ("web.js", "web.css", "globe.js", "pres.js"):
        shutil.copyfile(os.path.join(here, name), os.path.join(out, name))
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(os.path.dirname(here), "shared-presentation", name), os.path.join(out, name))
    for name in ("img", "vendor", "data"):
        shutil.copytree(os.path.join(here, name), os.path.join(out, name), dirs_exist_ok=True)

    globe = read(os.path.join(dest, "index.html"))
    for name in ("cesium.js", "nuke-history.js", "effects-radius.js"):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(icons|images|sounds)/""", r"\1/\2/", source)
            if updated != source:
                write(path, updated)

    # Give the 3D globe the same local UFO snapshot, so this preserved layer
    # remains playable without depending on the external report service.
    para_path = os.path.join(dest, "paranormal.js")
    para = read(para_path)
    start = para.index("  async function loadUfo(token) {")
    end = para.index("  async function loadBigfootIndex() {", start)
    replacement = """  async function loadUfo(token) {
    const body = await getJson("/bigfoot-web/data/ufo.json?v=%s");
    if (token !== st.ufo.token) return null;
    return body.rows.map(function (r) {
      const shape = body.shapes[r[3]] || "";
      return {
        paranormal: true, layer: "ufo", kind: META.ufo.kind,
        name: shape || "Report", lat: r[0], lon: r[1], when: r[2],
        shape: shape, duration: durationText(r[4]),
        place: body.countries[r[5]] || "",
        credit: "City-level report."
      };
    });
  }

""" % version
    write(para_path, para[:start] + replacement + para[end:])

    early = read(os.path.join(here, "globe-start.html"))
    css = """<style id="bf-website-view-style">
html.bf-layers-collapsed #welcome,html.bf-layers-collapsed aside.rail{display:none!important}
#bf-website-view{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;white-space:nowrap;padding:7px 13px;margin:0 8px;border:1px solid #b7d99a;border-radius:20px;background:#b7d99a;color:#10200f!important;font:700 12px/1.2 system-ui,sans-serif;text-decoration:none;pointer-events:auto;position:relative;z-index:23}
.rail button[aria-pressed="true"] .swatch,.rail button.on .swatch{background:#22c55e!important;color:#22c55e!important}
@media(max-width:800px){#bf-website-view{padding:6px 8px;margin:0 2px;font-size:11px}}
</style>
"""
    assert "<head>" in globe
    globe = globe.replace("<head>", "<head>\n" + early, 1)
    globe = globe.replace("</head>", css + "</head>", 1)
    bridge = '<script id="bf-globe-bridge" src="/bigfoot-web/globe.js?v=%s" defer></script>' % version
    globe = globe.replace("</body>", "  " + bridge + "\n</body>", 1)
    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)
    web = read(os.path.join(here, "index.html")).replace("__VERSION__", version)
    write(os.path.join(dest, "index.html"), web)
    write(os.path.join(dest, "app", "index.html"), web)
