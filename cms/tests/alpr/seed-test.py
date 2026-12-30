#!/usr/bin/env python3
"""Checks the ALPR layer seed (cameras from OpenStreetMap, agencies from the EFF Atlas) is complete and
consistent (no network). Usage: python3 cms/tests/alpr/seed-test.py"""
import json, os, re, sys

M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/modules/custom")
j = lambda p: json.load(open(os.path.join(M, p)))
fail = 0
def check(ok, msg):
    global fail
    print(("ok   " if ok else "FAIL ") + msg)
    fail += 0 if ok else 1

layers = j("gs_core/seed/layers.json")["items"]
by = {l["key"]: l for l in layers}
srcs = {s["id"]: s for s in j("gs_core/seed/sources.json")["items"]}
for key in ("alpr-cameras", "alpr-agencies"):
    check(sum(1 for l in layers if l["key"] == key) == 1, "%s seeded exactly once" % key)
    l = by[key]
    check(l["kind"] == key and l["sensitivity"] == "none" and l["min_tier"] == "free", "%s kind, no sensitivity, free tier" % key)
    check(l["api_path"] == "/api/alpr/" + key.split("-")[1], "%s same-origin api path" % key)
    check(not re.search(r"osint", json.dumps(l), re.I), "%s no OSINT wording" % key)
    for ref in l["sources_ref"]:
        check(ref["id"] in srcs, "%s source %s exists" % (key, ref["id"]))
c = by["alpr-cameras"]
check("incomplete" in c["desc"] and "not authoritative" in c["desc"].lower(), "cameras desc carries the disclaimer")
check("ODbL" in c["credit"] and "OpenStreetMap" in c["credit"], "cameras credit ODbL / OpenStreetMap")
check("CC BY 4.0" in by["alpr-agencies"]["credit"] and "Electronic Frontier Foundation" in by["alpr-agencies"]["credit"], "agencies credit EFF, CC BY 4.0")
for sid in ("link-deflock", "link-flockscanner", "link-flockcameralocations", "link-areyouflocked", "link-mapquest-surveillance"):
    check(srcs[sid]["access_mode"] == "link_only", "%s is link only" % sid)
check(srcs["poll-alpr-osm"]["access_mode"] == "server_poll" and "ODbL" in srcs["poll-alpr-osm"]["license"], "OSM source polled server side, ODbL")
check(len({l["key"] for l in layers}) == len(layers) and len(srcs) == len(j("gs_core/seed/sources.json")["items"]), "keys and ids unique")
summ = j("gs_core/seed/SUMMARY.json")
check(summ["layers"] == len(layers) and summ["sources"] == len(srcs), "SUMMARY.json counts match (%d layers, %d sources)" % (len(layers), len(srcs)))
modes = {}
for s in srcs.values():
    modes[s["access_mode"]] = modes.get(s["access_mode"], 0) + 1
check(all(summ["sources_by_mode"][k] == v for k, v in modes.items()), "SUMMARY.json sources_by_mode matches")
yml = open(os.path.join(M, "gs_core/config/install/field.storage.node.field_layer_kind.yml")).read()
schema = open(os.path.join(M, "gs_core/schema/registry.schema.json")).read()
inst = open(os.path.join(M, "gs_core/gs_core.install")).read()
for k in ("alpr-cameras", "alpr-agencies", "census-places", "aviation-history"):
    check(k in yml and k in schema, "kind %s allowed in field storage and registry schema" % k)
check("gs_core_update_11050" in inst and len(re.findall(r"function gs_core_update_11050\(", inst)) == 1, "update hook 11050 present once")
hooks = re.findall(r"function gs_core_update_(\d+)\(", inst)
check(len(hooks) == len(set(hooks)), "all update hook numbers unique")
pers = {p["id"]: p for p in j("gs_persona/seed/personas.json")["items"]}
for pid in ["newsroom-researcher", "neighborhood-watch", "otr-trucker", "fleet-driver", "prepared-household"]:
    check("alpr-cameras" in pers[pid]["layers"], "persona %s tagged" % pid)
check(all(k in by for p in pers.values() for k in p["layers"] if k.startswith("alpr")), "persona ALPR tags resolve to layers")
check("pyrateradio" in json.dumps(pers).lower(), "PyrateRadio kept")
seed = open(os.path.join(M, "../../../scripts/seed_alpr.php")).read()
check("alpr-cameras" in seed and "gs_data_source" in seed and "migrate:import" in seed, "seed_alpr.php present and explains why it avoids migrate:import")
check("allowed_values')" in inst and "$allowed[$value] = $label" in inst, "hook 11050 writes the value=>label map")
sys.exit(1 if fail else 0)
