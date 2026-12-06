#!/usr/bin/env python3
"""Daily ALPR camera refresh (OpenStreetMap, ODbL). Usage:
    alpr_fetch.py OUT.json /app/public/geo/us-states.json [PREVIOUS.json]

Tiles the US with Overpass (adaptive splitting, one request at a time, 1 s apart, DeFlock's
own Overpass first), takes Canadian and Mexican cameras out, puts each camera in a state,
and writes one compact file. Refuses to overwrite a good file with a short one.
Last stdout line is a JSON summary for the poller.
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


def build(cams, states, base_time, stats):
    """cams: list of (Cam, state code) pairs, US only. Returns the output document."""
    brands, ops, bidx, oidx = [], [], {}, {}
    scodes = sorted({st for _, st in cams})
    sidx = {s: i for i, s in enumerate(scodes)}
    rows = []
    by_state, by_brand = {}, {}
    flock = 0
    for c, state in sorted(cams, key=lambda x: (x[0].t, x[0].id)):
        b = c.brand
        key = b.lower()
        if b and key not in bidx:
            bidx[key] = len(brands)
            brands.append(b)
        o = c.op
        okey = o.lower()
        if o and okey not in oidx:
            oidx[okey] = len(ops)
            ops.append(o)
        d = c.dirs
        dirv = -1 if not d else (int(round(d[0])) % 360 if len(d) == 1 else [int(round(x)) % 360 for x in d][:6])
        rows.append([c.lat, c.lon, c.t, c.id, dirv, bidx.get(key, -1), oidx.get(okey, -1),
                     sidx[state], c.edited, c.zone, c.mount])
        by_state[state] = by_state.get(state, 0) + 1
        bl = brands[bidx[key]] if b else "Not tagged"
        by_brand[bl] = by_brand.get(bl, 0) + 1
        if "flock" in key:
            flock += 1
    top = sorted(by_brand.items(), key=lambda kv: -kv[1])[:25]
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "v": FORMAT, "kind": "alpr-cameras", "licence": LICENCE,
        "source": "OpenStreetMap via Overpass; tags man_made=surveillance + surveillance:type=ALPR (tag logic as DeFlock, MIT)",
        "asOf": base_time or now, "fetchedAt": now, "count": len(rows), "flock": flock,
        "fields": ["lat", "lon", "osmType", "osmId", "dir", "brand", "operator", "state", "edited", "zone", "mount"],
        "brands": brands, "operators": ops, "states": scodes,
        "stateNames": {c: states.names.get(c, c) for c in scodes},
        "byState": by_state, "topBrands": [[k, v] for k, v in top],
        "withDirection": sum(1 for r in rows if r[4] != -1), "excludedOutsideUS": stats.get("outside", 0),
        "stats": stats, "r": rows,
    }



def write_twin(path):
    """Write path + '.gz' next to the JSON so Caddy serves it precompressed (no live compression of 10 MB)."""
    import gzip
    import shutil
    tmp = path + ".gz.tmp"
    with open(path, "rb") as src, gzip.open(tmp, "wb", compresslevel=6) as dst:
        shutil.copyfileobj(src, dst)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path + ".gz")


def main(argv):
    if len(argv) < 3:
        print(json.dumps({"ok": False, "error": "usage: alpr_fetch.py OUT STATES_JSON [PREVIOUS]"}))
        return 2
    out_path, states_path = argv[1], argv[2]
    prev_path = argv[3] if len(argv) > 3 else out_path
    t0 = os.times()[4]
    states = L.States(states_path)
    op = L.Overpass()
    try:
        leaves = op.plan(L.seed_tiles())
        merged = {}
        for t in leaves:
            els = op.fetch_tile(t)
            local = L.elements_to_cameras(els)
            if t["probed"] > 0 and len(local) < t["probed"] * (1 - L.TILE_TOLERANCE):
                raise RuntimeError("tile %s returned %d of %d cameras" % ((t["s"], t["w"]), len(local), t["probed"]))
            merged.update(local)
        raw = len(merged)
        if raw < L.RAW_MIN_TOTAL:
            raise RuntimeError("only %d cameras found (floor %d), keeping the previous file" % (raw, L.RAW_MIN_TOTAL))
        foreign = set()
        for iso in ("CA", "MX"):
            foreign |= set(L.elements_to_cameras(op.fetch_country(iso)).keys())
        cams, outside = [], 0
        for k, c in merged.items():
            if k in foreign:
                outside += 1
                continue
            st = states.find(c.lat, c.lon)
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
    # Never replace a bigger file with one that lost more than 10 percent of it.
    try:
        with open(prev_path, encoding="utf-8") as f:
            head = f.read(4096)  # count sits before the rows; do not parse the whole old file
        m = re.search(r'"count":(\d+)', head)
        prev = int(m.group(1)) if m else 0
        if prev and doc["count"] < prev * 0.9:
            print(json.dumps({"ok": False, "error": "new count %d is under 90%% of the previous %d, kept the previous file" % (doc["count"], prev)}))
            return 1
    except (OSError, ValueError):
        pass
    d = os.path.dirname(os.path.abspath(out_path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".alpr-", suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(doc, f, separators=(",", ":"), ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, out_path)
    write_twin(out_path)
    print(json.dumps({"ok": True, "count": doc["count"], "asOf": doc["asOf"], "requests": op.requests,
                      "tiles": len(leaves), "seconds": doc["stats"]["seconds"]}))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
