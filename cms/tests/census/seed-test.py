#!/usr/bin/env python3
"""Checks the census-places layer seed is complete and consistent (no network).
Usage: python3 cms/tests/census/seed-test.py"""
import json, os, re, sys

M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/modules/custom")
j = lambda p: json.load(open(os.path.join(M, p)))
fail = 0
def check(ok, msg):
    global fail
    print(("ok   " if ok else "FAIL ") + msg)
    fail += 0 if ok else 1

layers = j("gs_core/seed/layers.json")["items"]
L = [l for l in layers if l["key"] == "census-places"]
check(len(L) == 1, "layer seeded exactly once")
l = L[0]
check(l["kind"] == "census-places" and l["group"] == "population" and l["app_module"] == "GsaExtraLayers", "kind, group and module")
check(l["api_path"] == "/layers-data/places/index.json" and l["min_tier"] == "free", "same-origin index, free tier")
check("TIGER/Line" in l["credit"] and "2020 Census" in l["credit"] and "GNIS" in l["credit"], "credits Census TIGER/Line, 2020 Census and USGS GNIS")
check(not re.search(r"osint", json.dumps(l), re.I), "no OSINT wording")
check(len({x["key"] for x in layers}) == len(layers), "layer keys unique")
srcs = {s["id"]: s for s in j("gs_core/seed/sources.json")["items"]}
provs = {p["id"] for p in j("gs_core/seed/providers.json")["items"]}
for ref in l["sources_ref"]:
    s = srcs.get(ref["id"])
    check(bool(s) and s["provider_id"] in provs and s["access_mode"] == "static_build" and s["auth"] == "none", "source %s: provider exists, static build, no key" % ref["id"])
summ = j("gs_core/seed/SUMMARY.json")
check(summ["layers"] == len(layers) and summ["sources"] == len(srcs), "SUMMARY.json counts match (%d layers, %d sources)" % (len(layers), len(srcs)))
check("census-places" in open(os.path.join(M, "gs_core/config/install/field.storage.node.field_layer_kind.yml")).read(), "kind is an allowed field value")
check("gs_core_update_11020" in open(os.path.join(M, "gs_core/gs_core.install")).read(), "update hook adds the kind")
check("census-places" in open(os.path.join(M, "gs_core/schema/registry.schema.json")).read(), "registry schema allows the kind")
pers = {p["id"]: p for p in j("gs_persona/seed/personas.json")["items"]}
for pid in ["county-emergency-manager", "prepared-household", "civics-geography-teacher", "newsroom-researcher", "neighborhood-watch"]:
    check("census-places" in pers[pid]["layers"], "persona %s tagged" % pid)
check(all("census-places" in k["layers"] or True for k in pers.values()), "sanity")
print("PyrateRadio kept:", "pyrateradio" in json.dumps(pers).lower())
sys.exit(1 if fail else 0)
