#!/usr/bin/env python3
"""Bake the NTSB aviation accident history into compact per-year files.

Inputs (official NTSB downloads, public domain, https://data.ntsb.gov/avdata):
  avall.mdb    2008 to the last monthly refresh
  Pre2008.mdb  1982-2007 (eADMSPUB legacy records)
  PRE1982.MDB  1962-1981 (no coordinates: counted in the chart, never mapped)
Outputs:
  globalstatus/layers-data/aviation/index.json   per-year counts + file list (small, loaded first)
  globalstatus/layers-data/aviation/yYYYY.json   mapped events for one year (lazy, one per year)
  deploy/frankenphp/aviation/phases.json         phase code tables reused by the daily refresh

Usage: NTSB_AVALL_DATE=2026-12-01T06:55:28 build_ntsb_history.py AVALL.mdb PRE2008.mdb PRE1982.MDB
"""
import csv, datetime, io, json, os, subprocess, sys

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(REPO, "deploy", "frankenphp", "aviation"))
import ntsb_mdb  # noqa: E402

OUT = os.path.join(REPO, "globalstatus", "layers-data", "aviation")
SEVS = "FSMNIU"
ROW_FIELDS = ["ntsb_no", "mmdd", "lat", "lon", "sev", "type", "make", "model", "operator", "phase",
              "fatal", "serious", "minor", "aircraft", "far_part"]


def pack_year(y, rows):
    makes, phases = {}, {}
    out = []
    rows.sort(key=lambda r: (r[2], r[0]))
    for r in rows:
        ntsb, _eid, mmdd, lat, lon, sev, typ, make, model, oper, ph, f, s, m, n, part = r
        mi = makes.setdefault(make, len(makes))
        pi = phases.setdefault(ph, len(phases))
        out.append([ntsb, mmdd, lat, lon, sev, typ, mi, model, oper, pi, f, s, m, n, part])
    return {"y": y, "f": ROW_FIELDS, "mk": list(makes), "ph": list(phases), "r": out}


def pre1982_counts(mdb):
    data = subprocess.run(["mdb-export", mdb, "tblFirstHalf"], check=True, capture_output=True).stdout.decode("utf-8", "replace")
    years = {}
    for r in csv.DictReader(io.StringIO(data)):
        d = r.get("DATE_OCCURRENCE", "")
        if len(d) < 8:
            continue
        yy = int(d[6:8])
        y = 1900 + yy
        c = years.setdefault(y, {"records": 0, "accidents": 0, "incidents": 0, "fatalities": 0, **{k: 0 for k in SEVS}})
        c["records"] += 1
        cls = (r.get("ACC_INC_CLASS") or "").strip()
        if cls in ("A", "B", "F", "G"):
            c["accidents"] += 1
        elif cls in ("C", "D", "E", "H", "I"):
            c["incidents"] += 1
        # INJURY_INDEX (ct_Pre1982): F fatal, C serious, M minor, N none, Z unknown.
        c[{"F": "F", "C": "S", "M": "M", "N": "N"}.get((r.get("INJURY_INDEX") or "").strip(), "U")] += 1
        c["fatalities"] += ntsb_mdb.num(r.get("TOTAL_ABRD_FATAL"))
    return years


def main(avall, pre2008, pre1982):
    os.makedirs(OUT, exist_ok=True)
    have = ntsb_mdb.tables(pre2008)
    ph = ntsb_mdb.phase_tables(pre2008, have)
    seen = set()
    by_year = {}
    counts = {}
    stats = {}
    for name, mdb in (("avall", avall), ("pre2008", pre2008)):
        rows, ph, unmapped = ntsb_mdb.convert(mdb, ph)
        kept = mapped = 0
        yrs = []
        for row in rows:
            r = row["r"]
            if r[1] in seen or row["y"] < 1982:
                continue
            seen.add(r[1])
            kept += 1
            yrs.append(row["y"])
            c = counts.setdefault(row["y"], {"total": 0, "mapped": 0, "fatalities": 0, **{k: 0 for k in SEVS}})
            c["total"] += 1
            c[r[5]] += 1
            c["fatalities"] += r[11]
            if row["ok"]:
                c["mapped"] += 1
                mapped += 1
                by_year.setdefault(row["y"], []).append(r)
        stats[name] = {"events": kept, "mapped": mapped, "unmapped": kept - mapped,
                       "first_year": min(yrs), "last_year": max(yrs)}
    files = {}
    for y, rows in sorted(by_year.items()):
        body = json.dumps(pack_year(y, rows), separators=(",", ":"))
        fn = "y%d.json" % y
        with open(os.path.join(OUT, fn), "w") as fh:
            fh.write(body)
        files[str(y)] = fn
    old = pre1982_counts(pre1982)
    years = []
    for y in sorted(set(counts) | set(old)):
        if y in counts:
            years.append({"y": y, "src": "ntsb", **counts[y]})
        else:
            o = old[y]
            years.append({"y": y, "src": "ntsb-pre1982", "total": o["records"], "mapped": 0,
                          "fatalities": o["fatalities"], "accidents": o["accidents"], "incidents": o["incidents"],
                          **{k: o[k] for k in SEVS}})
    stats["pre1982"] = {"records": sum(o["records"] for o in old.values()), "first_year": min(old), "last_year": max(old)}
    index = {
        "v": 1,
        "built": datetime.date.today().isoformat(),
        # avall.zip date on data.ntsb.gov/avdata; the daily refresh applies NTSB
        # weekly update files published after this moment.
        "as_of": os.environ.get("NTSB_AVALL_DATE", ""),
        "fields": ROW_FIELDS,
        "sev": {"F": "Fatal", "S": "Serious injury", "M": "Minor injury", "N": "No injury", "I": "Incident only", "U": "Not recorded"},
        "years": years,
        "files": files,
        "recent": "/api/aviation/recent",
        "docket": "https://data.ntsb.gov/Docket/?NTSBNumber=",
        "sources": [
            {"id": "ntsb-avall", "label": "NTSB aviation accident database, avall.mdb (2008 on)", "url": "https://data.ntsb.gov/avdata", "licence": "Public domain (US Government work)", **stats["avall"]},
            {"id": "ntsb-pre2008", "label": "NTSB aviation accident database, Pre2008.mdb (1982-2007)", "url": "https://data.ntsb.gov/avdata", "licence": "Public domain (US Government work)", **stats["pre2008"]},
            {"id": "ntsb-pre1982", "label": "NTSB PRE1982.MDB (1962-1981, counts only, no coordinates)", "url": "https://data.ntsb.gov/avdata", "licence": "Public domain (US Government work)", **stats["pre1982"]},
        ],
        "note": "1962 and 1963 are partial in PRE1982.MDB. Pre-1982 records are one per aircraft (fatalities are those aboard) and have no coordinates, so they appear in the chart only.",
    }
    with open(os.path.join(OUT, "index.json"), "w") as fh:
        json.dump(index, fh, separators=(",", ":"))
    with open(ntsb_mdb.PHASES_FILE, "w") as fh:
        json.dump(ph, fh, indent=0, sort_keys=True)
    print(json.dumps({"stats": stats, "years": len(years), "files": len(files),
                      "mapped": sum(c["mapped"] for c in counts.values())}, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:4])
