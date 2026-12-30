"""Build the globalhistory.app-only Website View and preserve its 3D globe."""
import json
import os
import re
import shutil


def add_globalhistory_web(site, dest):
    if site["folder"] != "globalhistory":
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

    out = os.path.join(dest, "globalhistory-web")
    os.makedirs(out, exist_ok=True)
    for name in ("web.js", "web.css", "globe.js", "pres.js"):
        shutil.copyfile(os.path.join(here, name), os.path.join(out, name))
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(sites, "shared-presentation", name), os.path.join(out, name))
    for name in ("img", "vendor", "data"):
        shutil.copytree(os.path.join(here, name), os.path.join(out, name), dirs_exist_ok=True)

    with open(os.path.join(sites, "site-layers.json"), encoding="utf-8") as f:
        layers = json.load(f)["globalhistory"]
    existing = []
    for row in layers:
        if row["group"] != "history-archaeology":
            raise SystemExit("globalhistory.app may contain only History and Archaeology layers")
        key = row["attrs"].split()[0].split("=", 1)[1]
        existing.append({"id": key, "name": row["name"]})
    write(os.path.join(out, "data", "existing-layers.json"),
          json.dumps(existing, ensure_ascii=False, separators=(",", ":")))

    globe = read(os.path.join(dest, "index.html"))
    for name in ("cesium.js", "nuke-history.js", "effects-radius.js"):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(icons|images|sounds)/""", r"\1/\2/", source)
            if updated != source:
                write(path, updated)

    welcome_path = os.path.join(dest, "welcome.js")
    welcome = read(welcome_path)
    anchor = "  function open(opts) {\n"
    if welcome.count(anchor) != 1:
        raise SystemExit("Could not configure History globe Layers sidebar")
    guard = r"""  var ghPreselected = (function () {
    try {
      var params = new URLSearchParams(root.location.search);
      return Boolean(params.get("layer") || params.get("on") || params.get("layers"));
    } catch (e) { return false; }
  })();
  var ghLayersAllowed = false;
  if (ghPreselected) {
    document.addEventListener("click", function (event) {
      if (!event.isTrusted || !event.target || !event.target.closest) return;
      if (event.target.closest("#open-categories,[data-welcome-open],#open-grid-tester")) ghLayersAllowed = true;
    }, true);
  }
  function open(opts) {
    if (ghPreselected && !ghLayersAllowed) {
      document.documentElement.classList.remove("welcome-pending");
      if (!isOpen()) {
        document.body.classList.remove("welcome-open");
        if (typeof hooks.syncLayers === "function") hooks.syncLayers();
      }
      return;
    }
"""
    write(welcome_path, welcome.replace(anchor, guard, 1))

    early = r"""<script id="gh-preselected-layers">
(function () {
  var q = new URLSearchParams(location.search);
  if (!["on","layer","layers"].some(function (k) { return (q.get(k) || "").trim(); })) return;
  var html = document.documentElement;
  html.classList.add("gh-layers-collapsed");
  window.addEventListener("click", function (e) {
    if (e.isTrusted && e.target && e.target.closest && e.target.closest("#open-categories,[data-welcome-open],#open-grid-tester")) {
      html.classList.remove("gh-layers-collapsed");
    }
  }, true);
})();
</script>"""
    css = read(os.path.join(here, "globe-style.html"))
    globe = globe.replace("<head>", "<head>\n" + early, 1)
    bridge = '<script id="gh-globe-bridge" data-version="%s" src="/globalhistory-web/globe.js?v=%s"></script>' % (version, version)
    globe, count = re.subn(r'(<script src="/map-link\.js[^"]*"></script>)', lambda m: m.group(1) + "\n  " + bridge, globe, count=1)
    if count != 1:
        raise SystemExit("Could not attach History bridge to the globe")
    globe = globe.replace("</head>", css + "</head>", 1)

    # Remove outbound anchors from this site's generated globe document.
    def strip_link(m):
        tag = m.group(0)
        if re.search(r"""\bhref\s*=\s*["'](?:https?:)?//""", tag, re.I):
            tag = re.sub(r"""\s+href\s*=\s*["'][^"']*["']""", "", tag, flags=re.I)
            tag = re.sub(r"""\s+target\s*=\s*["'][^"']*["']""", "", tag, flags=re.I)
        return tag
    globe = re.sub(r"<a\b[^>]*>", strip_link, globe, flags=re.I)

    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)
    web = read(os.path.join(here, "index.html")).replace("__VERSION__", version)
    write(os.path.join(dest, "index.html"), web)
    write(os.path.join(dest, "app", "index.html"), web)
