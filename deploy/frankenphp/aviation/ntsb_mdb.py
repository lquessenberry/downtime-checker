#!/usr/bin/env python3
"""NTSB aviation accident database (public domain) -> compact Global Status records.

Shared by the one-time history bake (scripts/aviation/build_ntsb_history.py) and the
daily server-side refresh (ntsb_recent.py, run by the FrankenPHP poller). Reads an
NTSB eADMSPUB .mdb with mdb-export (mdbtools) and emits one row per event:

  [ntsb_no, ev_id, mmdd, lat, lon, sev, type, make, model, operator, phase, fatal, serious, minor, aircraft, far_part]

sev    F fatal, S serious, M minor, N none, I incident only, U not recorded
type   A accident, I incident (NTSB ev_type ACC / INC)
phase  text from the NTSB code tables (Occurrences.Phase_of_Flight for the legacy
       records, the defining Events_Sequence phase for 2008 on)
Only fields that exist in the NTSB tables are used. Events with no coordinates are
counted but not mapped. Operator is shown only for commercial / public operating rules (see COMMERCIAL);
oper_individual_name is never read.
"""
import csv, io, json, os, re, subprocess, sys

csv.field_size_limit(1 << 30)
HERE = os.path.dirname(os.path.abspath(__file__))
PHASES_FILE = os.path.join(HERE, "phases.json")
# 14 CFR operating rules whose operator names are businesses or agencies.
COMMERCIAL = {"121", "125", "129", "133", "135", "137", "PUBU", "ARMF", "NUSC"}
SEV = {"FATL": "F", "SERS": "S", "MINR": "M", "NONE": "N"}


def table(mdb, name):
    try:
        out = subprocess.run(["mdb-export", mdb, name], check=True, capture_output=True, timeout=600).stdout
    except subprocess.CalledProcessError:
        return []
    return list(csv.DictReader(io.StringIO(out.decode("utf-8", "replace"))))


def tables(mdb):
    out = subprocess.run(["mdb-tables", "-1", mdb], check=True, capture_output=True, timeout=60).stdout.decode()
    return set(out.split())


def clean(v, n=40):
    v = re.sub(r"\s+", " ", str(v or "")).strip()
    if v.lower() in ("", "unk", "unknown", "on file", "none", "n/a", "na"):
        return ""
    return v[:n]


def num(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return 0


def coord(dec, dms, neg):
    """Decimal degrees: dec_latitude/dec_longitude, else the DDDMMSS[NSEW] text."""
    try:
        x = float(dec)
        if x == x and x != 0:
            return x
    except (TypeError, ValueError):
        pass
    m = re.match(r"^(\d{2,3})(\d{2})(\d{2})([NSEW])$", (dms or "").strip())
    if not m:
        return None
    if int(m.group(2)) >= 60 or int(m.group(3)) >= 60:
        return None  # malformed text coordinate: leave the event unmapped
    x = int(m.group(1)) + int(m.group(2)) / 60 + int(m.group(3)) / 3600
    return -x if m.group(4) in neg else x


def date_parts(ev_date, ev_year, ev_month):
    # mdb-export writes MM/DD/YY HH:MM:SS
    m = re.match(r"^(\d{2})/(\d{2})/(\d{2})", ev_date or "")
    y = num(ev_year)
    if m:
        mo, d, yy = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if not y:
            y = 1900 + yy if yy > 40 else 2000 + yy
        return y, mo * 100 + d
    return y, num(ev_month) * 100


def load_phases():
    try:
        with open(PHASES_FILE) as fh:
            return json.load(fh)
    except OSError:
        return {"legacy": {}, "seq": {}}


def phase_tables(mdb, have):
    """Phase labels: legacy codes from the data dictionary, 2008+ codes by the common
    prefix of every Events_Sequence description that shares the code."""
    ph = load_phases()
    if "eADMSPUB_DataDictionary" in have:
        for r in table(mdb, "eADMSPUB_DataDictionary"):
            if r.get("Column", "").lower() == "phase_of_flight" and r.get("code_iaids", "").strip():
                ph["legacy"][r["code_iaids"].strip()] = r["meaning"].strip()
    return ph


def convert(mdb, phases=None):
    have = tables(mdb)
    ph = phases or phase_tables(mdb, have)
    ev = table(mdb, "events")
    ac = {}
    nac = {}
    for r in table(mdb, "aircraft"):
        nac[r["ev_id"]] = nac.get(r["ev_id"], 0) + 1
        k = num(r.get("Aircraft_Key"))
        if r["ev_id"] not in ac or k < ac[r["ev_id"]][0]:
            ac[r["ev_id"]] = (k, r)
    phase = {}
    if "Events_Sequence" in have:
        seqdesc = {}
        best = {}
        for r in table(mdb, "Events_Sequence"):
            code = r.get("phase_no", "").strip()
            if code:
                seqdesc.setdefault(code, []).append(r.get("Occurrence_Description", ""))
            rank = (0 if r.get("Defining_ev") == "1" else 1, num(r.get("Aircraft_Key")), num(r.get("Occurrence_No")))
            if code and (r["ev_id"] not in best or rank < best[r["ev_id"]][0]):
                best[r["ev_id"]] = (rank, code)
        for code, descs in seqdesc.items():
            words = [d.split() for d in descs]
            pre = []
            for toks in zip(*words):
                if len(set(toks)) != 1:
                    break
                pre.append(toks[0])
            if pre and code not in ph["seq"]:
                ph["seq"][code] = " ".join(pre)
        for eid, (_, code) in best.items():
            phase[eid] = ph["seq"].get(code, "")
    if "Occurrences" in have:
        first = {}
        for r in table(mdb, "Occurrences"):
            rank = (num(r.get("Aircraft_Key")), num(r.get("Occurrence_No")))
            code = str(r.get("Phase_of_Flight", "")).strip()
            if code and (r["ev_id"] not in first or rank < first[r["ev_id"]][0]):
                first[r["ev_id"]] = (rank, code)
        for eid, (_, code) in first.items():
            phase.setdefault(eid, ph["legacy"].get(code, ""))
    rows = []
    unmapped = 0
    for e in ev:
        y, mmdd = date_parts(e.get("ev_date"), e.get("ev_year"), e.get("ev_month"))
        lat = coord(e.get("dec_latitude"), e.get("latitude"), "S")
        lon = coord(e.get("dec_longitude"), e.get("longitude"), "W")
        ok = lat is not None and lon is not None and -90 <= lat <= 90 and -180 <= lon <= 180
        sev = SEV.get(e.get("ev_highest_injury", "").strip(), "U")
        typ = "I" if e.get("ev_type", "").strip() == "INC" else "A"
        if typ == "I" and sev in ("N", "U"):
            sev = "I"
        a = ac.get(e["ev_id"], (0, {}))[1]
        part = clean(a.get("far_part"), 4).upper().lstrip("0")
        # Operator organisations only: commercial / public operating rules show the
        # operator name; private (Part 91 and similar) flights show only the rule, so
        # a private pilot's name is never put on the map.
        oper = (clean(a.get("oper_name")) or clean(a.get("oper_dba"))) if part in COMMERCIAL else ""
        row = {
            "y": y, "ok": ok,
            "r": [clean(e.get("ntsb_no"), 12), e["ev_id"], mmdd,
                  round(lat, 3) if ok else None, round(lon, 3) if ok else None,
                  sev, typ, clean(a.get("acft_make"), 30).upper(), clean(a.get("acft_model"), 24).upper(),
                  oper, phase.get(e["ev_id"], ""),
                  num(e.get("inj_tot_f")), num(e.get("inj_tot_s")), num(e.get("inj_tot_m")),
                  nac.get(e["ev_id"], 1), part],
            "country": clean(e.get("ev_country"), 4),
        }
        if not ok:
            unmapped += 1
        rows.append(row)
    return rows, ph, unmapped


if __name__ == "__main__":
    rows, ph, un = convert(sys.argv[1])
    print(json.dumps({"events": len(rows), "unmapped": un, "sample": rows[:2]}, indent=1))
