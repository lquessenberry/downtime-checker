#!/usr/bin/env python3
"""Weekly CCTV camera refresh (OpenStreetMap, ODbL). Usage:
    cctv_fetch.py OUT.json /path/to/us-states.json [PREVIOUS.json]

Same polite Overpass tiling as alpr_fetch.py (one request at a time, 1 s apart, DeFlock's own
Overpass first, adaptive splitting), but the query is surveillance nodes and ways
(man_made=surveillance) EXCLUDING surveillance:type=ALPR, which the ALPR layer already holds.
Canadian and Mexican cameras are taken out, each camera is put in a state, and one compact file
is written. It keeps only a camera's fixed public position and its equipment tags
(surveillance, surveillance:type, surveillance:zone, camera:type, operator). The query asks
Overpass for no editor names, user ids or changesets, so none are ever read. Refuses to
overwrite a good file with a short one. Last stdout line is a JSON summary.
"""
import datetime
import json
import os
import re
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alpr_lib as L  # noqa: E402

FORMAT = 1
LICENCE = "ODbL 1.0, (c) OpenStreetMap contributors"
RAW_MIN_TOTAL = 10000          # a short answer is a failed answer (about 48,000 expected)
DROP_KEEP = 0.9                # never replace a file with one that lost more than 10 percent

# Some mappers put the plate-reader maker in the other tags (surveillance=alpr, surveillance=flock,
# camera:type=alpr, typos like aplr and alrp). Those are the ALPR layer's, not CCTV.
PLATE_READER = re.compile(r"alpr|aplr|alrp|\blpr\b|license.?plate|flock")

FIELDS = ["lat", "lon", "surveillance", "type", "zone", "camera", "operator", "state"]


def tile_selector(t):
    b = "%s,%s,%s,%s" % (t["s"], t["w"], t["n"], t["e"])
    return ('node["man_made"="surveillance"]["surveillance:type"!="ALPR"](%s);'
            'way["man_made"="surveillance"]["surveillance:type"!="ALPR"](%s);' % (b, b))


def country_selector(iso):
    return ('area["ISO3166-1"="%s"]["admin_level"="2"]->.a;'
            '(node["man_made"="surveillance"]["surveillance:type"!="ALPR"](area.a);'
            'way["man_made"="surveillance"]["surveillance:type"!="ALPR"](area.a););' % iso)


class CctvOverpass(L.Overpass):
    """The ALPR Overpass client with this layer's query. `out center` gives a way its centre,
    and no `meta`, so no editor name ever leaves Overpass."""

    def count(self, t):
        d = self.query("[out:json][timeout:50];(%s);out count;" % tile_selector(t))
        for el in d.get("elements", []):
            if el.get("type") == "count":
                return int((el.get("tags") or {}).get("total") or 0)
        return 0

    def fetch_country(self, iso):
        return self.query("[out:json][timeout:90];%sout center qt;" % country_selector(iso)).get("elements", [])

    def fetch_tile(self, t):
        return self.query("[out:json][timeout:60];(%s);out center qt;" % tile_selector(t)).get("elements", [])


def _clip(v, n):
    v = re.sub(r"\s+", " ", str(v or "")).strip()
    return sys.intern(v[:n])


def element_to_camera(el):
    """(type, id, lat, lon, surveillance, stype, zone, camera, operator) or None. Never an editor name."""
    tags = el.get("tags") or {}
    if tags.get("man_made") != "surveillance":
        return None
    stype = _clip(tags.get("surveillance:type"), 24)
    if "alpr" in stype.lower():
        return None  # plate readers belong to the ALPR layer
    lat, lon = el.get("lat"), el.get("lon")
    if lat is None or lon is None:
        c = el.get("center") or {}
        lat, lon = c.get("lat"), c.get("lon")
    if lat is None or lon is None:
        return None
    setting, ctype = _clip(tags.get("surveillance"), 24).lower(), _clip(tags.get("camera:type"), 24).lower()
    if PLATE_READER.search(setting) or PLATE_READER.search(stype.lower()) or PLATE_READER.search(ctype):
        return None
    return (1 if el.get("type") == "way" else 0, el["id"], round(lat, 5), round(lon, 5),
            setting, stype.lower(), _clip(tags.get("surveillance:zone"), 24).lower(),
            ctype, _clip(tags.get("operator"), 80))


def elements_to_cameras(elements):
    out = {}
    for el in elements:
        c = element_to_camera(el)
        if c:
            out[(c[0], c[1])] = c
    return out


def build(cams, states, base_time, stats):
    """cams: list of (camera tuple, state code) pairs, US only. Returns the output document."""
    tables = {k: [] for k in ("surveillance", "type", "zone", "camera", "operator")}
    index = {k: {} for k in tables}

    def code(table, value):
        if not value:
            return -1
        key = value.lower()
        if key not in index[table]:
            index[table][key] = len(tables[table])
            tables[table].append(value)
        return index[table][key]

    scodes = sorted({st for _, st in cams})
    sidx = {s: i for i, s in enumerate(scodes)}
    rows, by_state = [], {}
    for c, state in sorted(cams, key=lambda x: (x[0][0], x[0][1])):
        rows.append([c[2], c[3], code("surveillance", c[4]), code("type", c[5]), code("zone", c[6]),
                     code("camera", c[7]), code("operator", c[8]), sidx[state]])
        by_state[state] = by_state.get(state, 0) + 1
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "v": FORMAT, "kind": "cctv-cameras", "licence": LICENCE,
        "source": "OpenStreetMap via Overpass; tag man_made=surveillance, excluding surveillance:type=ALPR",
        "asOf": base_time or now, "fetchedAt": now, "count": len(rows),
        "fields": FIELDS,
        "surveillance": tables["surveillance"], "types": tables["type"], "zones": tables["zone"],
        "cameraTypes": tables["camera"], "operators": tables["operator"], "states": scodes,
        "stateNames": {c: states.names.get(c, c) for c in scodes},
        "byState": by_state, "excludedOutsideUS": stats.get("outside", 0),
        "stats": stats, "r": rows,
    }


def main(argv):
    if len(argv) < 3:
        print(json.dumps({"ok": False, "error": "usage: cctv_fetch.py OUT STATES_JSON [PREVIOUS]"}))
        return 2
    out_path, states_path = argv[1], argv[2]
    prev_path = argv[3] if len(argv) > 3 else out_path
    t0 = os.times()[4]
    states = L.States(states_path)
    op = CctvOverpass()
    try:
        leaves = op.plan(L.seed_tiles())
        merged = {}
        for t in leaves:
            els = op.fetch_tile(t)
            local = elements_to_cameras(els)
            if t["probed"] > 0 and len(local) < t["probed"] * (1 - L.TILE_TOLERANCE):
                raise RuntimeError("tile %s returned %d of %d cameras" % ((t["s"], t["w"]), len(local), t["probed"]))
            merged.update(local)
        raw = len(merged)
        if raw < RAW_MIN_TOTAL:
            raise RuntimeError("only %d cameras found (floor %d), keeping the previous file" % (raw, RAW_MIN_TOTAL))
        foreign = set()
        for iso in ("CA", "MX"):
            foreign |= set(elements_to_cameras(op.fetch_country(iso)).keys())
        cams, outside = [], 0
        for k, c in merged.items():
            if k in foreign:
                outside += 1
                continue
            st = states.find(c[2], c[3])
            if not st:
                outside += 1
                continue
            cams.append((c, st))
        del merged
        doc = build(cams, states, op.base_time, {"tiles": len(leaves), "requests": op.requests, "raw": raw,
                                                  "outside": outside, "seconds": round(os.times()[4] - t0, 1)})
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(e)[:300], "requests": op.requests}))
        return 1
    try:
        with open(prev_path, encoding="utf-8") as f:
            head = f.read(4096)  # count sits before the rows; do not parse the whole old file
        m = re.search(r'"count":(\d+)', head)
        prev = int(m.group(1)) if m else 0
        if prev and doc["count"] < prev * DROP_KEEP:
            print(json.dumps({"ok": False, "error": "new count %d is under 90%% of the previous %d, kept the previous file" % (doc["count"], prev)}))
            return 1
    except (OSError, ValueError):
        pass
    d = os.path.dirname(os.path.abspath(out_path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".cctv-", suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(doc, f, separators=(",", ":"), ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, out_path)
    L_write_twin(out_path)
    print(json.dumps({"ok": True, "count": doc["count"], "asOf": doc["asOf"], "requests": op.requests,
                      "tiles": len(leaves), "seconds": doc["stats"]["seconds"]}))
    return 0


def L_write_twin(path):
    import gzip
    import shutil
    tmp = path + ".gz.tmp"
    with open(path, "rb") as src, gzip.open(tmp, "wb", compresslevel=9) as dst:
        shutil.copyfileobj(src, dst)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path + ".gz")


if __name__ == "__main__":
    sys.exit(main(sys.argv))
