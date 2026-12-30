#!/usr/bin/env python3
"""Read what the globe app displays, straight from its code (read-only).

build_seed.py imports this to fill the display fields the CMS needs to serve the app
(picker order, swatches, legends, loader module, fly-to views, refresh cadence, render
config). Every table here is parsed from globalstatus/** so the seed follows the app;
the few facts that only exist as code (which module draws a key) are listed with the
file and line they come from. See cms/docs/APP-DISPLAY-CONTRACT.md.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GS = ROOT / "globalstatus"


def _read(name):
    return (GS / name).read_text(encoding="utf-8")


def _js_list(src, start_pat):
    """Strings inside the first [...] after start_pat."""
    m = re.search(start_pat + r"\s*\[(.*?)\]", src, re.S)
    return re.findall(r'"([^"]+)"', m.group(1)) if m else []


def _num(expr):
    """Evaluate a numeric JS literal like `30 * 60e3` or `144.39e6` (digits and * / + - only)."""
    expr = expr.strip()
    if not re.fullmatch(r"[0-9eE.\s*/+()-]+", expr):
        return None
    try:
        v = eval(expr, {"__builtins__": {}}, {})  # noqa: S307 - digits and operators only
        return int(v) if float(v).is_integer() else v
    except Exception:  # pragma: no cover
        return None


# ---------------------------------------------------------------- built-in layers (cesium.js)
# cesium.js setLayer() dispatches each built-in key to the module that draws it
# (cesium.js:2251-2283, *_KEYS arrays at cesium.js:154-165). Keys not in a list are drawn
# by cesium.js itself (live entity layers, outages, hunger, conflicts, scanners, day/night).
KEY_LISTS = {
    "SPACE_KEYS": "GsaSpaceWeather", "INFRA_KEYS": "GsaInfra", "FIREARMS_KEYS": "GsaFirearms",
    "CCW_KEYS": "GsaCcw", "MILITIAS_KEYS": "GsaMilitias", "INTERNET_KEYS": "GsaInternet",
    "TFR_KEYS": "GsaTfr", "DELAYS_KEYS": "GsaDelays", "AIRQUALITY_KEYS": "GsaAirQuality",
    "POWERLINES_KEYS": "GsaPowerLines", "PARANORMAL_KEYS": "GsaParanormal",
    "USPOP_KEYS": "GsaUsPop",
}
SPECIAL_MODULE = {"effects": "GsaEffectsRadius", "quakes": "GsaQuakes", "sats": "GsaSats",
                  "worldpop": "GsaWorldPop"}

# Client refresh while a layer is on, in seconds, where cesium.js owns the timer
# (cesium.js:278-293 boot loop, cesium.js:2079-2094 live loops). Modules with their own
# REFRESH_MS / poll tables are parsed below.
CESIUM_REFRESH = {"aircraft": 45, "jamming": 60, "outages": 600, "ukout": 600, "caout": 600, "auout": 600,
                  "ships": 45, "mesh": 60, "disease": 180, "animal": 600, "quakes": 60}

# Snapshot routes each built-in layer reads (router.php routes, module URL constants).
API_PATH = {
    "aircraft": "/api/aircraft", "jamming": "/api/feeds", "outages": "/api/outages",
    "ukout": "/api/outages-uk", "caout": "/api/outages-ca", "auout": "/api/outages-au",
    "hunger": "/api/hunger", "stream": "/api/streams", "conflicts": "/api/conflicts",
    "mesh": "/api/mesh", "disease": "/api/disease", "animal": "/api/animal", "amfm": "/api/amfm",
    "inetusa": "/api/internet-outages", "inetglobal": "/api/internet-outages", "tfr": "/api/faa-tfr",
    "delays": "/api/flight-delays", "airquality": "/api/air-quality", "nwsalerts": "/api/space/nws",
    "hurricanes": "/api/space/hurricanes", "wildfires": "/api/space/wildfires", "rivers": "/api/space/rivers",
    "coastal": "/api/space/coastal", "tsunami": "/api/space/tsunami", "gunsusa": "/api/guns-usa",
    "gunsworld": "/api/guns-world", "ccw": "/api/ccw-reciprocity", "militianational": "/api/militias",
    "militiastate": "/api/militias", "militialocal": "/api/militias", "militiainactive": "/api/militias",
    "airports": "/infra/airports-major.json", "bases": "/infra/military-bases.json",
    "celltowers": "/infra/cell-towers/", "powerplants": "/infra/power-plants/", "police": "/infra/police/",
    "sheriff": "/infra/sheriff/", "fire": "/infra/fire/", "hospitals": "/infra/hospitals/",
    "powerlines": "/infra/power-lines/", "effects": "/sims/nuke-weapons.json",
    "simulator-disease": "/sims/catalog.json", "simulator-chembio": "/sims/catalog.json",
}

# Fly-to views (cesium.js:2102-2108 VIEW_*, layerOverview() at cesium.js:2128-2135).
VIEWS = {"VIEW_US": "-127,22,-65,51", "VIEW_UK": "-9,49.5,2.5,61", "VIEW_CA": "-141,41,-52,72",
         "VIEW_AU": "112,-44,154,-10", "VIEW_WORLD": "-168,-48,150,72", "VIEW_NUKE": "-128,18,-62,54",
         "VIEW_NUKE_PHONE": "-132,-8,-60,56"}

# Legends the app draws from module constants (value -> label, color). Cited in the contract.
LEGENDS = {
    "airports": [["L", "LARGE AIRPORT", "#ffffff"], ["M", "MEDIUM AIRPORT", "#c9dcef"],
                 ["S", "SMALL AIRPORT", "#8fa6bf"], ["W", "SEAPLANE BASE", "#6fc3e8"]],  # infra.js:183-188
    "bases": [["B", "MILITARY BASE", "#c58cff"], ["A", "MILITARY AIRFIELD", "#e0b8ff"],
              ["N", "NAVAL BASE", "#9f7bff"], ["K", "BARRACKS", "#a77ad6"]],  # infra.js:189-196
    "powerplants": [[k, k.capitalize(), c] for k, c in [
        ("coal", "#6b5544"), ("gas", "#ff8c2a"), ("oil", "#d6403a"), ("nuclear", "#c86bff"), ("hydro", "#2f8fff"),
        ("solar", "#ffd83a"), ("wind", "#5fe0d0"), ("other", "#9aa79a")]],  # infra.js:140
    "hospitals": [[str(i), n, c] for i, (n, c) in enumerate([
        ("Not a trauma center", "#ff9ec7"), ("Level I", "#ff2d2d"), ("Level II", "#ff8c1a"), ("Level III", "#ffd400"),
        ("Level IV", "#2fd36b"), ("Level V", "#2fd36b"), ("Pediatric", "#d65cff"), ("State-specific", "#22b8cf")])],  # infra.js:158-160
}


def css_swatches():
    """`.swatch.<cls> { background: ... }` rules from cesium.css."""
    out = {}
    for m in re.finditer(r"^\.swatch\.([a-z0-9-]+)\s*\{([^}]*)\}", _read("cesium.css"), re.M):
        bg = re.search(r"background:\s*([^;]+);", m.group(2))
        if bg:
            out[m.group(1)] = bg.group(1).strip()
    return out


def index_builtins():
    """Built-in toggles in sidebar order: key -> {group, weight, swatch_class, title}."""
    h = _read("index.html")
    out = {}
    for gm in re.finditer(r'<details class="layer-group[^"]*"[^>]*data-layer-group="([^"]+)"[^>]*>(.*?)</details>', h, re.S):
        gid, body = gm.groups()
        n = 0
        for bm in re.finditer(r'<button[^>]*data-(layer|sim)-toggle="([^"]+)"([^>]*)>(.*?)</button>', body, re.S):
            kind, key, attrs, inner = bm.groups()
            title = re.search(r'title="([^"]*)"', attrs)
            sw = re.search(r'class="swatch ([^"]+)"', inner)
            ck = ("simulator-" + key) if kind == "sim" else key
            name = re.sub(r"\s+", " ", re.sub(r"<svg.*?</svg>|<[^>]+>", " ", inner.split('<span class="layer-meta"')[0])).strip()
            out[ck] = {"group": gid, "weight": n, "swatch_class": sw.group(1) if sw else "", "name": name.replace("&amp;", "&"),
                       "title": title.group(1) if title else "", "legacy": key if kind == "sim" else ""}
            n += 1
    return out


def live_style():
    src = _read("cesium.js")
    m = re.search(r"const LIVE_STYLE = \{(.*?)\n\};", src, re.S)
    return {k: c for k, c in re.findall(r'(\w+): \{ color: "(#[0-9a-fA-F]+)"', m.group(1))} if m else {}


def module_of():
    src = _read("cesium.js")
    out = {}
    for const, mod in KEY_LISTS.items():
        for k in _js_list(src, r"const %s =" % const):
            out[k] = mod
    out.update(SPECIAL_MODULE)
    return out


def us_layers():
    return set(_js_list(_read("cesium.js"), r"const US_LAYERS = new Set\("))


def nearby_candidates():
    return set(_js_list(_read("nearby.js"), r"const CANDIDATES ="))


def module_refresh():
    out = {}
    sw = _read("spaceweather.js")
    for key, poll in re.findall(r"\n    (\w+): \{\n      label: \"[^\"]+\",\n      poll: ([^,]+),", sw):
        v = _num(poll)
        if v:
            out[key] = int(round(v / 1000))
    for f, keys in [("internet.js", ["inetusa", "inetglobal"]), ("tfr.js", ["tfr"]), ("delays.js", ["delays"]),
                    ("airquality.js", ["airquality"])]:
        m = re.search(r"REFRESH_MS = ([^;]+);", _read(f))
        if m and _num(m.group(1)):
            for k in keys:
                out[k] = int(_num(m.group(1)) / 1000)
    return out


def credits():
    """Credit text + first link for space-weather layers (spaceweather.js:23-80) and the
    three live credit lines in index.html (jam/air/ship-credit)."""
    out = {}
    sw = _read("spaceweather.js")
    for key, html in re.findall(r"\n    (\w+): \{\n      label: \"[^\"]+\",\n      poll: [^,]+,\n      credit: '([^']*)'", sw):
        href = re.search(r'href="([^"]+)"', html)
        out[key] = (re.sub(r"<[^>]+>", "", html).strip(), href.group(1) if href else "")
    h = _read("index.html")
    for cls, key in [("jam", "jamming"), ("air", "aircraft"), ("ship", "ships")]:
        m = re.search(r'<p class="%s-credit"[^>]*>(.*?)</p>' % cls, h, re.S)
        if m:
            href = re.search(r'href="([^"]+)"', m.group(1))
            out[key] = (re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip(), href.group(1) if href else "")
    return out


def module_layers(file):
    """`const LAYERS = [ { key: ..., ... }, ... ]` rows with every simple property."""
    src = _read(file)
    m = re.search(r"const LAYERS = \[(.*?)\n  \];", src, re.S)
    rows = []
    for line in (m.group(1) if m else "").splitlines():
        if "key:" not in line:
            continue
        row = {}
        for k, v in re.findall(r'(\w+): ("[^"]*"|\[[^\]]*\]|[0-9eE.\s*/+-]+?)(?=,\s*\w+:|\s*\})', line):
            if v.startswith('"'):
                row[k] = v[1:-1]
            elif v.startswith("["):
                row[k] = re.findall(r'"([^"]+)"', v)
            else:
                row[k] = _num(v)
        rows.append(row)
    return rows


def welcome_presets():
    """welcome.js PRESETS: picker id, sidebar group, title, subtitle, view, phone view, icon."""
    src = _read("welcome.js")
    views = {"VIEW_US": VIEWS["VIEW_US"], "VIEW_WORLD": VIEWS["VIEW_WORLD"]}
    m = re.search(r"var PRESETS = \[(.*?)\n  \];", src, re.S)
    out = []
    for block in re.split(r"\n    \{", m.group(1)):
        pid = re.search(r'id: "([^"]+)"', block)
        if not pid:
            continue
        g = re.search(r'group: "group-([^"]+)"', block)
        def view(name):
            v = re.search(r"\b%s: (\[[^\]]*\]|VIEW_\w+|null)" % name, block)
            if not v:
                return ""
            v = v.group(1)
            if v.startswith("["):
                return ",".join(x.strip() for x in v[1:-1].split(","))
            return views.get(v, "")
        out.append({"picker_id": pid.group(1), "group": g.group(1) if g else "",
                    "title": (re.search(r'title: "([^"]+)"', block) or [None, ""])[1],
                    "sub": (re.search(r'sub: "([^"]+)"', block) or [None, ""])[1],
                    "view": view("view"), "phone_view": view("phoneView"),
                    "icon": (re.search(r"icon: I\.(\w+)", block) or [None, ""])[1]})
    return out


def apply(groups, layers, sims, pins):
    """Fill the display fields on seed rows in place."""
    css = css_swatches()
    built = index_builtins()
    style = live_style()
    mod = module_of()
    us = us_layers()
    near = nearby_candidates()
    refresh = dict(CESIUM_REFRESH, **module_refresh())
    creds = credits()
    reg = json.loads(_read("extra-layers-registry.js").split("=", 1)[1].strip().rstrip(";"))
    reg_by = {l["key"]: (i, l) for i, l in enumerate(reg["layers"])}
    comm = {r["key"]: (i, r) for i, r in enumerate(module_layers("community-layers.js"))}
    cams = {r["key"]: (i, r) for i, r in enumerate(module_layers("live-cams.js"))}
    sdr = {r["key"]: (i, r) for i, r in enumerate(module_layers("sdr-popup.js"))}
    sim_cat = json.loads(_read("sims/catalog.json"))
    sim_idx = {it["id"]: i for i, it in enumerate(sim_cat["items"])}
    nuc = json.loads(_read("sims/nuclear.json"))

    # Simulator mode toggles (index.html data-sim-toggle) are layers the seed missed.
    have = {l["key"] for l in layers}
    for key, b in built.items():
        # Also catches built-ins whose name is an inline SVG + text (NUKE SIMULATOR), which the
        # first seed regex skipped.
        if key not in have:
            mode = sim_cat["modes"].get(b["legacy"], {}) if b["legacy"] else {}
            layers.append({"key": key, "name": mode.get("rail", b["name"]), "group": b["group"],
                           "kind": "simulator" if (b["legacy"] or key == "effects") else "builtin",
                           "origin": "index.html", "language": "", "sources_ref": [],
                           "sensitivity": "none", "opt_in": False, "min_tier": "free",
                           "desc": b["title"]})

    for l in layers:
        k = l["key"]
        rc = {}
        l.update({"weight": None, "app_module": "", "legacy_key": "", "swatch": "", "legend": "",
                  "overview_bbox": "", "nearby": False, "credit_url": "", "api_path": l.get("api_path", "")})
        if k in built and l["kind"] in ("builtin", "simulator") and l.get("origin") == "index.html":
            b = built[k]
            l["weight"] = b["weight"]
            l["legacy_key"] = b["legacy"]
            cls = b["swatch_class"]
            bg = css.get(cls, "")
            color = style.get(k) or (bg if re.fullmatch(r"#[0-9a-fA-F]{3,6}", bg) else "")
            if color and not l.get("color"):
                l["color"] = color
            # Exactly what the sidebar dot paints (cesium.css); color is the marker color.
            if bg:
                l["swatch"] = bg
            if cls:
                rc["swatch_class"] = cls
            leg = b["legacy"] or k
            l["app_module"] = "GsaHazardSim" if b["legacy"] else mod.get(k, "cesium")
            l["api_path"] = API_PATH.get(k, "")
            l["refresh"] = refresh.get(k, 0)
            if k == "effects":
                l["overview_bbox"], rc["overview_bbox_phone"] = VIEWS["VIEW_NUKE"], VIEWS["VIEW_NUKE_PHONE"]
            elif leg in ("ukout", "caout", "auout"):
                l["overview_bbox"] = VIEWS["VIEW_" + {"ukout": "UK", "caout": "CA", "auout": "AU"}[leg]]
            elif not b["legacy"]:
                l["overview_bbox"] = VIEWS["VIEW_US"] if k in us else VIEWS["VIEW_WORLD"]
            l["nearby"] = k in near
            if k in creds:
                l["credit"], l["credit_url"] = creds[k]
            if k in LEGENDS:
                l["legend"] = json.dumps([{"value": v, "label": lab, "color": c} for v, lab, c in LEGENDS[k]])
            if b["title"] and not l.get("desc"):
                l["desc"] = b["title"]
        elif k in reg_by and l.get("origin") == "extra-layers-registry.js":
            i, r = reg_by[k]
            l["weight"] = i
            l["app_module"] = "GsaExtraLayers"
            l["api_path"] = r.get("url", "")
            rc = {x: r[x] for x in r if x not in ("key", "name", "group", "sub", "kind", "color", "desc", "credit",
                                                  "url", "refresh")}
            if r.get("palette"):
                l["legend"] = json.dumps([{"value": v, "label": v, "color": c} for v, c in r["palette"].items()])
        elif l["kind"] == "community":
            i, r = comm[k.split("-", 1)[1]]
            l.update(weight=i, app_module="GsaCommunity", legacy_key=r["key"], refresh=20,
                     api_path="/api/community/feed?k=" + r["key"])
            if r.get("regular"):
                rc["regular"] = r["regular"]
        elif l["kind"] == "livecams":
            i, r = cams[k.split("-", 1)[1]]
            l.update(weight=i, app_module="GsaLiveCams", legacy_key=r["key"], refresh=45,
                     api_path="/api/live-cams/" + r["key"])
        elif l["kind"] == "sdr-local":
            i, r = sdr[k.split("-", 1)[1]]
            l.update(weight=i, app_module="GsaSdr", legacy_key=r["key"])
            rc = {x: r[x] for x in ("tune", "mode", "ttl", "bands") if x in r}
        elif l["kind"] == "simulator" and k.startswith("sim-"):
            sid = k[4:]
            l.update(weight=sim_idx.get(sid), app_module="GsaHazardSim")
            # Items live inside the simulator picker, not as LAYERS toggles (hazard-sim.js:93-130).
            rc = {"in_picker": False, "simulator": sid}
        elif k == "sim-nuclear-history":
            l.update(app_module="GsaHazardSim", api_path="/sims/nuclear.json", weight=None)
            l["legend"] = json.dumps([{"value": c, "label": v["label"], "color": v["color"]}
                                      for c, v in nuc["categories"].items()])
            rc = {"in_picker": False, "shown_with": "effects"}
        elif l["kind"] == "news":
            l.update(app_module="", nearby=False)
            rc = {"in_picker": False, "status": "proposed"}
        l["render_config"] = json.dumps(rc, ensure_ascii=False, sort_keys=True) if rc else ""

    # Groups: picker subtitle, fly-to views, icon and picker id (welcome.js PRESETS).
    pre = {p["group"]: p for p in welcome_presets() if p["group"]}
    # Sidebar order is the order of <details data-layer-group> in index.html, including
    # the four empty gsx-new groups extra-layers.js fills (they sit before MILITIAS).
    order = re.findall(r'<details class="layer-group[^"]*"[^>]*data-layer-group="([^"]+)"', _read("index.html"))
    order = ["population" if gid == "global-population" else gid for gid in order]
    if "global-population" in pre and "population" not in pre:
        pre["population"] = pre["global-population"]
    groups.sort(key=lambda g: (order.index(g["id"]) if g["id"] in order else len(order), g["weight"]))
    for i, g in enumerate(groups):
        g["weight"] = i
    for g in groups:
        p = pre.get(g["id"])
        g.update({"description": "", "picker_id": "", "view_bbox": "", "view_bbox_phone": "", "icon_key": ""})
        if p:
            g.update(description=p["sub"], view_bbox=p["view"], view_bbox_phone=p["phone_view"], icon_key=p["icon"],
                     picker_id=p["picker_id"] if p["picker_id"] != g["id"] else "")

    # Simulators: picker order, color and review date from the item files; weapon facts.
    weapons = json.loads(_read("sims/nuke-weapons.json"))["items"]
    w_by = {"nuke-" + w["id"]: (i, w) for i, w in enumerate(weapons)}
    for s in sims:
        s.update({"weight": None, "color": "", "last_reviewed": "", "parameters": ""})
        if s["id"] in sim_idx:
            s["weight"] = sim_idx[s["id"]]
            item = json.loads(_read(s["file"].replace("sims/", "sims/", 1)))
            s["color"] = item.get("color", "")
            s["last_reviewed"] = item.get("last_reviewed", "")
        elif s["id"] in w_by:
            i, w = w_by[s["id"]]
            s["weight"] = i
            s["parameters"] = json.dumps({k: v for k, v in w.items() if k not in ("id", "name", "class", "details", "sources")},
                                         ensure_ascii=False, sort_keys=True)

    # Pins: details line kept apart from the summary, original order, nuclear categories.
    return nuc
