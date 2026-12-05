#!/usr/bin/env python3
"""Checks the NTSB aviation layer seed is complete and consistent (no network).
Usage: python3 cms/tests/aviation/seed-test.py"""
import json, os, re, sys

M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../web/modules/custom")
j = lambda p: json.load(open(os.path.join(M, p)))
fail = 0
def check(ok, msg):
    global fail
    print(("ok   " if ok else "FAIL ") + msg)
    fail += 0 if ok else 1

layers = j("gs_core/seed/layers.json")["items"]
L = [l for l in layers if l["key"] == "ntsb-aviation-accidents"]
check(len(L) == 1, "layer seeded exactly once")
l = L[0]
check(l["kind"] == "aviation-history" and l["group"] == "transportation" and l["app_module"] == "GsaExtraLayers", "kind, group and module")
check(l["api_path"] == "/layers-data/aviation/index.json", "api_path is the same-origin index")
check("National Transportation Safety Board" in l["credit"] and "FAA" in l["credit"], "credits NTSB and FAA")
check(not re.search(r"osint", json.dumps(l), re.I), "no OSINT wording")
check(len({x["key"] for x in layers}) == len(layers), "layer keys unique")
srcs = {s["id"]: s for s in j("gs_core/seed/sources.json")["items"]}
provs = {p["id"] for p in j("gs_core/seed/providers.json")["items"]}
for ref in l["sources_ref"]:
    s = srcs.get(ref["id"])
    check(bool(s) and s["provider_id"] in provs, "source %s resolves to a provider" % ref["id"])
check(srcs["candidate-faa-prelim"]["access_mode"] == "candidate" and "pending" in srcs["candidate-faa-prelim"]["label"].lower(), "FAA preliminary notices listed as pending")
check(srcs["candidate-faa-aids"]["access_mode"] == "candidate", "FAA AIDS listed as pending")
check(srcs["poll-ntsb-weekly"]["cadence_seconds"] >= 86400, "weekly update poll is at most once a day")
summ = j("gs_core/seed/SUMMARY.json")
check(summ["layers"] == len(layers) and summ["sources"] == len(srcs) and summ["providers"] == len(provs), "SUMMARY.json counts match (%d layers)" % len(layers))
kinds = open(os.path.join(M, "gs_core/config/install/field.storage.node.field_layer_kind.yml")).read()
check("aviation-history" in kinds, "kind is an allowed field value")
check("aviation-history" in open(os.path.join(M, "gs_core/gs_core.install")).read(), "update hook adds the kind")
pers = j("gs_persona/seed/personas.json")["items"]
w = [p for p in pers if p["id"] == "aviation-space-watcher"][0]
check("ntsb-aviation-accidents" in w["layers"], "aviation-space-watcher persona tagged")
check(all(p["id"] != "ntsb-aviation-accidents" for p in pers), "sanity")
land = {x["id"]: x for x in j("gs_marketing/seed/landings.json")["items"]}["skies"]
check("NTSB" in land["body"] and "time slider" in land["body"] and "public domain" in land["body"], "skies landing mentions NTSB accidents with a credit")
demo = {x["id"]: x for x in j("gs_demo/seed/demos.json")["items"]}["skies"]
check("kind=4" in demo["steps"] and "NTSB" in demo["steps"], "skies demo has the NTSB accidents step")
check(not re.search(r"osint", json.dumps([land, demo]), re.I), "landing and demo avoid the word OSINT")
print("PyrateRadio kept:", "pyrateradio" in json.dumps(pers).lower())
sys.exit(1 if fail else 0)
