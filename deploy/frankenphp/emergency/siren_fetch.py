#!/usr/bin/env python3
"""US emergency=siren fetch (OpenStreetMap, ODbL). Same polite Overpass client as the
speed-camera fetcher. Nodes, ways and relations. `out center` and no `meta`.
Kept tags: position, siren:type, siren:purpose, operator. No editor names.
"""
import datetime
import json
import os
import re
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "alpr"))
import alpr_lib as L  # noqa: E402

FORMAT = 1
LICENCE = "ODbL 1.0, (c) OpenStreetMap contributors"
RAW_MIN_TOTAL = 20
DROP_KEEP = 0.9
FIELDS = ["lat", "lon", "type", "purpose", "operator", "state"]


def tile_selector(t):
    b = "%s,%s,%s,%s" % (t["s"], t["w"], t["n"], t["e"])
    return ('node["emergency"="siren"](%s);'
            'way["emergency"="siren"](%s);'
            'relation["emergency"="siren"](%s);' % (b, b, b))


def country_selector(iso):
    return ('area["ISO3166-1"="%s"]["admin_level"="2"]->.a;'
            '(node["emergency"="siren"](area.a);'
            'way["emergency"="siren"](area.a);'
            'relation["emergency"="siren"](area.a););' % iso)


class SirenOverpass(L.Overpass):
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
    v = re.sub(r"(https?://|www\.)\S*", "", str(v or ""), flags=re.I)
    v = re.sub(r"\s+", " ", v).strip()
    return sys.intern(v[:n])


def element_to_row(el):
    if el.get("type") not in ("node", "way", "relation"):
        return None
    tags = el.get("tags") or {}
    if tags.get("emergency") != "siren":
        return None
    lat, lon = el.get("lat"), el.get("lon")
    if lat is None or lon is None:
        c = el.get("center") or {}
        lat, lon = c.get("lat"), c.get("lon")
    if lat is None or lon is None:
        return None
    geom = {"node": 0, "way": 1, "relation": 2}[el["type"]]
    return (geom, el["id"], round(float(lat), 5), round(float(lon), 5),
            _clip(tags.get("siren:type"), 40),
            _clip(tags.get("siren:purpose"), 48),
            _clip(tags.get("operator"), 80))


def elements_to_rows(elements):
    out = {}
    for el in elements:
        c = element_to_row(el)
        if c:
            out[(c[0], c[1])] = c
    return out


def build(rows_in, states, base_time, stats):
    tables = {k: [] for k in ("type", "purpose", "operator")}
    index = {k: {} for k in tables}

    def code(table, value):
        if not value:
            return -1
        key = value.lower()
        if key not in index[table]:
            index[table][key] = len(tables[table])
            tables[table].append(value)
        return index[table][key]

    scodes = sorted({st for _, st in rows_in})
    sidx = {s: i for i, s in enumerate(scodes)}
    rows, by_state = [], {}
    for c, state in sorted(rows_in, key=lambda x: (x[0][0], x[0][1])):
        rows.append([c[2], c[3], code("type", c[4]), code("purpose", c[5]), code("operator", c[6]), sidx[state]])
        by_state[state] = by_state.get(state, 0) + 1
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "v": FORMAT, "kind": "emergency-sirens", "licence": LICENCE,
        "source": "OpenStreetMap via Overpass; emergency=siren nodes, ways and relations",
        "asOf": base_time or now, "fetchedAt": now, "count": len(rows),
        "fields": FIELDS,
        "types": tables["type"], "purposes": tables["purpose"], "operators": tables["operator"],
        "states": scodes,
        "stateNames": {c: states.names.get(c, c) for c in scodes},
        "byState": by_state, "excludedOutsideUS": stats.get("outside", 0),
        "stats": stats, "r": rows,
    }


def write_twin(path):
    import gzip
    import shutil
    tmp = path + ".gz.tmp"
    with open(path, "rb") as src, gzip.open(tmp, "wb", compresslevel=9) as dst:
        shutil.copyfileobj(src, dst)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path + ".gz")


def main(argv):
    if len(argv) < 3:
        print(json.dumps({"ok": False, "error": "usage: siren_fetch.py OUT STATES_JSON"}))
        return 2
    out_path, states_path = argv[1], argv[2]
    t0 = os.times()[4]
    states = L.States(states_path)
    op = SirenOverpass()
    try:
        leaves = op.plan(L.seed_tiles())
        print("planned %d tiles in %d requests" % (len(leaves), op.requests), file=sys.stderr, flush=True)
        merged = {}
        for i, t in enumerate(leaves):
            els = op.fetch_tile(t)
            local = elements_to_rows(els)
            if t["probed"] > 0 and len(local) < t["probed"] * (1 - L.TILE_TOLERANCE):
                raise RuntimeError("tile %s returned %d of %d sirens" % ((t["s"], t["w"]), len(local), t["probed"]))
            merged.update(local)
            print("tile %d/%d kept %d running %d" % (i + 1, len(leaves), len(local), len(merged)), file=sys.stderr, flush=True)
        raw = len(merged)
        if raw < RAW_MIN_TOTAL:
            raise RuntimeError("only %d sirens found (floor %d)" % (raw, RAW_MIN_TOTAL))
        foreign = set()
        for iso in ("CA", "MX"):
            foreign |= set(elements_to_rows(op.fetch_country(iso)).keys())
            print("excluded %s so far %d" % (iso, len(foreign)), file=sys.stderr, flush=True)
        rows, outside = [], 0
        for k, c in merged.items():
            if k in foreign:
                outside += 1
                continue
            st = states.find(c[2], c[3])
            if not st:
                outside += 1
                continue
            rows.append((c, st))
        doc = build(rows, states, op.base_time, {"tiles": len(leaves), "requests": op.requests, "raw": raw,
                                                  "outside": outside, "seconds": round(os.times()[4] - t0, 1)})
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(e)[:300], "requests": op.requests}))
        return 1
    d = os.path.dirname(os.path.abspath(out_path)) or "."
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".siren-", suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(doc, f, separators=(",", ":"), ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, out_path)
    write_twin(out_path)
    print(json.dumps({"ok": True, "count": doc["count"], "asOf": doc["asOf"],
                      "requests": op.requests, "tiles": len(leaves), "seconds": doc["stats"]["seconds"]}))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
