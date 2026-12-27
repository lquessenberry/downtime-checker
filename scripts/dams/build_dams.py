#!/usr/bin/env python3
"""Build globalstatus/infra/dams.json for GLOBAL MAJOR DAMS.

OpenStreetMap contributors (ODbL 1.0), tag man_made=dam (and its older twin
waterway=dam, which most mapped dams still carry), named dams only.
The raw answers come from Overpass, pulled once by hand while building the pack
(never by the site, never on a visit). One regional query per box:

    [out:json][timeout:180];
    (nwr["man_made"="dam"]["name"](SOUTH,WEST,NORTH,EAST);
     nwr["waterway"="dam"]["name"](SOUTH,WEST,NORTH,EAST););
    out tags center qt;

User-Agent for the pull: GlobalStatusApp/1.0 (+https://globalstatus.app)

Run: python3 scripts/dams/build_dams.py RAW_DIR [OUT_JSON]
"""
import glob
import json
import math
import os
import re
import sys
import time

UA = "GlobalStatusApp/1.0 (+https://globalstatus.app)"
FIELDS = ["lat", "lon", "name", "height_m", "river"]
# Tags that mark a weir. A weir is not a dam for this layer.
WEIR_TAGS = (("waterway", "weir"), ("man_made", "weir"), ("dam:type", "weir"), ("dam", "weir"), ("weir", None))
WEIR_NAME = re.compile(r"\bweirs?\b", re.I)
RIVER_KEYS = ("river", "waterway:name", "river:name", "dam:river", "water:name")
DEDUPE_KM = 3.0
MAJOR_HEIGHT_M = 15


def is_weir(tags):
    for key, val in WEIR_TAGS:
        got = tags.get(key)
        if got is not None and (val is None or got.strip().lower() == val):
            return True
    return any(WEIR_NAME.search(tags.get(k, "")) for k in ("name", "name:en"))


def height_m(tags):
    raw = (tags.get("height") or tags.get("dam:height") or "").strip().lower().replace(",", ".")
    m = re.match(r"^(\d+(?:\.\d+)?)\s*(m|meters?|metres?|ft|feet|')?$", raw)
    if not m:
        return None
    val = float(m.group(1))
    if m.group(2) in ("ft", "feet", "'"):
        val *= 0.3048
    if val <= 0 or val > 400:
        return None
    return round(val, 1) if val < 100 else int(round(val))


def is_major(tags):
    """Large (ICOLD: 15 m or more) or notable (has a Wikipedia article)."""
    h = height_m(tags)
    if h is not None and h >= MAJOR_HEIGHT_M:
        return True
    return bool((tags.get("wikipedia") or "").strip())


def river(tags):
    for key in RIVER_KEYS:
        val = (tags.get(key) or "").strip()
        if val and val.lower() not in ("yes", "no"):
            return val[:60]
    return ""


def clean(text, limit):
    return re.sub(r"\s+", " ", text or "").strip()[:limit]


def rows_from(elements):
    seen = set()
    out = []
    for e in elements:
        tags = e.get("tags") or {}
        key = (e.get("type"), e.get("id"))
        if key in seen:
            continue
        seen.add(key)
        if tags.get("man_made") != "dam" and tags.get("waterway") != "dam":
            continue
        # The English name when the map has one, so the card reads on any screen.
        name = clean(tags.get("name:en") or tags.get("name"), 80)
        if not clean(tags.get("name"), 80) or is_weir(tags) or not is_major(tags):
            continue
        if not name:
            continue
        lat = e.get("lat", (e.get("center") or {}).get("lat"))
        lon = e.get("lon", (e.get("center") or {}).get("lon"))
        if lat is None or lon is None or not (-90 <= lat <= 90 and -180 <= lon <= 180):
            continue
        out.append([round(lat, 4), round(lon, 4), name, height_m(tags), river(tags)])
    return out


def km(a, b):
    dy = (a[0] - b[0]) * 111.2
    dx = (a[1] - b[1]) * 111.2 * math.cos(math.radians((a[0] + b[0]) / 2))
    return math.hypot(dx, dy)


def score(r):
    return (r[3] is not None) + (1 if r[4] else 0)


def dedupe(rows):
    """One row per name within DEDUPE_KM (the nodes and ways of one dam)."""
    by = {}
    for r in sorted(rows, key=lambda r: (-score(r), r[2], r[0], r[1])):
        group = by.setdefault(r[2].casefold(), [])
        keep = None
        for g in group:
            if km(g, r) <= DEDUPE_KM:
                keep = g
                break
        if keep is None:
            group.append(r)
        else:
            if keep[3] is None and r[3] is not None:
                keep[3] = r[3]
            if not keep[4] and r[4]:
                keep[4] = r[4]
    out = [r for g in by.values() for r in g]
    out.sort(key=lambda r: (r[0], r[1], r[2]))
    return out


def build(raw_dir, out_path):
    elements = []
    for fn in sorted(glob.glob(os.path.join(raw_dir, "*.json"))):
        elements.extend(json.load(open(fn)).get("elements", []))
    rows = dedupe(rows_from(elements))
    body = {
        "source": "OpenStreetMap contributors",
        "license": "ODbL 1.0",
        "tags": "man_made=dam or waterway=dam, named only; weirs left out; kept if 15 m or higher, or has a Wikipedia article",
        "built": time.strftime("%Y-%m-%d"),
        "fields": FIELDS,
        "rows": rows,
    }
    text = json.dumps(body, ensure_ascii=False, separators=(",", ":"))
    with open(out_path, "w", encoding="utf-8") as fh:
        fh.write(text + "\n")
    print("%d dams, %d bytes" % (len(rows), len(text.encode())))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "globalstatus/infra/dams.json")
