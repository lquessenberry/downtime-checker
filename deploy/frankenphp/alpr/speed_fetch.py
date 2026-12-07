#!/usr/bin/env python3
"""Weekly speed and red-light camera refresh (OpenStreetMap, ODbL). Usage:
    speed_fetch.py OUT.json /path/to/us-states.json [PREVIOUS.json]

Same polite Overpass tiling as cctv_fetch.py (one request at a time, 1 s apart, DeFlock's own
Overpass first, adaptive splitting). The query is United States:
  nodes tagged highway=speed_camera, plus
  nodes and relations tagged enforcement=maxspeed or enforcement=traffic_signals.
Ways are not asked for. `out center` gives a relation its centre, and no `meta`, so no editor
name, user id or changeset is ever read. Kept tags are the position plus type (speed or
red-light), maxspeed and direction. Canadian and Mexican matches are taken out, each camera
is put in a state, and one compact file is written. Refuses to overwrite a good file with a
short one. Last stdout line is a JSON summary. Progress goes to stderr.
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
RAW_MIN_TOTAL = 100            # a short answer is a failed answer
DROP_KEEP = 0.9                # never replace a file with one that lost more than 10 percent

FIELDS = ["lat", "lon", "kind", "maxspeed", "direction", "state"]


def tile_selector(t):
    b = "%s,%s,%s,%s" % (t["s"], t["w"], t["n"], t["e"])
    return ('node["highway"="speed_camera"](%s);'
            'node["enforcement"="maxspeed"](%s);'
            'node["enforcement"="traffic_signals"](%s);'
            'relation["enforcement"="maxspeed"](%s);'
            'relation["enforcement"="traffic_signals"](%s);' % (b, b, b, b, b))


def country_selector(iso):
    return ('area["ISO3166-1"="%s"]["admin_level"="2"]->.a;'
            '(node["highway"="speed_camera"](area.a);'
            'node["enforcement"="maxspeed"](area.a);'
            'node["enforcement"="traffic_signals"](area.a);'
            'relation["enforcement"="maxspeed"](area.a);'
            'relation["enforcement"="traffic_signals"](area.a););' % iso)


class SpeedOverpass(L.Overpass):
    """The ALPR Overpass client with this layer's query. `out center` and no `meta`."""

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

    def plan(self, seed):
        """Same split as alpr_lib.Overpass.plan, with a line per count so a stall is visible."""
        leaves, queue = [], list(seed)
        print("counting %d seed tiles" % len(queue), file=sys.stderr, flush=True)
        seen = 0
        while queue:
            t = queue.pop(0)
            seen += 1
            n = self.count(t)
            print("count %d queue %d n=%d box %s,%s" % (seen, len(queue), n, t["s"], t["w"]), file=sys.stderr, flush=True)
            if n == 0:
                continue
            span = min(t["n"] - t["s"], t["e"] - t["w"])
            if n <= L.SPLIT_THRESHOLD or span <= L.MIN_TILE_SPAN:
                t = dict(t)
                t["probed"] = n
                leaves.append(t)
                continue
            my, mx = (t["s"] + t["n"]) / 2, (t["w"] + t["e"]) / 2
            queue += [
                {"s": t["s"], "w": t["w"], "n": my, "e": mx}, {"s": t["s"], "w": mx, "n": my, "e": t["e"]},
                {"s": my, "w": t["w"], "n": t["n"], "e": mx}, {"s": my, "w": mx, "n": t["n"], "e": t["e"]},
            ]
        return leaves


def _clip(v, n):
    v = re.sub(r"\s+", " ", str(v or "")).strip()
    return sys.intern(v[:n])


def element_to_camera(el):
    """(geom, id, lat, lon, kind, maxspeed, direction) or None. Never an editor name.
    geom is 0 for a node and 2 for a relation. Ways are dropped."""
    if el.get("type") not in ("node", "relation"):
        return None
    tags = el.get("tags") or {}
    highway = tags.get("highway") or ""
    enforcement = tags.get("enforcement") or ""
    if highway != "speed_camera" and enforcement not in ("maxspeed", "traffic_signals"):
        return None
    lat, lon = el.get("lat"), el.get("lon")
    if lat is None or lon is None:
        c = el.get("center") or {}
        lat, lon = c.get("lat"), c.get("lon")
    if lat is None or lon is None:
        return None
    kind = "red-light" if enforcement == "traffic_signals" else "speed"
    return (0 if el.get("type") == "node" else 2, el["id"], round(float(lat), 5), round(float(lon), 5),
            kind, _clip(tags.get("maxspeed"), 32), _clip(tags.get("direction") or tags.get("camera:direction"), 48))


def elements_to_cameras(elements):
    out = {}
    for el in elements:
        c = element_to_camera(el)
        if c:
            out[(c[0], c[1])] = c
    return out


def build(cams, states, base_time, stats):
    """cams: list of (camera tuple, state code) pairs, US only. Returns the output document."""
    tables = {k: [] for k in ("kind", "maxspeed", "direction")}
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
    rows, by_state, by_kind = [], {}, {}
    for c, state in sorted(cams, key=lambda x: (x[0][0], x[0][1])):
        rows.append([c[2], c[3], code("kind", c[4]), code("maxspeed", c[5]), code("direction", c[6]), sidx[state]])
        by_state[state] = by_state.get(state, 0) + 1
        by_kind[c[4]] = by_kind.get(c[4], 0) + 1
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "v": FORMAT, "kind": "speed-cameras", "licence": LICENCE,
        "source": "OpenStreetMap via Overpass; highway=speed_camera nodes, plus enforcement=maxspeed or enforcement=traffic_signals nodes and relations",
        "asOf": base_time or now, "fetchedAt": now, "count": len(rows),
        "fields": FIELDS,
        "kinds": tables["kind"], "maxspeeds": tables["maxspeed"], "directions": tables["direction"],
        "states": scodes,
        "stateNames": {c: states.names.get(c, c) for c in scodes},
        "byState": by_state, "byKind": by_kind, "excludedOutsideUS": stats.get("outside", 0),
        "stats": stats, "r": rows,
    }


def main(argv):
    if len(argv) < 3:
        print(json.dumps({"ok": False, "error": "usage: speed_fetch.py OUT STATES_JSON [PREVIOUS]"}))
        return 2
    out_path, states_path = argv[1], argv[2]
    prev_path = argv[3] if len(argv) > 3 else out_path
    t0 = os.times()[4]
    states = L.States(states_path)
    op = SpeedOverpass()
    try:
        leaves = op.plan(L.seed_tiles())
        print("planned %d tiles in %d requests" % (len(leaves), op.requests), file=sys.stderr, flush=True)
        merged = {}
        for i, t in enumerate(leaves):
            els = op.fetch_tile(t)
            local = elements_to_cameras(els)
            if t["probed"] > 0 and len(local) < t["probed"] * (1 - L.TILE_TOLERANCE):
                raise RuntimeError("tile %s returned %d of %d cameras" % ((t["s"], t["w"]), len(local), t["probed"]))
            merged.update(local)
            print("tile %d/%d kept %d running %d" % (i + 1, len(leaves), len(local), len(merged)), file=sys.stderr, flush=True)
        raw = len(merged)
        if raw < RAW_MIN_TOTAL:
            raise RuntimeError("only %d cameras found (floor %d), keeping the previous file" % (raw, RAW_MIN_TOTAL))
        foreign = set()
        for iso in ("CA", "MX"):
            foreign |= set(elements_to_cameras(op.fetch_country(iso)).keys())
            print("excluded %s so far %d" % (iso, len(foreign)), file=sys.stderr, flush=True)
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
            head = f.read(4096)
        m = re.search(r'"count":(\d+)', head)
        prev = int(m.group(1)) if m else 0
        if prev and doc["count"] < prev * DROP_KEEP:
            print(json.dumps({"ok": False, "error": "new count %d is under 90%% of the previous %d, kept the previous file" % (doc["count"], prev)}))
            return 1
    except (OSError, ValueError):
        pass
    d = os.path.dirname(os.path.abspath(out_path)) or "."
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".speed-", suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(doc, f, separators=(",", ":"), ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, out_path)
    L_write_twin(out_path)
    print(json.dumps({"ok": True, "count": doc["count"], "byKind": doc["byKind"], "asOf": doc["asOf"],
                      "requests": op.requests, "tiles": len(leaves), "seconds": doc["stats"]["seconds"]}))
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
