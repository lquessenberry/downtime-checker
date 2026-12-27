#!/usr/bin/env python3
"""Build globalstatus/layers-data/crime/prisons.json.gz and sex-offender-registry.json.

Prisons: OpenStreetMap amenity=prison (nodes, ways, relations), fetched worldwide in
45x30 degree tiles from the public Overpass API (one query per tile:
nwr["amenity"="prison"](s,w,n,e); out center tags qt;). Ways and relations are
stored at their center. ODbL, (c) OpenStreetMap contributors. Pass the tile files
with --tiles DIR. Only name, operator, operator type and capacity are kept.

Registry: NCMEC "Map of Registered Sex Offenders in the United States" (May 2017),
counts read off the map PDF and rates per 100,000 total population as printed on it.
Pass the 51 state and DC rows with --ncmec JSON ({"AL": [count, rate], ...}).
"""
import argparse, glob, gzip, json, re

URL = re.compile(r"(https?://|www\.)\S*", re.I)

def clean(v, n=120):
    v = URL.sub("", str(v or "")).replace(";", ", ")
    v = re.sub(r"\s+", " ", v).strip()
    return v[:n]

def build_prisons(tiles, out):
    els = {}
    for f in sorted(glob.glob(tiles + "/*.json")):
        for e in json.load(open(f))["elements"]:
            els[(e["type"], e["id"])] = e
    rows = []
    for e in els.values():
        lat = e.get("lat", (e.get("center") or {}).get("lat"))
        lon = e.get("lon", (e.get("center") or {}).get("lon"))
        if lat is None or lon is None:
            continue
        t = e.get("tags", {})
        name = clean(t.get("name") or t.get("name:en") or t.get("official_name"))
        op = clean(t.get("operator"))
        try:
            cap = int(float(str(t.get("capacity", "")).replace(",", "")))
        except ValueError:
            cap = 0
        cap = cap if 0 < cap < 100000 else 0
        kind = clean(t.get("operator:type"), 24).lower()
        rows.append([round(lat, 4), round(lon, 4), name, op, cap, kind])
    rows.sort(key=lambda r: (r[0], r[1]))
    data = {"source": "OpenStreetMap contributors, ODbL", "count": len(rows), "rows": rows}
    with gzip.open(out, "wt", encoding="utf-8", compresslevel=9) as f:
        json.dump(data, f, separators=(",", ":"), ensure_ascii=False)
    print("prisons", len(rows))

NAMES = {"AL":"Alabama","AK":"Alaska","AZ":"Arizona","AR":"Arkansas","CA":"California","CO":"Colorado","CT":"Connecticut","DE":"Delaware","DC":"District of Columbia","FL":"Florida","GA":"Georgia","HI":"Hawaii","ID":"Idaho","IL":"Illinois","IN":"Indiana","IA":"Iowa","KS":"Kansas","KY":"Kentucky","LA":"Louisiana","ME":"Maine","MD":"Maryland","MA":"Massachusetts","MI":"Michigan","MN":"Minnesota","MS":"Mississippi","MO":"Missouri","MT":"Montana","NE":"Nebraska","NV":"Nevada","NH":"New Hampshire","NJ":"New Jersey","NM":"New Mexico","NY":"New York","NC":"North Carolina","ND":"North Dakota","OH":"Ohio","OK":"Oklahoma","OR":"Oregon","PA":"Pennsylvania","RI":"Rhode Island","SC":"South Carolina","SD":"South Dakota","TN":"Tennessee","TX":"Texas","UT":"Utah","VT":"Vermont","VA":"Virginia","WA":"Washington","WV":"West Virginia","WI":"Wisconsin","WY":"Wyoming"}

def build_registry(src, out):
    d = json.load(open(src))
    assert set(d) == set(NAMES), set(NAMES) ^ set(d)
    states = {k: {"name": NAMES[k], "count": v[0], "rate": v[1]} for k, v in sorted(d.items())}
    total = sum(v[0] for v in d.values())
    data = {
        "year": 2017, "national": {"count": 861837, "rate": 264},
        "states": states,
        "territories": [
            {"name": "Puerto Rico", "count": 2757, "rate": 81, "per": 100000},
            {"name": "Guam", "count": 795, "rate": 491, "per": 100000},
            {"name": "American Samoa", "count": 108, "rate": 20, "per": 10000},
            {"name": "Northern Mariana Islands", "count": 81, "rate": 15, "per": 10000},
            {"name": "St. Thomas and St. John, U.S. Virgin Islands", "count": 59, "rate": 11, "per": 10000},
            {"name": "St. Croix, U.S. Virgin Islands", "count": 58, "rate": 11, "per": 10000},
        ],
        "source": "NCMEC Map of Registered Sex Offenders in the United States, May 2017",
    }
    assert total + sum(t["count"] for t in data["territories"]) == 861837
    json.dump(data, open(out, "w"), separators=(",", ":"))
    print("registry states", len(states), "sum", total)

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--tiles"); ap.add_argument("--ncmec")
    ap.add_argument("--out", default="globalstatus/layers-data/crime")
    a = ap.parse_args()
    if a.tiles: build_prisons(a.tiles, a.out + "/prisons.json.gz")
    if a.ncmec: build_registry(a.ncmec, a.out + "/sex-offender-registry.json")
