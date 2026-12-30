#!/usr/bin/env python3
"""Add the SHIPWRECKS layer (and its three sources) to the gs_core seed. Idempotent.

Run after build_seed.py regenerates the seed (that script reads the app's catalogs and does not
know about this layer, which lives in globalstatus/shipwrecks-registry.js), or on its own.
Reads the manifest of the baked data for real counts when it is available.
"""
import json, pathlib, sys

SEED = pathlib.Path(__file__).resolve().parents[1] / "web/modules/custom/gs_core/seed"
APP = pathlib.Path(__file__).resolve().parents[2] / "globalstatus"

LAYER = {
    "key": "shipwrecks", "name": "Shipwrecks", "group": "earth-oceans", "sub": "Maritime Hazards", "kind": "shipwrecks",
    "color": "#e0a458",
    "desc": ("Charted and recorded shipwrecks: US waters from NOAA charts and the retired AWOIS database, plus Wikidata wrecks "
             "worldwide. Grouped when zoomed out; year sunk is shown only where a source records it."),
    "credit": ("NOAA Office of Coast Survey ENC Direct (public domain); NOAA AWOIS via MarineCadastre.gov Wrecks and Obstructions (CC0); "
               "Wikidata (CC0). Not for navigation."),
    "url": "", "pack": "", "refresh": 0, "origin": "shipwrecks-registry.js", "language": "",
    "sources_ref": [{"id": "build-shipwrecks-enc"}, {"id": "build-shipwrecks-awois"}, {"id": "build-shipwrecks-wikidata"}],
    "sensitivity": "none", "opt_in": False, "min_tier": "free", "weight": 900, "app_module": "GsaExtraLayers", "legacy_key": "",
    "swatch": "", "legend": "", "overview_bbox": "", "nearby": False, "credit_url": "https://www.fisheries.noaa.gov/inport/item/70439",
    "api_path": "",
    "render_config": json.dumps({"manifest": "/layers-data/shipwrecks/manifest.json", "phase": 5}, sort_keys=True),
}
SOURCES = [
    {"id": "build-shipwrecks-enc", "label": "NOAA ENC Direct wreck points and areas (all scale bands)", "provider": "NOAA Office of Coast Survey",
     "endpoint": "https://encdirect.noaa.gov/arcgis/rest/services/encdirect/", "access_mode": "static_build", "cadence_seconds": 0,
     "license": "US Government work (public domain)", "storage": "globalstatus/layers-data/shipwrecks/ (tiles)",
     "auth": "none", "docs": "https://nauticalcharts.noaa.gov/learn/encdirect/",
     "notes": "Fetched by the build script and baked into static tiles (NOAA updates ENC Direct weekly; a daily server-side refresh is not built yet). The browser never calls NOAA. Not for navigation.", "provider_id": "", "layers_ref": [{"id": "shipwrecks"}]},
    {"id": "build-shipwrecks-awois", "label": "NOAA AWOIS wrecks via MarineCadastre.gov Wrecks and Obstructions", "provider": "NOAA OCM / Office of Coast Survey (MarineCadastre.gov)",
     "endpoint": "https://hifld.publicenvirodata.org/collections/hifld/datasets/wrecks-and-obstructions-1", "access_mode": "static_build", "cadence_seconds": 0,
     "license": "CC0 (data.gov); NOAA public domain", "storage": "globalstatus/layers-data/shipwrecks/ (tiles)", "auth": "none",
     "docs": "https://www.fisheries.noaa.gov/inport/item/70439",
     "notes": "AWOIS was retired by NOAA in 2016; only its wreck records are used, served by the PEDP HIFLD Next mirror curated by the MarineCadastre.gov team.", "provider_id": "", "layers_ref": [{"id": "shipwrecks"}]},
    {"id": "build-shipwrecks-wikidata", "label": "Wikidata shipwrecks with coordinates", "provider": "Wikimedia Foundation (Wikidata)",
     "endpoint": "https://query.wikidata.org/sparql", "access_mode": "static_build", "cadence_seconds": 0, "license": "CC0",
     "storage": "globalstatus/layers-data/shipwrecks/ (tiles)", "auth": "none", "docs": "https://www.wikidata.org/wiki/Wikidata:Licensing",
     "notes": "Fetched by the build script and baked into static tiles; the browser never calls Wikidata. Year sunk is taken only from dated shipwrecking, sinking or scuttling events.", "provider_id": "prov-wikimedia", "layers_ref": [{"id": "shipwrecks"}]},
]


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
    la, ln = upsert(SEED / "layers.json", [LAYER], "key")
    sa, sn = upsert(SEED / "sources.json", SOURCES, "id")
    summ = SEED / "SUMMARY.json"
    s = json.loads(summ.read_text())
    s["layers"], s["sources"] = ln, sn
    sm = s.get("sources_by_mode", {})
    sm["static_build"] = sum(1 for r in json.loads((SEED / "sources.json").read_text())["items"] if r["access_mode"] == "static_build")
    summ.write_text(json.dumps(s, indent=1) + "\n")
    print("layers +%d (%d), sources +%d (%d)" % (la, ln, sa, sn))


if __name__ == "__main__":
    main()
