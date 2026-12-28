"""Build the sdr-mesh.app-only Website View while preserving its 3D globe."""
import json
import os
import re
import shutil


def add_sdrmesh_web(site, dest):
    if site["folder"] != "sdr-mesh":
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

    out = os.path.join(dest, "sdrmesh-web")
    os.makedirs(out, exist_ok=True)
    for name in os.listdir(here):
        src = os.path.join(here, name)
        if os.path.isfile(src) and name.endswith((".js", ".css", ".json")):
            shutil.copyfile(src, os.path.join(out, name))
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(os.path.dirname(here), "shared-presentation", name), os.path.join(out, name))
    for name in ("img", "vendor", "fallback"):
        src = os.path.join(here, name)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(out, name), dirs_exist_ok=True)

    import gzip
    with gzip.open(os.path.join(out, "fallback", "mesh.json.gz"), "rb") as f:
        mesh_json = f.read()
    with open(os.path.join(out, "fallback", "mesh.json"), "wb") as f:
        f.write(mesh_json)

    globe = read(os.path.join(dest, "index.html"))
    for name in ("cesium.js", "effects-radius.js"):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(icons|images|sounds)/""", r"\1/\2/", source)
            if updated != source:
                write(path, updated)

    css = """<style id="sm-website-view-style">
html.sm-layers-collapsed #welcome,html.sm-layers-collapsed aside.rail{display:none!important}
.hud-top #sm-website-view{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;white-space:nowrap;padding:7px 13px;margin:0 8px;border:1px solid #8ee0b5;border-radius:20px;background:#8ee0b5;color:#082016!important;font:700 12px/1.2 system-ui,sans-serif;text-decoration:none;pointer-events:auto;position:relative;z-index:5}
.sm-active,.sm-active svg,.sm-active .layer-icon{color:#22c55e!important}
.sm-active svg{stroke:currentColor}
@media(max-width:800px){
.hud-top{flex-wrap:nowrap!important;gap:3px!important;padding-left:6px!important;padding-right:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important}
.hud-top #clock{display:none!important}
.hud-top #sm-website-view{padding:6px 8px;margin:0 2px;font-size:11px}
}
@media(max-width:600px){
.hud-top{display:flex!important;flex-wrap:wrap!important;height:auto!important;padding-top:6px!important;padding-bottom:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important;overflow:hidden}
.hud-top .brand h1{font-size:14px!important;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis}
.hud-top #sm-website-view{margin-left:auto!important}
.hud-top .mobile-nav{flex:0 0 100%!important;width:100%!important;justify-content:space-between!important;margin:2px 0 0!important}
}
</style>
"""
    early = read(os.path.join(here, "globe-start.html"))
    assert "<head>" in globe
    globe = globe.replace("<head>", "<head>\n" + early, 1)
    feed = ""
    if os.path.isfile(os.path.join(here, "feeds.js")):
        feed = '<script id="sm-feed-fallback" src="/sdrmesh-web/feeds.js?v=%s"></script>\n' % version
    bridge = ('<script src="/sdrmesh-web/catalog.js?v=%s" defer></script>\n'
              '<script id="sm-globe-bridge" src="/sdrmesh-web/globe.js?v=%s" defer></script>') % (version, version)
    globe = globe.replace(early, early + feed, 1)
    globe = globe.replace("</head>", css + "</head>", 1)
    globe = globe.replace("</body>", "  " + bridge + "\n</body>", 1)
    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)

    # Keep the original popup helpers for native radio windows, excluding the
    # Website View's own windows, which provide their own controls.
    helpers = []
    for name, marker in (
        ("drag-popups.js", 'var EXCLUDE = "'),
        ("fullscreen-popups.js", 'var SKIP_CARD = "'),
        ("popup-resize.js", 'var EXCLUDE = ['),
    ):
        source = read(os.path.join(dest, name))
        assert marker in source, name
        addition = '".sm-window", ".zoom-controls", ".active-row", ".map-wrap", ' if marker.endswith("[") else ".sm-window, .zoom-controls, .active-row, .map-wrap, "
        source = source.replace(marker, marker + addition, 1)
        write(os.path.join(out, name), source)
        helpers.append("/sdrmesh-web/" + name + "?v=" + version)

    styles = ["sdr-popup.css", "sdr-rf-layers.css", "mesh-chat.css", "community-layers.css"]
    style_html = "\n".join('<link rel="stylesheet" href="/%s?v=%s">' % (n, version) for n in styles)
    names = ["sdr-driver.js", "sdr-remote-bridge.js", "sdr-layers.js", "sdr-popup.js",
             "sdr-mayhem.js", "sdr-workbench-extras.js", "sdr-tx.js", "sdr-scanbank.js",
             "sdr-rf-layers.js", "mesh-chat.js", "community-layers.js"]
    scripts = ["/" + n + "?v=" + version for n in names] + helpers
    rf = "".join(
        '<button type="button" class="layer gsr-rail-layer" data-sdr-toggle="%s" data-rf-layer="%s" aria-pressed="false"></button>' % (k, k)
        for k in ("hfspots", "repeaters", "rfcov")
    )
    script_html = ""
    if feed:
        script_html += feed
    script_html += '<script src="/sdrmesh-web/catalog.js?v=%s"></script>\n' % version
    script_html += '<script type="application/json" id="sm-scripts">%s</script>' % json.dumps(scripts)

    web = read(os.path.join(here, "index.html"))
    web = web.replace("__STYLES__", style_html).replace("__SCRIPTS__", script_html).replace("__RF_BUTTONS__", rf)
    web = web.replace("__VERSION__", version)
    write(os.path.join(dest, "index.html"), web)
    write(os.path.join(dest, "app", "index.html"), web)

    # The mobile globe registers /sw.js. Satellite builds omit the old splash
    # service worker, so provide a non-caching worker for this site.
    write(os.path.join(dest, "sw.js"), """/* sdr-mesh.app: network-only service worker; no cached splash assets. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('gs-splash-') === 0; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
""")

    backend = os.path.join(here, "backend.py")
    if os.path.isfile(backend):
        import importlib.util
        spec = importlib.util.spec_from_file_location("sdrmesh_backend", backend)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mod.patch(dest)
