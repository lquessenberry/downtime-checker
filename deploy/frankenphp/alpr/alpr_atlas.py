#!/usr/bin/env python3
"""Agency layer from the EFF Atlas of Surveillance (CC BY 4.0, credit EFF / Reynolds School of
Journalism, UNR). Usage: alpr_atlas.py OUT.json GAZ.json.gz [CSV] [--tech "Face Recognition" --kind face-agencies]
Keeps one row per agency that the Atlas lists with automated license plate readers
(or with the technology named by --tech, e.g. "Face Recognition" or "Cell-site Simulator"):
agency name, kind, vendor names, and the centre of its city or county. No summaries, no
news links, no people. Agency points are NOT camera locations.
Without a CSV argument it downloads https://www.atlasofsurveillance.org/download.csv.
"""
import csv
import datetime
import gzip
import io
import json
import math
import os
import re
import sys
import tempfile
import urllib.request

CSV_URL = "https://www.atlasofsurveillance.org/download.csv"
USER_AGENT = "GlobalStatus-ALPR/1.0 (+https://globalstatus.app; contact lquessenberry@gmail.com) weekly Atlas of Surveillance refresh"
LICENCE = "CC BY 4.0, Electronic Frontier Foundation and Reynolds School of Journalism, University of Nevada, Reno"
TECH = "Automated License Plate Readers"
MIN_ROWS = 1500

STATE_CENTRES = {}  # filled from us-states.json when present


def norm_place(name):
    n = name.lower()
    n = re.sub(r"\s+(city and borough|municipality|consolidated government|metropolitan government|unified government|urban county|city|town|village|borough|cdp|plantation|comunidad|zona urbana)(\s*\(.*\))?$", "", n)
    n = re.sub(r"\s*\(.*?\)", "", n)
    n = n.replace("saint ", "st ").replace("st. ", "st ").replace("ft. ", "fort ").replace("mt. ", "mount ")
    return re.sub(r"[^a-z0-9]+", " ", n).strip()


def norm_county(name):
    n = name.lower()
    n = re.sub(r"\s+(county|parish|borough|census area|municipality|city and borough)$", "", n)
    n = n.replace("saint ", "st ").replace("st. ", "st ")
    return re.sub(r"[^a-z0-9]+", " ", n).strip()


def load_gaz(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return json.load(f)


def _d2(a, b):
    return (a[0] - b[0]) ** 2 + ((a[1] - b[1]) * math.cos(math.radians(a[0]))) ** 2


def locate(gaz, city, county, state):
    """((lat, lon), precision) with precision city, county or none."""
    cands = gaz["places"].get(state + "|" + norm_place(city), []) if city else []
    cty = gaz["counties"].get(state + "|" + norm_county(county)) if county else None
    if cands:
        if len(cands) > 1 and cty:
            cands = sorted(cands, key=lambda p: _d2(p, cty))
        return tuple(cands[0]), "city"
    if cty:
        return tuple(cty), "county"
    return None, "none"


def vendors_of(v):
    out = []
    for x in re.split(r"[;,]", v or ""):
        x = x.strip()
        if x and x.lower() not in {o.lower() for o in out}:
            out.append(x[:40])
    return out[:5]


def build(csv_text, gaz, state_centres=None, tech=TECH, kind="alpr-agencies"):
    rd = csv.DictReader(io.StringIO(csv_text))
    agencies, total, unplaced = {}, 0, 0
    for r in rd:
        if (r.get("Technology") or "").strip() != tech:
            continue
        total += 1
        state = (r.get("State") or "").strip().upper()
        agency = re.sub(r"\s+", " ", (r.get("Agency") or "")).strip()
        if not agency or not state:
            continue
        pos, prec = locate(gaz, (r.get("City") or "").strip(), (r.get("County") or "").strip(), state)
        if not pos and state_centres and state in state_centres:
            pos, prec = tuple(state_centres[state]), "state"
        if not pos:
            unplaced += 1
            continue
        key = (agency.lower(), state)
        a = agencies.get(key)
        vend = vendors_of(r.get("Vendor"))
        flock = tech == TECH and "flock" in (r.get("Vendor", "") + " " + r.get("Summary", "")).lower()
        if a:
            for v in vend:
                if v.lower() not in {x.lower() for x in a["vendors"]}:
                    a["vendors"].append(v)
            a["flock"] = a["flock"] or flock
            continue
        agencies[key] = {"name": agency[:90], "kind": (r.get("Type of LEA") or "").strip()[:40],
                         "juris": (r.get("Type of Juris") or "").strip()[:24], "city": (r.get("City") or "").strip()[:40],
                         "county": (r.get("County") or "").strip()[:40], "state": state, "vendors": vend,
                         "flock": flock, "lat": pos[0], "lon": pos[1], "prec": prec}
    rows = sorted(agencies.values(), key=lambda a: (a["state"], a["name"]))
    by_state = {}
    for a in rows:
        by_state[a["state"]] = by_state.get(a["state"], 0) + 1
    pidx = {"city": 0, "county": 1, "state": 2}
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "v": 1, "kind": kind, "licence": LICENCE, "fetchedAt": now,
        "source": "EFF Atlas of Surveillance, technology: %s (atlasofsurveillance.org)" % tech,
        "fields": ["lat", "lon", "name", "kind", "state", "city", "county", "vendors", "flock", "precision"],
        "atlasRows": total, "unplaced": unplaced, "count": len(rows), "flock": sum(1 for a in rows if a["flock"]),
        "byState": by_state,
        "r": [[round(a["lat"], 4), round(a["lon"], 4), a["name"], a["kind"], a["state"], a["city"], a["county"],
               a["vendors"], 1 if a["flock"] else 0, pidx[a["prec"]]] for a in rows],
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
        print(json.dumps({"ok": False, "error": "usage: alpr_atlas.py OUT GAZ [CSV]"}))
        return 2
    args = [a for a in argv]
    tech, kind = TECH, "alpr-agencies"
    for flag in ("--tech", "--kind"):
        if flag in args:
            i = args.index(flag)
            val = args[i + 1]
            del args[i:i + 2]
            if flag == "--tech":
                tech = val
            else:
                kind = val
    argv = args
    out, gazp = argv[1], argv[2]
    try:
        if len(argv) > 3:
            text = open(argv[3], encoding="utf-8-sig").read()
        else:
            req = urllib.request.Request(CSV_URL, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=120) as r:
                text = r.read().decode("utf-8-sig", "replace")
        centres = {}
        states_json = os.path.join(os.path.dirname(gazp), "..", "..", "..", "globalstatus", "geo", "us-states.json")
        for cand in (os.environ.get("GS_US_STATES"), "/app/public/geo/us-states.json", states_json):
            if cand and os.path.isfile(cand):
                d = json.load(open(cand, encoding="utf-8"))
                centres = {k: [v["c"][1], v["c"][0]] for k, v in d["states"].items() if v.get("c")}
                break
        doc = build(text, load_gaz(gazp), centres, tech, kind)
        floor = MIN_ROWS if tech == TECH else 40
        if doc["atlasRows"] < floor or doc["count"] < floor * 0.8:
            raise RuntimeError("Atlas returned only %d %s rows" % (doc["atlasRows"], tech))
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(e)[:300]}))
        return 1
    d = os.path.dirname(os.path.abspath(out))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".atlas-", suffix=".tmp")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(doc, f, separators=(",", ":"), ensure_ascii=False)
    os.chmod(tmp, 0o644)
    os.replace(tmp, out)
    write_twin(out)
    print(json.dumps({"ok": True, "count": doc["count"], "atlasRows": doc["atlasRows"], "unplaced": doc["unplaced"]}))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
