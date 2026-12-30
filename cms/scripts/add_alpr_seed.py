#!/usr/bin/env python3
"""Add the two ALPR layers (cameras from OpenStreetMap, agencies from the EFF Atlas) and their
sources to the gs_core seed, and tag them to the personas that need them. Idempotent.

Run after build_seed.py regenerates the seed (that script reads the app's catalogs and does not
know these two hand-built layers) or on its own.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
SEED = ROOT / "web/modules/custom/gs_core/seed"
PERSONAS = ROOT / "web/modules/custom/gs_persona/seed/personas.json"


def layer(key, name, kind, color, desc, credit, url, api, srcs, credit_url, weight):
    return {
        "key": key, "name": name, "group": "emergency", "sub": "License Plate Readers", "kind": kind, "color": color,
        "desc": desc, "credit": credit, "url": url, "pack": "", "refresh": 0, "origin": "extra-layers-registry.js", "language": "",
        "sources_ref": [{"id": s} for s in srcs], "sensitivity": "none", "opt_in": False, "min_tier": "free", "weight": weight,
        "app_module": "GsaAlpr", "legacy_key": "", "swatch": "", "legend": "", "overview_bbox": "", "nearby": False,
        "credit_url": credit_url, "api_path": api,
        "render_config": json.dumps({"cadence": "daily" if kind == "alpr-cameras" else "weekly", "us_only": True, "phase": 6}, sort_keys=True),
    }


LAYERS = [
    layer("alpr-cameras", "ALPR Cameras (Community-Mapped)", "alpr-cameras", "#ff4d3a",
          "Automatic license plate reader cameras that volunteers have mapped in OpenStreetMap, with a direction cone where the direction is tagged. Community-mapped and incomplete: a blank area does not mean there are no cameras. Not authoritative and not an official list from Flock Safety or any agency. Counts are computed from the file, not from other sites' claims.",
          "OpenStreetMap contributors (ODbL). Tag logic as DeFlock (MIT). Refreshed once a day by the server; the browser never calls other sites.",
          "/api/alpr/cameras", "/api/alpr/cameras",
          ["poll-alpr-osm", "link-deflock", "link-flockscanner", "link-flockcameralocations", "link-areyouflocked", "link-mapquest-surveillance"],
          "https://www.openstreetmap.org/copyright", 910),
    layer("alpr-agencies", "ALPR Agencies (EFF Atlas of Surveillance)", "alpr-agencies", "#7c8cff",
          "Law enforcement and public agencies that the EFF Atlas of Surveillance lists as using automated license plate readers. A pin is the centre of the agency's city or county, not the location of a camera.",
          "Atlas of Surveillance, Electronic Frontier Foundation and the Reynolds School of Journalism, University of Nevada, Reno (CC BY 4.0). Checked weekly.",
          "/api/alpr/agencies", "/api/alpr/agencies", ["poll-alpr-atlas"], "https://www.atlasofsurveillance.org", 911),
]


def src(id, label, provider, endpoint, mode, cadence, lic, auth, docs, notes, layers):
    return {"id": id, "label": label, "provider": provider, "endpoint": endpoint, "access_mode": mode, "cadence_seconds": cadence,
            "license": lic, "storage": "data/alpr-*.json on the poller volume; baked copy in globalstatus/layers-data/alpr/" if mode == "server_poll" else "",
            "auth": auth, "docs": docs, "notes": notes, "provider_id": "", "layers_ref": [{"id": l} for l in layers]}


SOURCES = [
    src("poll-alpr-osm", "OpenStreetMap ALPR nodes (man_made=surveillance + surveillance:type=ALPR) via Overpass", "OpenStreetMap contributors",
        "https://overpass.deflock.org/api/interpreter", "server_poll", 86400, "ODbL 1.0, (c) OpenStreetMap contributors", "none",
        "https://www.openstreetmap.org/copyright",
        "Server side only, at most one national refresh a day, one request at a time with a pause, DeFlock's Overpass first. Tag logic follows DeFlock (MIT). Derived file stays open under ODbL. Editor names are never kept.",
        ["alpr-cameras"]),
    src("poll-alpr-atlas", "EFF Atlas of Surveillance, automated license plate reader rows", "Electronic Frontier Foundation / Reynolds School of Journalism, UNR",
        "https://www.atlasofsurveillance.org/download.csv", "server_poll", 604800, "CC BY 4.0 (EFF site footer; eff.org/copyright)", "none",
        "https://www.atlasofsurveillance.org/about",
        "Server side only, weekly. Keeps agency, kind and vendor; no summaries or news links. Placed at the city or county centre from the Census Gazetteer (public domain).",
        ["alpr-agencies"]),
    src("link-deflock", "DeFlock", "DeFlock", "https://deflock.org", "link_only", 0, "Site content: see site. Code MIT.", "link-only", "https://deflock.org/report",
        "Link only. Open-source ALPR map and reporting tool built on OpenStreetMap; the report link is in each camera card.", ["alpr-cameras"]),
    src("link-flockscanner", "FlockScanner", "FlockScanner", "https://flockscanner.com", "link_only", 0, "Not reused; link only", "link-only", "https://flockscanner.com",
        "Link only, never scraped. Its own totals are not used.", ["alpr-cameras"]),
    src("link-flockcameralocations", "Flock Camera Locations", "Flock Camera Locations", "https://flockcameralocations.com", "link_only", 0, "Not reused; link only", "link-only",
        "https://flockcameralocations.com", "Link only, never scraped. Its own totals are not used.", ["alpr-cameras"]),
    src("link-areyouflocked", "Are You Flocked?", "Are You Flocked?", "https://areyouflocked.com", "link_only", 0, "Not reused; link only", "link-only", "https://areyouflocked.com",
        "Link only, never scraped. Agency-level; draws on the EFF Atlas, which this site reads directly under CC BY 4.0.", ["alpr-cameras"]),
    src("link-mapquest-surveillance", "MapQuest surveillance layer", "MapQuest", "https://www.mapquest.com", "link_only", 0, "Not reused; link only", "link-only", "https://www.mapquest.com",
        "Link only, never scraped.", ["alpr-cameras"]),
]
PERSONA_IDS = ["newsroom-researcher", "neighborhood-watch", "otr-trucker", "fleet-driver", "prepared-household"]


def upsert(path, rows, key):
    data = json.loads(path.read_text(encoding="utf-8"))
    items = data["items"]
    have = {r[key]: i for i, r in enumerate(items)}
    added = 0
    for r in rows:
        if r[key] in have:
            items[have[r[key]]] = r
        else:
            items.append(r)
            added += 1
    path.write_text(json.dumps({"items": items}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return added, len(items)


def main():
    la, ln = upsert(SEED / "layers.json", LAYERS, "key")
    sa, sn = upsert(SEED / "sources.json", SOURCES, "id")
    summ = SEED / "SUMMARY.json"
    s = json.loads(summ.read_text())
    s["layers"], s["sources"] = ln, sn
    modes = {}
    for r in json.loads((SEED / "sources.json").read_text())["items"]:
        modes[r["access_mode"]] = modes.get(r["access_mode"], 0) + 1
    s["sources_by_mode"] = {k: modes.get(k, v) for k, v in s.get("sources_by_mode", {}).items()}
    summ.write_text(json.dumps(s, indent=1) + "\n")
    pd = json.loads(PERSONAS.read_text(encoding="utf-8"))
    tagged = 0
    for p in pd["items"]:
        if p["id"] in PERSONA_IDS:
            for k in ("alpr-cameras",):
                if k not in p["layers"]:
                    p["layers"].append(k)
                    tagged += 1
    PERSONAS.write_text(json.dumps(pd, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("layers +%d (%d), sources +%d (%d), persona tags +%d" % (la, ln, sa, sn, tagged))


if __name__ == "__main__":
    main()
