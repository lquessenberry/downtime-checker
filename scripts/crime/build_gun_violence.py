#!/usr/bin/env python3
"""Build the Gun Violence data files for the CRIME category.

Inputs
  scripts/crime/fbi_active_shooter_source.json   590 FBI active shooter incidents, 2000-2025, taken from the
        FBI's public-domain active shooter reports (fbi.gov/file-repository). The reports give each incident as text
        (name, city, state, date, summary) and no coordinates, so each incident sits at its city (or county) center.
  data.cdc.gov Socrata dataset fpsi-y8tj  CDC "Mapping Injury, Overdose, and Violence - State" (public domain), live fetch
  data.cdc.gov Socrata dataset t6u2-f84c  same, national
  --rockefeller-csv  datawrapper chart 03Fc4 dataset.csv behind the Rockefeller Institute of Government
        Global Mass Shooting Factsheet (https://www.rockinst.org/gun-violence/global-mass-shooting-factsheet/)
Outputs (globalstatus/layers-data/crime/)
  active-shooter.json, mass-shootings.json, firearm-deaths.json
"""
import argparse, csv, json, re, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "globalstatus" / "layers-data" / "crime"
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) globalstatus-build"}
YEAR = "2024"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return json.load(r)


def fix_title(t):
    t = re.sub(r"\s+", " ", t).strip().strip("*").strip()
    t = re.sub(r"(\d)(St|Nd|Rd|Th)\b", lambda m: m.group(1) + m.group(2).lower(), t)
    t = t.replace("’S", "’s")
    return t


def active_shooter():
    src = json.loads((Path(__file__).parent / "fbi_active_shooter_source.json").read_text())
    items = []
    for r in sorted(src, key=lambda x: x["date"]):
        items.append([round(r["lat"], 4), round(r["lon"], 4), r["date"], fix_title(r["title"]), r["city"], r["st"], r["cat"], r["text"]])
    return {"asOf": "FBI reports through the 2025 report", "years": "2000-2025", "count": len(items), "items": items}


def mass_shootings(path):
    rows = list(csv.DictReader(open(path, encoding="utf-8"), delimiter="\t"))
    items = []
    for r in rows:
        m, d, y = r["Date"].split("/")
        weapons = [n for n in ("Handgun", "Shotgun", "Rifle") if r.get(n, "0").strip() == "1"]
        items.append([float(r["lat"]), float(r["long"]), f"{y}-{int(m):02d}-{int(d):02d}", r["Country"].replace("UK - ", ""), r["City/Town"], r["location_name"],
                      r["location_category"], int(r["killed"]), int(r["wounded"]), weapons])
    items.sort(key=lambda x: x[2])
    return {"count": len(items), "years": "2000-2025", "items": items}


def firearm_deaths():
    us = json.loads((ROOT / "globalstatus" / "layers-data" / "crime" / "us-crime.json").read_text())
    names = {v["name"]: k for k, v in us["states"].items()}
    base = "https://data.cdc.gov/resource/fpsi-y8tj.json"
    q = "?$where=period='%s' AND intent in('FA_Deaths','FA_Homicide','FA_Suicide')&$limit=500" % YEAR
    rows = get(base + urllib.request.quote(q, safe="?$=&',()"))
    states = {}
    for r in rows:
        code = names.get(r["name"])
        if not code:
            continue
        s = states.setdefault(code, {"name": r["name"]})
        key = {"FA_Deaths": "all", "FA_Homicide": "homicide", "FA_Suicide": "suicide"}[r["intent"]]
        s[key] = {"count": int(r["count_sup"]) if r.get("count_sup") else None, "rate": round(float(r["rate"]), 1) if r.get("rate") else None}
    nat = {}
    nq = "?$where=period='%s-01-01T00:00:00.000' AND type='year' AND intent in('FA_Deaths','FA_Homicide','FA_Suicide')" % YEAR
    for r in get("https://data.cdc.gov/resource/t6u2-f84c.json" + urllib.request.quote(nq, safe="?$=&',()-:.")):
        key = {"FA_Deaths": "all", "FA_Homicide": "homicide", "FA_Suicide": "suicide"}[r["intent"]]
        nat[key] = {"count": int(r["count"]), "rate": round(float(r["rate"]), 1)}
    return {"year": YEAR, "national": nat, "states": states}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--rockefeller-csv", required=True)
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in (("active-shooter.json", active_shooter()), ("mass-shootings.json", mass_shootings(a.rockefeller_csv)), ("firearm-deaths.json", firearm_deaths())):
        (OUT / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(name, len(json.dumps(data)))
