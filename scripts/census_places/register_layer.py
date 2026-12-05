#!/usr/bin/env python3
"""Idempotently add the census-places layer to globalstatus/extra-layers-registry.js and
scripts/build_extra_layers.py (STATIC_LAYERS). Safe to re-run after merging other layer branches:
it only appends when the key is missing and keeps every other entry.

  python3 scripts/census_places/register_layer.py [REPO_ROOT]
"""
import json, os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LAYER = {
    "key": "census-places",
    "name": "Cities, Towns & Unincorporated Communities (US Census)",
    "group": "population",
    "sub": "Places & Census Population (US)",
    "kind": "census-places",
    "color": "#3fb7ff",
    "desc": "Every US city, town and census designated place (the Census Bureau's unincorporated communities) with its official 2020 Census population. Incorporated places and CDPs look different. Filter by type and population range; zoom in for boundaries, labels and named communities from USGS GNIS that have no census count. Complements the state-level United States layer.",
    "credit": "US Census Bureau TIGER/Line 2026 places, 2020 Census P1 total population (PL 94-171) and ACS 2020-2024 5-year estimates; USGS GNIS populated places. US federal public domain.",
    "url": "/layers-data/places/index.json",
}
p = os.path.join(ROOT, "globalstatus", "extra-layers-registry.js")
t = open(p, encoding="utf-8").read()
m = re.search(r"^(.*?window\.GSX_REGISTRY = )(\{.*\})(;\s*)$", t, re.S)
reg = json.loads(m.group(2))
if not any(l["key"] == LAYER["key"] for l in reg["layers"]):
    reg["layers"].append(LAYER)
    open(p, "w", encoding="utf-8").write(m.group(1) + json.dumps(reg, separators=(",", ":"), ensure_ascii=False) + m.group(3))
    print("registry: added", LAYER["key"], "->", len(reg["layers"]), "layers")
else:
    print("registry: already has", LAYER["key"], "-", len(reg["layers"]), "layers")
b = os.path.join(ROOT, "scripts", "build_extra_layers.py")
s = open(b, encoding="utf-8").read()
if '"key": "census-places"' not in s:
    entry = "    " + json.dumps(LAYER, ensure_ascii=False) + ",\n"
    if "STATIC_LAYERS = [\n" in s:
        s = s.replace("STATIC_LAYERS = [\n", "STATIC_LAYERS = [\n" + entry, 1)
    else:
        s = s.replace("reg = {\"version\": TODAY,", "# Hand-built layers with their own loader (kept when this script regenerates the registry).\nSTATIC_LAYERS = [\n" + entry + "]\nlayers += [l for l in STATIC_LAYERS if l[\"key\"] not in {x[\"key\"] for x in layers}]\nreg = {\"version\": TODAY,", 1)
    open(b, "w", encoding="utf-8").write(s)
    print("build_extra_layers.py: added STATIC_LAYERS entry")
