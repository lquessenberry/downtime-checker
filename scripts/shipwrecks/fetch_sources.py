#!/usr/bin/env python3
"""Download the raw shipwreck sources into a cache directory (default: ./raw).

Sources (all free; credit shown in the layer):
  enc         NOAA Office of Coast Survey ENC Direct to GIS, wreck points + wreck areas, all six
              scale bands (REST: encdirect.noaa.gov/arcgis/rest/services/encdirect/enc_<band>/MapServer).
              US Government work, public domain. Updated weekly by NOAA.
  mc          NOAA Office for Coastal Management / MarineCadastre.gov "Wrecks and Obstructions"
              (AWOIS 2016 + ENC 2023 synthesis, CC0 per data.gov). The AWOIS Wrecks and Obstructions
              Database itself was retired by NOAA; this is the maintained copy of its records.
              Mirror: PEDP "HIFLD Next" (curated by the MarineCadastre.gov team). Cross-checked:
              the MARCO Portal copy answers the same 41,941 count.
  wikidata    Wikidata shipwrecks with coordinates (CC0), via the public SPARQL endpoint.

Run: python3 fetch_sources.py [outdir] [--only enc,mc,wikidata]
Server side only. Refresh cadence is gated to once every 24 hours by refresh.py.
Standard library only.
"""
import json, os, sys, time, urllib.parse, urllib.request

UA = "GlobalStatusBot/1.0 (+https://globalstatus.app) shipwreck-layer"
ENC = "https://encdirect.noaa.gov/arcgis/rest/services/encdirect/enc_%s/MapServer/%d"
# (band, wreck point layer id, wreck area layer id), taken from each MapServer's layer list.
ENC_LAYERS = [
    ("overview", 24, None),
    ("general", 29, 84),
    ("coastal", 33, 120),
    ("approach", 39, 163),
    ("harbour", 36, 158),
    ("berthing", 21, 77),
]
MC_URL = ("https://hifld.publicenvirodata.org/storage/hifld/wrecks-and-obstructions-1/"
          "wrecks-and-obstructions-1/v1.0.0/geojson/wrecks-and-obstructions-1-geojson.geojson")
WD = "https://query.wikidata.org/sparql"


def get(url, timeout=120, retries=4, accept=None):
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, **({"Accept": accept} if accept else {})})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # network or HTTP error: back off and retry
            last = e
            time.sleep(2 + 3 * i)
    raise RuntimeError("fetch failed: %s (%s)" % (url[:120], last))


def fetch_enc(out):
    meta = {}
    for band, pt, ar in ENC_LAYERS:
        for kind, lid in (("point", pt), ("area", ar)):
            if lid is None:
                continue
            base = ENC % (band, lid)
            count = json.loads(get(base + "/query?where=1%3D1&returnCountOnly=true&f=json"))["count"]
            lmeta = json.loads(get(base + "?f=json"))
            oid = next((f["name"] for f in lmeta.get("fields", []) if f.get("type") == "esriFieldTypeOID"), None)
            feats, off = [], 0
            while off < count:
                params = {"where": "1=1", "outFields": "*", "outSR": 4326, "f": "geojson",
                          "resultOffset": off, "resultRecordCount": 1000}
                if oid:  # stable paging when the layer exposes an object-id field
                    params["orderByFields"] = oid
                page = json.loads(get(base + "/query?" + urllib.parse.urlencode(params), timeout=180))
                if "error" in page:
                    raise RuntimeError("ENC Direct %s/%s: %s" % (band, kind, page["error"]))
                got = page.get("features", [])
                if not got:
                    break
                feats += got
                off += len(got)
                time.sleep(0.3)
            if len(feats) < count * 0.98:
                raise RuntimeError("ENC Direct %s/%s: got %d of %d" % (band, kind, len(feats), count))
            meta["%s_%s" % (band, kind)] = {"server_count": count, "downloaded": len(feats), "layer": lid}
            json.dump({"type": "FeatureCollection", "features": feats}, open(os.path.join(out, "enc-%s-%s.geojson" % (band, kind)), "w"))
            print("enc", band, kind, count, len(feats))
    meta["fetched"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    json.dump(meta, open(os.path.join(out, "enc-meta.json"), "w"), indent=1)


def fetch_mc(out):
    data = get(MC_URL, timeout=300)
    open(os.path.join(out, "mc-wrecks-obstructions.geojson"), "wb").write(data)
    print("mc bytes", len(data))


def sparql(query):
    url = WD + "?" + urllib.parse.urlencode({"query": query})
    return json.loads(get(url, timeout=180, accept="application/sparql-results+json"))["results"]["bindings"]


def fetch_wikidata(out):
    page, rows = 4000, {"core": [], "types": [], "events": [], "notable": []}
    Q = {
        "core": "SELECT ?w ?lbl ?c WHERE { ?w wdt:P31 wd:Q852190 ; wdt:P625 ?c . OPTIONAL { ?w rdfs:label ?lbl FILTER(lang(?lbl)='en') } } ORDER BY ?w",
        "types": "SELECT ?w ?tl WHERE { ?w wdt:P31 wd:Q852190 ; wdt:P625 [] ; wdt:P31 ?t . FILTER(?t != wd:Q852190) ?t rdfs:label ?tl FILTER(lang(?tl)='en') } ORDER BY ?w ?tl",
        "events": ("SELECT ?w ?d ?cl ?dead WHERE { ?w wdt:P31 wd:Q852190 ; wdt:P625 [] ; p:P793 ?st . ?st ps:P793 ?ev ; pq:P585 ?d . "
                   "VALUES ?ev { wd:Q906512 wd:Q30880545 wd:Q1786766 } "
                   "OPTIONAL { ?st pq:P1120 ?dead } "
                   "OPTIONAL { ?st (pq:P828|pq:P1478|pq:P770) ?cz . ?cz rdfs:label ?cl FILTER(lang(?cl)='en') } } ORDER BY ?w ?d"),
        # Notable ships not typed as shipwreck, with a dated shipwrecking/sinking/scuttling event and
        # coordinates (on the event or on the item).
        "notable": ("SELECT ?w ?lbl ?c ?d ?tl ?dead ?cl WHERE { VALUES ?ev { wd:Q906512 wd:Q30880545 wd:Q1786766 } "
                    "?w p:P793 ?st . ?st ps:P793 ?ev ; pq:P585 ?d . { ?st pq:P625 ?c } UNION { ?w wdt:P625 ?c } "
                    "FILTER NOT EXISTS { ?w wdt:P31 wd:Q852190 } "
                    "OPTIONAL { ?w rdfs:label ?lbl FILTER(lang(?lbl)='en') } "
                    "OPTIONAL { ?w wdt:P31 ?t . ?t rdfs:label ?tl FILTER(lang(?tl)='en') } "
                    "OPTIONAL { ?st pq:P1120 ?dead } "
                    "OPTIONAL { ?st (pq:P828|pq:P1478|pq:P770) ?cz . ?cz rdfs:label ?cl FILTER(lang(?cl)='en') } } ORDER BY ?w ?d"),
    }
    for name, q in Q.items():
        off = 0
        while True:
            got = sparql(q + " LIMIT %d OFFSET %d" % (page, off))
            rows[name] += [{k: v["value"] for k, v in b.items()} for b in got]
            print("wikidata", name, off, len(got))
            if len(got) < page:
                break
            off += page
            time.sleep(1)
    # Entity-level cause of destruction (P770) where the item itself carries it.
    got = sparql("SELECT ?w ?cl WHERE { ?w wdt:P31 wd:Q852190 ; wdt:P625 [] ; wdt:P770 ?cz . ?cz rdfs:label ?cl FILTER(lang(?cl)='en') }")
    rows["cause_item"] = [{k: v["value"] for k, v in b.items()} for b in got]
    rows["fetched"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    json.dump(rows, open(os.path.join(out, "wikidata-shipwrecks.json"), "w"))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    only = [a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--only=")]
    only = only[0].split(",") if only else ["enc", "mc", "wikidata"]
    out = args[0] if args else "raw"
    os.makedirs(out, exist_ok=True)
    if "enc" in only: fetch_enc(out)
    if "mc" in only: fetch_mc(out)
    if "wikidata" in only: fetch_wikidata(out)
