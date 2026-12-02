#!/usr/bin/env python3
"""Build Drupal seed JSON from the app's existing catalogs (read-only).

Reads globalstatus/** and scripts/** in this repo, never writes there.
Writes cms/web/modules/custom/gs_core/seed/*.json, which the gs_core migrate_plus migrations import.
Run from the repo root:  python3 cms/scripts/build_seed.py
"""
import html
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import app_contract  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
GS = ROOT / "globalstatus"
OUT = ROOT / "cms" / "web" / "modules" / "custom" / "gs_core" / "seed"


def load(p):
    return json.loads((ROOT / p).read_text(encoding="utf-8"))


def slug(s):
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")[:64]


def html_groups():
    h = (GS / "index.html").read_text(encoding="utf-8")
    groups, layers = [], []
    pat = re.compile(
        r'<details class="layer-group"[^>]*data-layer-group="([^"]+)"[^>]*>\s*'
        r'<summary[^>]*><span>([^<]+)</span>(.*?)</details>', re.S)
    for weight, m in enumerate(pat.finditer(h)):
        gid, label, body = m.groups()
        groups.append({"id": gid, "label": label.replace("&amp;", "&"), "weight": weight, "parent": ""})
        for t, name in re.findall(
                r'data-layer-toggle="([^"]+)"[^>]*>.*?<span class="layer-name">(?:<span[^>]*></span>)?\s*([^<]+)',
                body, re.S):
            layers.append({"key": t, "name": html.unescape(name.strip()), "group": gid, "kind": "builtin",
                           "origin": "index.html"})
    return groups, layers


def js_array(file, const):
    src = (GS / file).read_text(encoding="utf-8")
    m = re.search(r"const %s = \[(.*?)\n  \];" % const, src, re.S)
    rows = []
    for line in (m.group(1) if m else "").splitlines():
        k = re.search(r'(?:key|id): "([^"]+)"', line)
        n = re.search(r'(?:name|label): "([^"]+)"', line)
        c = re.search(r'(?:sw|color): "([^"]+)"', line)
        d = re.search(r'desc: "([^"]*)"', line)
        if k and n:
            rows.append({"key": k.group(1), "name": n.group(1), "color": c.group(1) if c else "",
                         "desc": d.group(1) if d else ""})
    return rows


def registry():
    src = (GS / "extra-layers-registry.js").read_text(encoding="utf-8")
    return json.loads(src.split("=", 1)[1].strip().rstrip(";"))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    groups, layers = html_groups()
    # Globe HTML uses data-layer-group="global-population"; the CMS group is population.
    for g in groups:
        if g["id"] == "global-population":
            g["id"] = "population"
    for l in layers:
        if l.get("group") == "global-population":
            l["group"] = "population"
    reg = registry()
    known = {g["id"] for g in groups}
    for g in reg.get("newGroups", []):
        if g["id"] not in known:
            groups.append({"id": g["id"], "label": g["label"], "weight": len(groups), "parent": ""})
    # Proposed new top-level category from Lee (t117u): Live World News, one layer per language.
    groups.append({"id": "live-world-news", "label": "LIVE WORLD NEWS", "weight": len(groups), "parent": ""})

    for l in reg["layers"]:
        layers.append({
            "key": l["key"], "name": l["name"], "group": l["group"], "sub": l.get("sub", ""),
            "kind": l["kind"], "color": l.get("color", ""), "desc": l.get("desc", ""),
            "credit": l.get("credit", ""), "url": l.get("url", ""), "pack": l.get("pack", ""),
            "refresh": l.get("refresh", 0), "origin": "extra-layers-registry.js"})
    for r in js_array("community-layers.js", "LAYERS"):
        layers.append(dict(r, key="community-" + r["key"], group="community", kind="community",
                           origin="community-layers.js"))
    for r in js_array("live-cams.js", "LAYERS"):
        layers.append(dict(r, key="livecams-" + r["key"], group="livecams", kind="livecams",
                           origin="live-cams.js"))
    for r in js_array("sdr-popup.js", "LAYERS"):
        layers.append(dict(r, key="sdr-" + r["key"], group="sdr", kind="sdr-local", origin="sdr-popup.js"))

    sim_cat = load("globalstatus/sims/catalog.json")
    for it in sim_cat["items"]:
        layers.append({"key": "sim-" + it["id"], "name": it["name"], "group": "simulators",
                       "kind": "simulator", "origin": "sims/catalog.json"})

    layers.append({"key": "sim-nuclear-history", "name": "NUCLEAR HISTORY", "group": "simulators",
                   "kind": "pins", "origin": "sims/nuclear.json"})

    # Sources: every upstream the app touches, normalised to one shape.
    sources = []

    def src(mid, label, provider, endpoint, mode, cadence=0, license_="", storage="", auth="none",
            docs="", notes="", layer_keys=()):
        sources.append({"id": mid, "label": label, "provider": provider, "endpoint": endpoint,
                        "access_mode": mode, "cadence_seconds": cadence, "license": license_,
                        "storage": storage, "auth": auth, "docs": docs, "notes": notes,
                        "layers": list(layer_keys)})

    poller = [
        ("aircraft", "ADS-B aircraft (civil hubs)", "adsb.lol", "https://api.adsb.lol/v2", 300, "ODbL 1.0", "data/aircraft-cache.json", ["aircraft"]),
        ("mil", "Military aircraft", "adsb.lol", "https://api.adsb.lol/v2/mil", 900, "ODbL 1.0", "data/mil-cache.json", ["aircraft"]),
        ("jamming", "GPS interference points", "gpsinterference.com", "https://api.gpsinterference.com/v1/interference/latest", 900, "check-terms", "data/jamming-cache.json", ["jamming"]),
        ("outages", "US power outages (county)", "DOE / ORNL ODIN", "https://odin.ornl.gov/odi", 600, "US Gov (public domain)", "data/outages-cache.json", ["outages"]),
        ("outages-uk", "UK DNO power outages", "UKPN / NPG / NGED / ENWL / SSEN", "https://ukpowernetworks.opendatasoft.com/api", 600, "OGL-style open data (varies)", "data/outages-uk-cache.json", ["ukout"]),
        ("outages-ca", "Canada power outages", "Hydro-Quebec / BC Hydro", "https://pannes.hydroquebec.com/pannes", 600, "check-terms", "data/outages-ca-cache.json", ["caout"]),
        ("outages-au", "Australia power outages", "Essential Energy", "https://www.essentialenergy.com.au/Assets", 600, "check-terms", "data/outages-au-cache.json", ["auout"]),
        ("ioda", "Internet outages (IODA)", "Georgia Tech IODA", "https://api.ioda.inetintel.cc.gatech.edu/v2", 600, "research/attribution", "data/ioda-cache.json", ["inetusa", "inetglobal"]),
        ("ripe", "RIPE Atlas probes offline", "RIPE NCC", "https://atlas.ripe.net/api", 600, "RIPE Atlas terms (attribution)", "data/ripe-atlas-cache.json", ["inetusa", "inetglobal"]),
        ("tfr", "FAA temporary flight restrictions", "FAA", "https://tfr.faa.gov", 600, "US Gov (public domain)", "data/tfr-cache.json", ["tfr"]),
        ("delays", "FAA NAS flight delays", "FAA", "https://nasstatus.faa.gov/api", 300, "US Gov (public domain)", "data/flight-delays-cache.json", ["delays"]),
        ("airquality", "AirNow AQI + HMS smoke", "EPA AirNow / NOAA NESDIS", "https://satepsanone.nesdis.noaa.gov/pub", 900, "US Gov (public domain)", "data/airquality-cache.json", ["airquality"]),
        ("mesh", "Meshtastic nodes", "meshmap.net", "https://meshmap.net/nodes.json", 300, "check-terms", "data/mesh-cache.json", ["mesh"]),
        ("disease", "Human disease outbreaks", "HealthMap", "https://www.healthmap.org/getAlerts.php", 300, "check-terms (non-commercial)", "data/disease-cache.json", ["disease"]),
        ("animal", "Animal disease outbreaks", "GIDEON", "https://app.gideononline.com/api", 600, "check-terms", "data/animal-cache.json", ["animal"]),
        ("space-nws", "NWS weather alerts", "NOAA NWS", "https://api.weather.gov/alerts", 300, "US Gov (public domain)", "data/space-nws.json", ["nwsalerts"]),
        ("space-hurricanes", "Active tropical storms", "NOAA NHC", "https://www.nhc.noaa.gov/CurrentStorms.json", 900, "US Gov (public domain)", "data/space-hurricanes.json", ["hurricanes"]),
        ("space-wildfires", "FIRMS active fires", "NASA FIRMS", "https://firms.modaps.eosdis.nasa.gov/data", 10800, "NASA open data", "data/space-wildfires.json", ["wildfires"]),
        ("space-tsunami", "Tsunami CAP alerts", "NOAA NTWC/PTWC", "https://www.tsunami.gov/events", 300, "US Gov (public domain)", "data/space-tsunami.json", ["tsunami"]),
        ("space-rivers", "River gauges in flood", "NOAA NWPS", "https://mapservices.weather.noaa.gov/eventdriven", 900, "US Gov (public domain)", "data/space-rivers.json", ["rivers"]),
        ("space-coastal", "Coastal water levels", "NOAA CO-OPS", "https://opendap.co-ops.nos.noaa.gov/ioos-dif-sos", 900, "US Gov (public domain)", "data/space-coastal.json", ["coastal"]),
        ("grid", "Grid scanner (host checks)", "Global Status", "repo *.txt host catalogs -> data/targets.json", 600, "own data", "data/scan-cache.json", []),
    ]
    for mid, label, prov, ep, cad, lic, store, keys in poller:
        src("poll-" + mid, label, prov, ep, "server_poll", cad, lic, store, layer_keys=keys)

    client = [
        ("usgs-quakes", "USGS earthquakes M2.5+ day", "USGS", "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson", 0, "US Gov (public domain)", ["quakes"]),
        ("celestrak", "CelesTrak GP element sets", "CelesTrak", "https://celestrak.org/NORAD/elements/gp.php", 0, "free with attribution", ["sats"]),
        ("iss", "ISS position", "wheretheiss.at", "https://api.wheretheiss.at/v1", 0, "check-terms", ["iss"]),
        ("swpc", "Aurora / space weather", "NOAA SWPC", "https://services.swpc.noaa.gov/json", 0, "US Gov (public domain)", ["aurora"]),
        ("eonet", "Natural events", "NASA EONET", "https://eonet.gsfc.nasa.gov/api", 0, "NASA open data", ["disasters"]),
        ("gdacs", "Global disasters", "GDACS (EC JRC / UN)", "https://www.gdacs.org/gdacsapi", 0, "attribution", ["disasters"]),
        ("usgs-volcanoes", "Volcano alerts", "USGS VHP", "https://volcanoes.usgs.gov/vsc", 0, "US Gov (public domain)", ["volcanoes"]),
        ("rainviewer", "Weather radar tiles", "RainViewer", "https://api.rainviewer.com/public", 0, "free tier, attribution", ["radar"]),
        ("openwaters-ais", "AIS vessel tiles", "openwaters.io", "https://ais.openwaters.io/v1/vessels/tiles", 0, "check-terms", ["ships"]),
        ("uap-atlas", "UAP sightings", "theuapatlas.com", "https://theuapatlas.com/api/export", 0, "check-terms", ["ufo"]),
        ("bigfoot", "Bigfoot sightings", "ArcGIS (BFRO-derived)", "https://services6.arcgis.com/8EDwePodEaNuHsLR", 0, "check-terms", ["bigfoot"]),
        ("ipwho", "IP geolocation (grid + locate)", "ipwho.is / geojs.io", "https://ipwho.is/", 0, "free tier", []),
        ("mapbox-geocode", "Place search geocoder", "Mapbox", "https://api.mapbox.com/search/geocode/v6/forward", 0, "proprietary, token", []),
        ("basemap-esri", "Esri World Imagery / Street / Terrain", "Esri", "https://services.arcgisonline.com/ArcGIS/rest/services", 0, "Esri terms (attribution)", []),
        ("basemap-osm", "OpenStreetMap tiles", "OSM Foundation", "https://tile.openstreetmap.org", 0, "ODbL 1.0, tile usage policy", []),
        ("basemap-eox", "Sentinel-2 cloudless", "EOX", "https://tiles.maps.eox.at/wmts", 0, "CC BY-NC-SA 4.0 (2021 mosaic)", []),
        ("basemap-gibs", "Blue Marble / City Lights", "NASA GIBS", "https://gibs.earthdata.nasa.gov/wmts", 0, "NASA open data", []),
        ("cesium-ion", "Cesium Ion assets (OSM Buildings)", "Cesium", "Cesium Ion token in cesium-ion-config.js", 0, "Cesium Ion terms", []),
        ("esri-usa-states", "USA state population and density (Esri Living Atlas)", "Esri", "https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis/rest/services/USA_States_Generalized_Boundaries/FeatureServer/0/query?where=1%3D1&outFields=STATE_NAME,STATE_ABBR,POPULATION,POP_SQMI&f=geojson", 0, "Esri terms (attribution)", ["uspop"]),
        ("ciesin-gpwv4-density", "GPWv4 2015 population density 1 km tiles", "CIESIN / NASA SEDAC", "https://tiles.arcgis.com/tiles/nzS0F0zdNLvs7nc8/arcgis/rest/services/GPW_PopulationDensity2015_1km/MapServer", 0, "CC BY 4.0 (CIESIN GPWv4)", ["worldpop"]),
        ("nasa-gpw-identify", "GPWv4 2015 density identify (click)", "CIESIN / NASA SEDAC", "https://gis.earthdata.nasa.gov/portal/rest/services/gpw-v4/gpw_v4_population_density_adjusted_to_2015_unwpp_country_totals_rev11/ImageServer/identify", 0, "CC BY 4.0 (CIESIN GPWv4)", ["worldpop"]),
    ]
    for mid, label, prov, ep, cad, lic, keys in client:
        src("client-" + mid, label, prov, ep, "client_direct", cad, lic, "browser only", layer_keys=keys)

    static = [
        ("catalog", "Grid search catalog", "repo *.txt", "api/catalog.json"),
        ("websdr", "WebSDR receivers", "websdr.org (PA3FWM)", "api/websdr.json"),
        ("gpsjam", "GPS jam hexes (daily)", "gpsjam.org", "api/gpsjam.json"),
        ("conflicts", "Conflict theaters", "CFR Global Conflict Tracker", "api/conflicts.json"),
        ("hunger", "Undernourishment", "FAO Hunger Map", "api/hunger.json"),
        ("guns-usa", "US gun ownership", "World Population Review / Pew", "api/guns-usa.json"),
        ("guns-world", "World gun ownership", "World Population Review / Small Arms Survey", "api/guns-world.json"),
        ("ccw", "CCW reciprocity", "State AGs / police (manual)", "api/ccw-reciprocity.json"),
        ("militias", "Militia organizations", "Wikipedia list (saved copy)", "api/militias.json"),
        ("radio", "Uniden HPDB sites", "Uniden BT885", "api/radio.json"),
        ("streams", "Scanner streams", "OpenMHz / Broadcastify / radio-browser", "api/streams.json"),
        ("amfm", "AM/FM stations", "saved station list", "api/amfm.json"),
        ("designations", "Designated organizations", "State FTO / UN / EU / UK / SPLC / ADL ...", "api/designations.json"),
        ("violence", "Political violence events", "UCDP / ACLED", "api/violence.json"),
        ("zones", "Claimed zones", "designations.py", "api/zones.json"),
    ]
    builders = [
        ("infra-cell-towers", "FCC antenna structures (cell towers)", "FCC", "https://data.fcc.gov/download", "US Gov (public domain)", "globalstatus/infra/cell-towers/*.json", ["celltowers"]),
        ("infra-hospitals", "Hospitals", "HIFLD (public mirror)", "https://hifld.publicenvirodata.org/storage", "US Gov (public domain)", "globalstatus/infra/hospitals/*.json", ["hospitals"]),
        ("infra-osm", "Police, sheriff, fire, power plants, military bases", "OpenStreetMap via QLever", "https://qlever.dev/api/osm-planet", "ODbL 1.0", "globalstatus/infra/{police,sheriff,fire,power-plants}/*.json, infra/military-bases.json", ["police", "sheriff", "fire", "powerplants", "bases"]),
        ("infra-airports", "Airports", "OurAirports", "https://davidmegginson.github.io/ourairports-data", "Public domain", "globalstatus/infra/airports-*.json, geo/us-airports.json", ["airports"]),
        ("infra-power-lines", "US transmission lines", "HIFLD via ArcGIS", "https://services2.arcgis.com/FiaPA4ga0iQKduv3", "US Gov (public domain)", "globalstatus/infra/power-lines/*.json", ["powerlines"]),
        ("geo-us-states", "US state boundaries", "US Census Bureau", "https://www2.census.gov/geo", "US Gov (public domain)", "globalstatus/geo/us-states.json", []),
        ("geo-world-cities", "World cities 15k+", "GeoNames", "https://download.geonames.org/export", "CC BY 4.0", "globalstatus/geo/world-cities.json", []),
        ("snap-gvp", "Volcanoes (Holocene/Pleistocene)", "Smithsonian GVP", "", "check-terms", "globalstatus/layers-data/snapshots/gvp-*.json", []),
        ("snap-ndbc", "NDBC buoy stations", "NOAA NDBC", "", "US Gov (public domain)", "globalstatus/layers-data/snapshots/ndbc-stations.json", []),
        ("snap-aeronet", "AERONET sites", "NASA AERONET", "", "NASA open data", "globalstatus/layers-data/snapshots/aeronet-sites.json", []),
    ]
    for mid, label, prov, ep, lic, store, keys in builders:
        src("build-" + mid, label, prov, ep, "static_build", 0, lic, store, layer_keys=keys)

    static_layers = {"websdr": [], "gpsjam": ["jamming"], "conflicts": ["conflicts"], "hunger": ["hunger"],
                     "guns-usa": ["gunsusa"], "guns-world": ["gunsworld"], "ccw": ["ccw"],
                     "militias": ["militianational", "militiastate", "militialocal", "militiainactive"],
                     "streams": ["stream"], "amfm": ["amfm"]}
    for mid, label, prov, store in static:
        src("static-" + mid, label, prov, "", "static_build", 0, "", "globalstatus/" + store,
            layer_keys=static_layers.get(mid, []))

    lc = (GS / "live-cams.php").read_text(encoding="utf-8")
    for mid, credit, ttl in re.findall(r"'([a-z]+)' => array\('credit' => '([^']+)', 'ttl' => (\d+)", lc):
        src("livecams-" + mid, credit, credit.split(",")[0], "", "server_poll", int(ttl), credit,
            "data/livecams-%s.json" % mid)

    for f in load("scripts/geo-feeds/catalog.json"):
        src("geofeed-" + f["id"], f["name"], f.get("provider", ""), f.get("endpoint", ""),
            "link_only" if f.get("link_only") else ("catalog_in_app" if f.get("in_app") else "candidate"),
            0, f.get("licence", ""), "", f.get("auth", "none"), f.get("docs", ""),
            "%s; cadence: %s" % (f.get("notes", ""), f.get("cadence", "")))

    # Providers from the extra-layer registry (WMTS/WMS/ArcGIS/points) grouped by host.
    hosts = {}
    for l in reg["layers"]:
        if l.get("url"):
            h = re.sub(r"^https?://([^/]+).*", r"\1", l["url"])
            hosts.setdefault(h, []).append(l["key"])
        elif l["kind"] == "wmts":
            hosts.setdefault("gibs.earthdata.nasa.gov", []).append(l["key"])
        elif l["kind"] == "pack":
            hosts.setdefault("layers-data/" + l["pack"], []).append(l["key"])
    for h, keys in hosts.items():
        mode = "static_build" if h.startswith("layers-data/") else "client_direct"
        src("registry-" + slug(h), h, h, h, mode, 0, "", "", layer_keys=keys)

    # Designators (Provider entities). Terms come from designations.py.
    import ast
    tree = ast.parse((ROOT / "scripts/designations/designations.py").read_text(encoding="utf-8"))
    dmap = {}
    for node in tree.body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], "id", "") == "DESIGNATORS":
            dmap = ast.literal_eval(node.value)
    designators = [{"id": d, "name": m.get("name", d), "list": m.get("list", ""), "kind": m.get("kind", ""),
                    "terms": m.get("terms", ""), "url": m.get("url", ""), "legal_status": m.get("legal_status", ""),
                    "access": m.get("access", "")} for d, m in dmap.items()]
    for d in designators:
        src("designator-" + d["id"], d["name"] + (" - " + d["list"] if d["list"] else ""), d["name"],
            d["url"], "manual_export" if d["id"] in ("splc", "adl") else "static_build", 0, d["terms"],
            "data/designations -> api/designations.json|violence.json|zones.json")

    sims = [{"id": it["id"], "name": it["name"], "mode": it["mode"], "group": it["group"],
             "class": it.get("class", ""), "file": "sims/" + it["file"]} for it in sim_cat["items"]]
    for w in load("globalstatus/sims/nuke-weapons.json")["items"]:
        sims.append({"id": "nuke-" + w["id"], "name": w["name"], "mode": "nuclear", "group": "nuclear",
                     "class": w.get("class", ""), "file": "sims/nuke-weapons.json"})

    nuc = load("globalstatus/sims/nuclear.json")
    pins = []
    for st in nuc.get("sites", []):
        pins.append({"id": "nuclear-" + st["id"], "name": st["name"], "date_label": st.get("date", ""),
                     "place": st.get("place", ""), "wkt": "POINT (%s %s)" % (st["lon"], st["lat"]),
                     "summary": st.get("summary", ""), "pin_type": "historical_event",
                     "layer": "sim-nuclear-history", "origin": "sims/nuclear.json",
                     "details": "", "category": st.get("cat", ""), "weight": len(pins),
                     "sections": json.dumps(st.get("sections", []), ensure_ascii=False) if st.get("sections") else "",
                     "refs": [x.get("url", "") for x in st.get("sources", []) if isinstance(x, dict)]})
    # Nuclear-armed states and NATO hosts: country-level pins on the same layer (hazard-sim.js:986-1110).
    for cat, rows in (("state", nuc.get("states", [])), ("nato", nuc.get("nato", []))):
        for st in rows:
            facts = [x for x in (st.get("status", "").capitalize(),
                                 ("first test " + st["first_test"]) if st.get("first_test") else "",
                                 ("as of " + st["as_of"]) if st.get("as_of") else "") if x]
            pins.append({"id": "nuclear-%s-%s" % (cat, slug(st["country"]).replace("_", "-")), "name": st["country"],
                         "date_label": st.get("as_of", ""), "place": st["country"],
                         "wkt": "POINT (%s %s)" % (st["lon"], st["lat"]), "summary": st.get("summary", ""),
                         "details": " · ".join(facts), "category": cat, "weight": len(pins), "sections": "",
                         "pin_type": "curated_place", "layer": "sim-nuclear-history", "origin": "sims/nuclear.json",
                         "refs": [x.get("url", "") for x in nuc.get("sources", []) if isinstance(x, dict)][:3]})
    # Curated pack pins: rows are positional arrays [lat, lon, name, place, date, desc, extra].
    for n in range(1, 10):
        pk = load("globalstatus/layers-data/pack-%d.json" % n)
        for key, layer in pk["layers"].items():
            rows = layer if isinstance(layer, list) else layer.get("points", layer.get("rows", []))
            for i, r in enumerate(rows):
                if not isinstance(r, list) or len(r) < 3:
                    continue
                pins.append({"id": "%s-%03d" % (key, i), "name": str(r[2])[:255],
                             "place": r[3] if len(r) > 3 else "", "date_label": r[4] if len(r) > 4 else "",
                             "summary": str(r[5]) if len(r) > 5 and r[5] else "",
                             "details": str(r[6]) if len(r) > 6 and r[6] else "",
                             "category": "", "sections": "", "weight": i,
                             "wkt": "POINT (%s %s)" % (r[1], r[0]), "pin_type": "curated_place",
                             "layer": key, "origin": "layers-data/pack-%d.json" % n, "refs": []})
    events = [p_ for p_ in pins if p_["pin_type"] == "historical_event"]

    ic = load("globalstatus/api/internet-centroids.json")
    regions = [{"id": "country-" + iso.lower(), "label": v[2], "iso2": iso, "region_type": "country",
                "parent": "", "wkt": "POINT (%s %s)" % (v[1], v[0])} for iso, v in sorted(ic["countries"].items())]
    cc = load("globalstatus/api/county-centroids.json")
    for st_ in cc["states"]:
        regions.append({"id": "us-" + st_["usps"].lower(), "label": st_["usps"], "iso2": "US-" + st_["usps"],
                        "region_type": "state", "parent": "country-us",
                        "wkt": "POINT (%s %s)" % (st_["lon"], st_["lat"])})

    # Providers: one per distinct provider string, designators flagged.
    providers, pseen = [], {}
    for d in designators:
        pid = "prov-" + slug(d["name"])
        pseen[d["name"]] = pid
        providers.append({"id": pid, "label": d["name"], "kind": d["kind"], "url": d["url"],
                          "terms": d["terms"], "is_designator": True, "designator_id": d["id"],
                          "legal_status": d["legal_status"]})
    for sr in sources:
        name = sr["provider"] or sr["label"]
        if name not in pseen:
            pid = "prov-" + slug(name)
            if pid in {x["id"] for x in providers}:
                pid += "_" + str(len(providers))
            pseen[name] = pid
            providers.append({"id": pid, "label": name[:255], "kind": "", "url": "", "terms": "",
                              "is_designator": False, "designator_id": "", "legal_status": ""})
        sr["provider_id"] = pseen[name]

    langs = [{"id": c, "label": n} for c, n in [
        ("en", "English"), ("es", "Spanish"), ("fr", "French"), ("de", "German"), ("pt", "Portuguese"),
        ("ar", "Arabic"), ("ru", "Russian"), ("zh-hans", "Chinese (Simplified)"), ("ja", "Japanese"),
        ("hi", "Hindi"), ("uk", "Ukrainian"), ("he", "Hebrew"), ("fa", "Persian"), ("tr", "Turkish")]]
    for lg in langs:
        layers.append({"key": "news-" + lg["id"], "name": "LIVE NEWS (%s)" % lg["label"].upper(),
                       "group": "live-world-news", "kind": "news", "language": lg["id"],
                       "origin": "proposed (t117u)"})

    tiers = [
        {"id": "free", "label": "Free", "weight": 0, "description": "See every layer; free layers can be turned on. Simulators show a preview video."},
        {"id": "trial", "label": "Try once", "weight": 1, "description": "One full simulator run per simulator, then locked."},
        {"id": "member", "label": "Member", "weight": 2, "description": "All layers and simulators, no ads."},
        {"id": "partner", "label": "Data partner", "weight": 3, "description": "API access to normalized feeds (future data-as-a-service)."},
    ]

    by_layer = {}
    for sr in sources:
        for k in sr["layers"]:
            by_layer.setdefault(k, []).append(sr["id"])
    for l in layers:
        l["sources"] = by_layer.get(l["key"], [])
        l.setdefault("language", "")

    # De-dup layers by key, first one wins (index.html before registry).
    seen, uniq, dups = set(), [], []
    for l in layers:
        if l["key"] in seen:
            dups.append(l["key"])
            continue
        seen.add(l["key"])
        uniq.append(l)

    sensitive = {"militias": ("designation", True), "firearms": ("firearms", False),
                 "health": ("health", False)}
    for l in uniq:
        l["sources_ref"] = [{"id": x} for x in l.pop("sources", [])]
        sens, opt = sensitive.get(l["group"], ("none", False))
        l["sensitivity"], l["opt_in"] = sens, opt
        l["min_tier"] = "free"  # Launch posture: full access (with ads) first; flip per layer later.
    for sr in sources:
        sr["layers_ref"] = [{"id": x} for x in sr.pop("layers", [])]
    lkeys = {l["key"] for l in uniq}
    for pn in pins:
        pn["refs_ref"] = [{"uri": u} for u in pn.pop("refs", []) if u]
        if pn["layer"] not in lkeys:
            pn["layer"] = ""
    for sm in sims:
        sm["min_tier"] = "free"
        sm["trial_runs"] = 1
    # Display fields the app reads (picker order, swatches, legends, loaders, views): app_contract.py.
    app_contract.apply(groups, uniq, sims, pins)
    for sm in sims:
        if sm.get("last_reviewed"):
            sm["last_reviewed"] = str(sm["last_reviewed"])[:10] + "T12:00:00"
    for l in uniq:
        l.setdefault("sources_ref", [])

    outputs = {"layer_groups": groups, "layers": uniq, "sources": sources, "designators": designators,
               "simulators": sims, "historical_events": events, "pins": pins, "regions": regions,
               "providers": providers, "languages": langs, "plan_tiers": tiers}
    for name, rows in outputs.items():
        (OUT / (name + ".json")).write_text(json.dumps({"items": rows}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    summary = {k: len(v) for k, v in outputs.items()}
    summary["duplicate_layer_keys"] = dups
    summary["sources_by_mode"] = {}
    for s in sources:
        summary["sources_by_mode"][s["access_mode"]] = summary["sources_by_mode"].get(s["access_mode"], 0) + 1
    (OUT / "SUMMARY.json").write_text(json.dumps(summary, indent=1) + "\n", encoding="utf-8")
    json.dump(summary, sys.stdout, indent=1)


if __name__ == "__main__":
    main()
