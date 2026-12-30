#!/usr/bin/env python3
"""Idempotently add the census-places layer, its four data sources and persona tags to the CMS seed.

Run from the repo root after merging other layer branches:  python3 cms/scripts/add_census_places_layer.py
Adds only what is missing, keeps every other row, and recomputes SUMMARY.json layer/source counts from the files.
The migration (drush migrate:import) creates the new rows on a running site; it never overwrites edits.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SEED = ROOT / "cms" / "web" / "modules" / "custom" / "gs_core" / "seed"
PERSONA = ROOT / "cms" / "web" / "modules" / "custom" / "gs_persona" / "seed" / "personas.json"
KEY = "census-places"
PERSONAS = ["county-emergency-manager", "prepared-household", "civics-geography-teacher", "newsroom-researcher", "neighborhood-watch"]

DESC = ("Every US city, town and census designated place (the Census Bureau's unincorporated communities) with its official 2020 Census population. "
        "Incorporated places and CDPs look different. Filter by type and population range; zoom in for boundaries, labels and named communities from USGS GNIS "
        "that have no census count. Complements the state-level United States layer.")
CREDIT = ("US Census Bureau TIGER/Line 2026 places, 2020 Census P1 total population (PL 94-171) and ACS 2020-2024 5-year estimates; "
          "USGS GNIS populated places. US federal public domain.")
SOURCES = [
    ("static-census-tiger-places", "Census TIGER/Line 2026 places and counties", "US Census Bureau", "https://www2.census.gov/geo/tiger/TIGER2026/PLACE/", "prov-us_census_bureau", "Public domain (US federal)"),
    ("static-census-pl94171-2020", "2020 Census PL 94-171 Redistricting Data, P1 total population", "US Census Bureau", "https://www2.census.gov/programs-surveys/decennial/2020/data/01-Redistricting_File--PL_94-171/", "prov-us_census_bureau", "Public domain (US federal)"),
    ("static-census-acs5-b01003", "ACS 2020-2024 5-year, table B01003 (total population)", "US Census Bureau", "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/", "prov-us_census_bureau", "Public domain (US federal)"),
    ("static-usgs-gnis-populated", "USGS GNIS Domestic Names, populated places", "USGS", "https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/", "prov-usgs", "Public domain (US federal)"),
]


def dump(path, data):
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def main():
    lp = SEED / "layers.json"
    layers = json.loads(lp.read_text(encoding="utf-8"))
    items = layers["items"]
    if not any(l["key"] == KEY for l in items):
        weight = max((l.get("weight") or 0) for l in items) + 1
        items.append({
            "key": KEY, "name": "Cities, Towns & Unincorporated Communities (US Census)", "group": "population",
            "sub": "Places & Census Population (US)", "kind": "census-places", "color": "#3fb7ff", "desc": DESC, "credit": CREDIT,
            "url": "/layers-data/places/index.json", "pack": "", "refresh": 0, "origin": "extra-layers-registry.js", "language": "",
            "sources_ref": [{"id": s[0]} for s in SOURCES], "sensitivity": "none", "opt_in": False, "min_tier": "free", "weight": weight,
            "app_module": "GsaExtraLayers", "legacy_key": "", "swatch": "", "legend": "", "overview_bbox": "", "nearby": False, "credit_url": "",
            "api_path": "/layers-data/places/index.json", "render_config": "{}",
        })
        dump(lp, layers)
        print("layers: added", KEY)
    sp = SEED / "sources.json"
    src = json.loads(sp.read_text(encoding="utf-8"))
    have = {s["id"] for s in src["items"]}
    for sid, label, prov, ep, pid, lic in SOURCES:
        if sid not in have:
            src["items"].append({"id": sid, "label": label, "provider": prov, "endpoint": ep, "access_mode": "static_build", "cadence_seconds": 0,
                                 "license": lic, "storage": "baked once into layers-data/places", "auth": "none", "docs": ep,
                                 "notes": "Bulk download, no API key. Baked into static files; the browser never calls this source.",
                                 "provider_id": pid, "layers_ref": [{"id": KEY}]})
            print("sources: added", sid)
    dump(sp, src)
    sm = SEED / "SUMMARY.json"
    s = json.loads(sm.read_text(encoding="utf-8"))
    s["layers"] = len(items)
    s["sources"] = len(src["items"])
    by = {}
    for x in src["items"]:
        by[x["access_mode"]] = by.get(x["access_mode"], 0) + 1
    s["sources_by_mode"] = by
    dump(sm, s)
    pj = json.loads(PERSONA.read_text(encoding="utf-8"))
    plist = pj["items"] if isinstance(pj, dict) else pj
    n = 0
    for p in plist:
        if p["id"] in PERSONAS and KEY not in p["layers"]:
            p["layers"].append(KEY)
            n += 1
    if n:
        dump(PERSONA, pj)
    print("personas tagged:", n, "| layers", len(items), "sources", len(src["items"]))


if __name__ == "__main__":
    main()
