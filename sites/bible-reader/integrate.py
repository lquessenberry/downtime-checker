"""Build the globalbiblehistory-only Website View. Called after the normal globe build."""
import glob
import json
import os
import re
import shutil
import subprocess


def add_bible_reader(site, dest):
    if site["folder"] != "globalbiblehistory":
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

    def load(rel):
        with open(os.path.join(dest, rel), encoding="utf-8") as f:
            return json.load(f)

    def dump(name, data):
        write(os.path.join(dest, "bible-reader", "data", name),
              json.dumps(data, ensure_ascii=False, separators=(",", ":")))

    subprocess.run(["node", os.path.join(here, "extract.js"), dest,
                    os.path.join(sites, "site-layers.json"), version], check=True)
    out = os.path.join(dest, "bible-reader")
    for name in ("reader.js", "studies.js", "reader.css", "globe.js", "presentation.js", "presentation.css", "daniel-70-weeks-timeline.svg"):
        shutil.copyfile(os.path.join(here, name), os.path.join(out, name))
    os.makedirs(os.path.join(out, "vendor"), exist_ok=True)
    for name in ("leaflet.js", "leaflet.css", "LICENSE"):
        shutil.copyfile(os.path.join(here, "vendor", name), os.path.join(out, "vendor", name))

    # Local vector coastlines derived from public-domain Natural Earth data.
    shutil.copyfile(os.path.join(here, "coastline.json"), os.path.join(out, "data", "world.json"))

    catalog = load("bible-reader/data/catalog.json")
    layers = catalog["layers"]
    index, seen = [], set()

    def clean(v):
        if not isinstance(v, str):
            return ""
        v = re.sub(r"<[^>]*>", " ", v)
        v = re.sub(r"(?:https?://|www\.)\S+", "", v)
        return re.sub(r"\s+", " ", v).strip()

    def add(layer, obj, entry=None, kind=None):
        if layer not in layers or not isinstance(obj, dict):
            return
        title = ""
        for k in ("name", "title", "prophecy", "topic", "n", "label", "event"):
            if isinstance(obj.get(k), str) and obj[k]:
                title = clean(obj[k])
                break
        if not title:
            return
        parts = []
        for k in ("dateLabel", "dl", "dates", "desc", "description", "summary", "hText",
                  "story", "text", "history", "context", "migration", "sRef", "ref",
                  "scripture", "ot", "nt", "fulfillment", "mn"):
            val = clean(obj.get(k))
            if val and val not in parts:
                parts.append(val)
        text = " · ".join(parts)[:420]
        category = layers[layer]["category"]
        if not kind:
            if layer in ("bp-rev-seven-eras", "btl-seven-churches-compare", "be-churches"):
                kind = "Church"
            elif category == "bible-prophecy":
                kind = "Prophecy"
            elif category == "bible-timeline" or "play" in layer:
                kind = "Timeline"
            elif "lat" in obj or "la" in obj or "center" in obj:
                kind = "Place"
            else:
                kind = "Study"
        key = (layer, title.lower())
        if key in seen:
            return
        seen.add(key)
        row = [kind, title, text, layer]
        if entry is not None:
            row.append(entry)
        index.append(row)

    def walk(layer, data, kind=None, depth=0):
        if depth > 8:
            return
        if isinstance(data, list):
            for item in data:
                walk(layer, item, kind, depth + 1)
        elif isinstance(data, dict):
            add(layer, data, kind=kind)
            for k, v in data.items():
                if k in ("ring", "rings", "coords", "coordinates", "lines", "polys", "path",
                         "points", "visuals", "sceneImages", "images", "historicalVisuals", "cityVisuals"):
                    continue
                if isinstance(v, (list, dict)):
                    walk(layer, v, kind, depth + 1)

    special = {"bp-rev-seven-eras", "bp-nebuchadnezzar-kingdoms", "bp-daniel-70-weeks",
               "bp-daniel-11-north-south", "bp-1260-prophecy", "bp-jesus-fulfilled-prophecies"}
    for layer in layers:
        data = load("bible-reader/data/" + layer + ".json")
        for i, e in enumerate(data.get("entries") or []):
            exact = layer not in special and not layer.startswith("btl-") and data.get("geometry") is None
            add(layer, e, i if exact else None)

    mappings = [
        ("bible-tools/data/seven-churches-compare.json", "bp-rev-seven-eras", "Church"),
        ("bible-release5/data/prophecy-kingdoms-unified.json", "bp-nebuchadnezzar-kingdoms", "Prophecy"),
        ("bible-release5/data/daniel-70-weeks.json", "bp-daniel-70-weeks", "Prophecy"),
        ("bible-release5/data/prophecy-daniel11.json", "bp-daniel-11-north-south", "Prophecy"),
        ("bible-release5/data/prophecy-1260.json", "bp-1260-prophecy", "Prophecy"),
        ("bible-release5/data/battles-campaigns.json", "bp-battles-animated", None),
        ("bible-release5/data/exodus-routes.json", "bp-exodus-routes", None),
        ("bible-release3/data/archaeology.json", "ba-archaeology", "Place"),
        ("bible-release3/data/natural-events.json", "ba-natural-events", None),
        ("bible-atlas/data/roads.json", "ba-roads", "Place"),
        ("bible-atlas/data/waters.json", "ba-waters", "Place"),
        ("bible-atlas/data/boundaries.json", "ba-land-bounds", "Place"),
        ("bible-atlas/data/gazetteer.json", "ba-gazetteer", "Place"),
        ("bible-release3/data/nations-languages.json", "ba-table-of-nations", None),
    ]
    for f in sorted(glob.glob(os.path.join(dest, "bible-tools", "data", "*.json"))):
        base = os.path.basename(f)[:-5]
        layer = "btl-" + base
        if layer in layers and base != "seven-churches-compare":
            mappings.append(("bible-tools/data/" + base + ".json", layer, None))
    for f in sorted(glob.glob(os.path.join(dest, "bible-world-kingdoms", "data", "*.json"))):
        mappings.append(("bible-world-kingdoms/data/" + os.path.basename(f),
                         "bt-wk-" + os.path.basename(f)[:-5], "Place"))
    for rel, layer, kind in mappings:
        data = load(rel)
        if rel.endswith("gazetteer.json"):
            data = data["places"]
        elif rel.endswith("genealogy.json"):
            # The full genealogy is searchable inside its own study tool.
            data = {k: v for k, v in data.items() if k in ("lineages", "lifespans")}
        walk(layer, data, kind)

    for layer, d in load("bible-atlas/data/events.json")["layers"].items():
        for i, e in enumerate(d.get("pins", [])):
            add(layer, e, i)
    for layer, d in load("bible-atlas/data/journeys.json")["journeys"].items():
        for i, e in enumerate(d.get("stops", [])):
            add(layer, e, i)
    early = load("bible-release3/data/early-church.json")
    walk("ba-early-church", early.get("church", []), "Church")
    walk("ba-manuscripts", early.get("manuscripts", []))
    walk("ba-languages", load("bible-release3/data/nations-languages.json").get("languages", []))
    bonus = load("bible-release5/data/bonus-atlas.json")
    for key, layer in (("solomonDistricts", "bp-solomon-districts"), ("fortifiedCities", "bp-solomon-districts"),
                       ("leviticalCities", "bp-levitical-cities"), ("deportations", "bp-deportations"),
                       ("romanLegions", "bp-roman-legions")):
        walk(layer, bonus.get(key, []))
    jesus = load("bible-release5/data/prophecy-jesus-fulfilled.json")
    for p in jesus["prophecies"]:
        add("bp-jesus-fulfilled-prophecies", p, "p" + str(p["number"]), "Prophecy")
    for i, p in enumerate(jesus["locations"]):
        add("bp-jesus-fulfilled-prophecies", p, i, "Place")
    dump("search.json", index)

    globe = read(os.path.join(dest, "index.html"))
    church_path = os.path.join(dest, "church-ages.js")
    church = read(church_path)
    old = "'<figure><img src=\"' + esc(im.src) + '\" alt=\"'"
    new = ("'<figure><img src=\"' + esc(im.src && !/^(?:https?:)?\\/\\//.test(im.src) && !im.src.startsWith('data:') "
           "? im.src.split('?')[0] + '?v=" + version + "' : im.src) + '\" alt=\"'")
    if old not in church:
        raise SystemExit("Could not add cache version to church-ages images")
    write(church_path, church.replace(old, new, 1))

    # The globe now lives in a nested directory. Resolve its few relative assets
    # from the site root, changing only this site's generated copies.
    for name in ("cesium.js", "nuke-history.js", "effects-radius.js"):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(icons|images|sounds)/""", r"\1/\2/", source)
            if updated != source:
                write(path, updated)

    # Open preselected Bible studies with the left Layers sidebar collapsed.
    welcome_path = os.path.join(dest, "welcome.js")
    welcome = read(welcome_path)
    anchor = "  function open(opts) {\n"
    if welcome.count(anchor) != 1:
        raise SystemExit("Could not configure Bible globe Layers sidebar")
    guard = r"""  var gbhPreselected = (function () {
    try {
      var params = new URLSearchParams(root.location.search);
      return Boolean(params.get("layer") || params.get("on"));
    } catch (e) { return false; }
  })();
  var gbhLayersAllowed = false;
  if (gbhPreselected) {
    document.addEventListener("click", function (event) {
      if (!event.isTrusted || !event.target || !event.target.closest) return;
      if (event.target.closest("#open-categories,[data-welcome-open],#open-grid-tester")) gbhLayersAllowed = true;
    }, true);
  }
  function open(opts) {
    if (gbhPreselected && !gbhLayersAllowed) {
      document.documentElement.classList.remove("welcome-pending");
      if (!isOpen()) {
        document.body.classList.remove("welcome-open");
        if (typeof hooks.syncLayers === "function") hooks.syncLayers();
      }
      return;
    }
"""
    welcome = welcome.replace(anchor, guard, 1)
    write(welcome_path, welcome)

    css = """<style id="gbh-website-view-style">
.hud-top #gbh-website-view{display:inline-flex!important;align-items:center;justify-content:center;gap:5px;flex:0 0 auto;white-space:nowrap;padding:7px 13px;margin:0 8px;border:1px solid #f3d58a;border-radius:20px;background:linear-gradient(180deg,#f1d388,#d3a542);color:#1c1405!important;font:700 12px/1.2 system-ui,sans-serif;text-decoration:none;box-shadow:0 0 14px #e2b85755;pointer-events:auto;position:relative;z-index:5}
.hud-top #gbh-website-view:hover,.hud-top #gbh-website-view:focus-visible{background:#ffe6a6;outline:2px solid #fff0c2;outline-offset:2px}
@media(max-width:800px){
.hud-top{flex-wrap:nowrap!important;gap:3px!important;padding-left:6px!important;padding-right:6px!important}
.hud-top .brand{flex:1 1 0!important;min-width:0!important;gap:3px!important}
.hud-top .brand .pulse-dot{display:none!important}
.hud-top .brand h1{font-size:11px!important;line-height:1.15!important;white-space:normal!important;letter-spacing:0!important}
.hud-top .brand .brand-line{white-space:normal!important}
.hud-top #clock{display:none!important}
.hud-top #gbh-website-view{padding:6px 8px;margin:0 2px;font-size:11px;gap:2px}
.hud-top .mobile-nav{margin-left:2px!important;gap:3px!important}
.hud-top .mobile-nav button{flex:0 0 32px!important;width:32px!important;min-width:32px!important}
}
@media(max-width:360px){
.hud-top #gbh-website-view{padding:4px 6px;font-size:10px;white-space:normal;max-width:76px;line-height:1.1}
.hud-top .mobile-nav button{flex-basis:29px!important;width:29px!important;min-width:29px!important}
}
</style>
"""
    bridge = '<script id="gbh-globe-bridge" data-version="%s" src="/bible-reader/globe.js?v=%s"></script>' % (version, version)
    pattern = r'(<script src="/map-link\.js[^"]*"></script>)'
    globe, count = re.subn(pattern, lambda m: m.group(1) + "\n  " + bridge, globe, count=1)
    if count != 1:
        raise SystemExit("Could not attach Website View bridge to the globe")
    globe = globe.replace("</head>", css + "</head>", 1)
    # /app/globe/ is the public route. Some hosting configurations serve the main
    # document for every /app/ subpath; the reader then redirects to /globe/.
    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)
    reader = read(os.path.join(here, "index.html")).replace("__VERSION__", version)
    write(os.path.join(dest, "index.html"), reader)
    # Creating app/globe/ also creates the app/ directory. Without its own index,
    # nginx serves that directory directly and returns 403 for /app/.
    write(os.path.join(dest, "app", "index.html"), reader)
