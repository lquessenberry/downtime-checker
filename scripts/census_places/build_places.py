#!/usr/bin/env python3
"""Build the Census places layer data for Global Status (static, baked once).

Sources (all US federal public domain, bulk downloads, no API key):
  * Census TIGER/Line 2026 Places (tl_2026_<ss>_place.zip): boundaries, CLASSFP/LSAD, ALAND, GEOID
  * Census TIGER/Line 2026 Counties (tl_2026_us_county.zip): county of each place's internal point
  * 2020 Census PL 94-171 Redistricting Data (<st>2020.pl.zip), summary level 160: P1 total (POP100) + 2020 land area
  * ACS 2020-2024 5-year, table B01003 (table-based summary file): estimate + margin of error
  * USGS GNIS Domestic Names, feature class "Populated Place": named communities that lie outside every Census place

Output (globalstatus/layers-data/places/):
  index.json     every place as a point (sorted by 2020 population, biggest first), state list, totals, vintages
  p<ss>.json     one state's places: attributes + simplified polygons (delta-coded integer rings)
  g<ss>.json     one state's GNIS communities with no Census place (points)

Usage: build_places.py RAW_DIR OUT_DIR       (RAW_DIR layout: see fetch_inputs() in README below)
  RAW_DIR/tiger2026/tl_2026_<ss>_place.zip   RAW_DIR/county/tl_2026_us_county.shp
  RAW_DIR/pl2020/<st>2020.pl.zip             RAW_DIR/acs/acsdt5y2024-b01003.dat
  RAW_DIR/gnis/Text/DomesticNames_National.txt
"""
import csv
import io
import json
import math
import os
import sys
import zipfile

import shapefile  # pyshp
from shapely import STRtree
from shapely.geometry import Point, shape

Q = 10000  # coordinate unit: 1e-4 degree (about 11 m)
SQM_PER_SQMI = 2589988.110336

# FIPS -> (USPS, name). 50 states, DC and Puerto Rico. The island areas are not in PL 94-171 places.
STATES = {
    "01": ("AL", "Alabama"), "02": ("AK", "Alaska"), "04": ("AZ", "Arizona"), "05": ("AR", "Arkansas"),
    "06": ("CA", "California"), "08": ("CO", "Colorado"), "09": ("CT", "Connecticut"), "10": ("DE", "Delaware"),
    "11": ("DC", "District of Columbia"), "12": ("FL", "Florida"), "13": ("GA", "Georgia"), "15": ("HI", "Hawaii"),
    "16": ("ID", "Idaho"), "17": ("IL", "Illinois"), "18": ("IN", "Indiana"), "19": ("IA", "Iowa"),
    "20": ("KS", "Kansas"), "21": ("KY", "Kentucky"), "22": ("LA", "Louisiana"), "23": ("ME", "Maine"),
    "24": ("MD", "Maryland"), "25": ("MA", "Massachusetts"), "26": ("MI", "Michigan"), "27": ("MN", "Minnesota"),
    "28": ("MS", "Mississippi"), "29": ("MO", "Missouri"), "30": ("MT", "Montana"), "31": ("NE", "Nebraska"),
    "32": ("NV", "Nevada"), "33": ("NH", "New Hampshire"), "34": ("NJ", "New Jersey"), "35": ("NM", "New Mexico"),
    "36": ("NY", "New York"), "37": ("NC", "North Carolina"), "38": ("ND", "North Dakota"), "39": ("OH", "Ohio"),
    "40": ("OK", "Oklahoma"), "41": ("OR", "Oregon"), "42": ("PA", "Pennsylvania"), "44": ("RI", "Rhode Island"),
    "45": ("SC", "South Carolina"), "46": ("SD", "South Dakota"), "47": ("TN", "Tennessee"), "48": ("TX", "Texas"),
    "49": ("UT", "Utah"), "50": ("VT", "Vermont"), "51": ("VA", "Virginia"), "53": ("WA", "Washington"),
    "54": ("WV", "West Virginia"), "55": ("WI", "Wisconsin"), "56": ("WY", "Wyoming"), "72": ("PR", "Puerto Rico"),
}

# Jonesboro, AR: places near Lee's home get finer geometry.
JONESBORO = (35.8423, -90.7043)
FINE_RADIUS_DEG = 0.75


def kind_of(classfp):
    """0 incorporated place, 1 census designated place (CDP, unincorporated), 2 other."""
    if classfp.startswith("U"):
        return 1
    if classfp.startswith("C") or classfp.startswith("M"):
        return 0
    return 2


def read_pl(raw):
    """GEOCODE (state+place FIPS) -> (pop100, land_m2, name) for summary level 160 (places)."""
    out = {}
    for fips, (ab, _) in STATES.items():
        zp = os.path.join(raw, "pl2020", ab.lower() + "2020.pl.zip")
        with zipfile.ZipFile(zp) as z:
            geo = ab.lower() + "geo2020.pl"
            f1 = ab.lower() + "000012020.pl"
            p1 = {}
            with z.open(f1) as fh:
                for line in io.TextIOWrapper(fh, encoding="latin-1"):
                    c = line.split("|")
                    p1[c[4]] = int(c[5])  # LOGRECNO -> P0010001
            with z.open(geo) as fh:
                for line in io.TextIOWrapper(fh, encoding="latin-1"):
                    c = line.rstrip("\r\n").split("|")
                    if c[2] != "160" or c[4] != "00":
                        continue
                    pop = int(c[-7])
                    if p1.get(c[7]) != pop:  # file 1 P1_001N must equal the header POP100
                        raise SystemExit("P1 mismatch " + c[9] + " " + str(pop) + " " + str(p1.get(c[7])))
                    out[c[9]] = (pop, int(c[-13]), c[-10])
    return out


def read_acs(raw):
    out = {}
    with open(os.path.join(raw, "acs", "acsdt5y2024-b01003.dat"), encoding="utf-8") as fh:
        next(fh)
        for line in fh:
            g, e, m = line.rstrip("\n").split("|")
            if g.startswith("1600000US"):
                est = int(e) if e not in ("", "null") and int(e) >= 0 else None
                moe = int(m) if m not in ("", "null") and int(m) >= 0 else None
                out[g[9:]] = (est, moe)
    return out


def tolerance(area_deg2, lat, lon, kind):
    base = 0.010 * math.sqrt(max(area_deg2, 1e-10))
    tol = min(max(base, 2.0e-4), 2.0e-3)
    if abs(lat - JONESBORO[0]) < FINE_RADIUS_DEG and abs(lon - JONESBORO[1]) < FINE_RADIUS_DEG * 1.2:
        tol = min(tol, 1.0e-4)
    return tol


def ring_codes(coords):
    """Closed ring -> flat delta-coded int list (closing point dropped)."""
    pts = [(round(x * Q), round(y * Q)) for x, y in coords[:-1]]
    dedup = [pts[0]]
    for p in pts[1:]:
        if p != dedup[-1]:
            dedup.append(p)
    if len(dedup) > 1 and dedup[0] == dedup[-1]:
        dedup.pop()
    if len(dedup) < 3:
        return None
    flat = [dedup[0][0], dedup[0][1]]
    px, py = dedup[0]
    for x, y in dedup[1:]:
        flat.append(x - px)
        flat.append(y - py)
        px, py = x, y
    return flat


def encode_geom(geom, tol):
    simp = geom.simplify(tol, preserve_topology=True)
    if simp.is_empty:
        simp = geom
    polys = list(simp.geoms) if simp.geom_type == "MultiPolygon" else [simp]
    out = []
    for poly in polys:
        if poly.is_empty or poly.geom_type != "Polygon":
            continue
        ext = ring_codes(list(poly.exterior.coords))
        if not ext:
            continue
        rings = [ext]
        for hole in poly.interiors:
            h = ring_codes(list(hole.coords))
            if h and abs(shape({"type": "Polygon", "coordinates": [list(hole.coords)]}).area) > tol * tol * 6:
                rings.append(h)
        out.append(rings)
    return out


def main(raw, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    pl = read_pl(raw)
    acs = read_acs(raw)
    print("PL160 rows", len(pl), "ACS place rows", len(acs))

    cr = shapefile.Reader(os.path.join(raw, "county", "tl_2026_us_county"))
    cgeo, cmeta = [], []
    for sr in cr.iterShapeRecords():
        d = sr.record.as_dict()
        cgeo.append(shape(sr.shape.__geo_interface__))
        cmeta.append((d["STATEFP"], d["NAMELSAD"]))
    ctree = STRtree(cgeo)

    all_geoms, all_rows = [], []  # for GNIS exclusion and the index
    index_places = []
    states_meta = []
    totals = {"places": 0, "incorporated": 0, "cdp": 0, "other": 0, "with_2020": 0, "with_acs": 0,
              "gnis": 0, "polygon_bytes": 0, "gnis_bytes": 0}
    unmatched_pl = []
    pl_seen = set()

    def county_of(st, lat, lon):
        pt = Point(lon, lat)
        hits = [i for i in ctree.query(pt, predicate="within") if cmeta[i][0] == st]
        if not hits:
            near = ctree.nearest(pt)
            return cmeta[int(near)][1] if cmeta[int(near)][0] == st else ""
        return cmeta[int(hits[0])][1]

    for st, (ab, sname) in STATES.items():
        zp = os.path.join(raw, "tiger2026", "tl_2026_%s_place.zip" % st)
        with zipfile.ZipFile(zp) as z:
            base = "tl_2026_%s_place" % st
            rd = shapefile.Reader(shp=io.BytesIO(z.read(base + ".shp")), shx=io.BytesIO(z.read(base + ".shx")),
                                  dbf=io.BytesIO(z.read(base + ".dbf")))
        counties = []
        rows = []
        minx = miny = 1e9
        maxx = maxy = -1e9
        for sr in rd.iterShapeRecords():
            d = sr.record.as_dict()
            if d["FUNCSTAT"] == "F":  # fictitious
                continue
            geom = shape(sr.shape.__geo_interface__)
            if geom.is_empty:
                continue
            if not geom.is_valid:
                geom = geom.buffer(0)
            geoid = d["GEOID"]
            lat, lon = float(d["INTPTLAT"]), float(d["INTPTLON"])
            kind = kind_of(d["CLASSFP"])
            tol = tolerance(geom.area, lat, lon, kind)
            polys = encode_geom(geom, tol)
            if not polys:
                continue
            cname = county_of(st, lat, lon)
            if cname not in counties:
                counties.append(cname)
            rec = pl.get(geoid)
            if rec:
                pl_seen.add(geoid)
            pop = rec[0] if rec else None
            land20 = rec[1] if rec else None
            a = acs.get(geoid)
            land_sqmi = round(d["ALAND"] / SQM_PER_SQMI, 2)
            dens = None
            if pop is not None and land20:
                dens = round(pop / (land20 / SQM_PER_SQMI), 1)
            row = [d["PLACEFP"], d["NAMELSAD"], kind, d["CLASSFP"], pop, a[0] if a else None, a[1] if a else None,
                   land_sqmi, dens, counties.index(cname), round(lon * Q), round(lat * Q), polys]
            rows.append(row)
            all_geoms.append(geom)
            b = geom.bounds
            minx, miny, maxx, maxy = min(minx, b[0]), min(miny, b[1]), max(maxx, b[2]), max(maxy, b[3])
            totals["places"] += 1
            totals[("incorporated", "cdp", "other")[kind]] += 1
            if pop is not None:
                totals["with_2020"] += 1
            if a and a[0] is not None:
                totals["with_acs"] += 1
            index_places.append([len(states_meta), d["PLACEFP"], d["NAME"], kind, pop, round(lon * Q), round(lat * Q)])
        for k in pl:
            if k.startswith(st) and k not in pl_seen:
                unmatched_pl.append(k)
        pl_seen_st = None
        rows.sort(key=lambda r: -(r[4] or 0))
        body = {"v": 1, "st": st, "ab": ab, "name": sname, "q": Q, "counties": counties, "places": rows}
        txt = json.dumps(body, separators=(",", ":"), ensure_ascii=False)
        with open(os.path.join(out_dir, "p%s.json" % st), "w", encoding="utf-8") as fh:
            fh.write(txt)
        totals["polygon_bytes"] += len(txt.encode("utf-8"))
        states_meta.append({"st": st, "ab": ab, "name": sname, "n": len(rows),
                            "bbox": [round(minx, 3), round(miny, 3), round(maxx, 3), round(maxy, 3)]})
        print(st, ab, len(rows), "places", len(txt) // 1024, "KB")

    # GNIS: populated places that lie outside every Census place (incorporated or CDP).
    tree = STRtree(all_geoms)
    by_state = {}
    seen_gnis = 0
    with open(os.path.join(raw, "gnis", "Text", "DomesticNames_National.txt"), encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh, delimiter="|"):
            if r["feature_class"] != "Populated Place" or r["state_numeric"] not in STATES:
                continue
            seen_gnis += 1
            try:
                lat, lon = float(r["prim_lat_dec"]), float(r["prim_long_dec"])
            except ValueError:
                continue
            pt = Point(lon, lat)
            if len(tree.query(pt, predicate="intersects")):
                continue
            by_state.setdefault(r["state_numeric"], []).append(
                (int(r["feature_id"]), r["feature_name"], round(lon * Q), round(lat * Q), r["county_name"]))
    for st, items in sorted(by_state.items()):
        counties = []
        rows = []
        for fid, name, x, y, cn in sorted(items, key=lambda t: (t[4], t[1])):
            if cn not in counties:
                counties.append(cn)
            rows.append([fid, name, x, y, counties.index(cn)])
        txt = json.dumps({"v": 1, "st": st, "q": Q, "counties": counties, "p": rows}, separators=(",", ":"), ensure_ascii=False)
        with open(os.path.join(out_dir, "g%s.json" % st), "w", encoding="utf-8") as fh:
            fh.write(txt)
        totals["gnis"] += len(rows)
        totals["gnis_bytes"] += len(txt.encode("utf-8"))
        for s in states_meta:
            if s["st"] == st:
                s["g"] = len(rows)
    totals["gnis_populated_place_records_in_scope"] = seen_gnis

    index_places.sort(key=lambda r: -(r[4] if r[4] is not None else -1))
    idx = {
        "v": 1,
        "vintages": {"tiger": "TIGER/Line 2026 (boundaries as of January 1, 2026)", "census": "2020 Census, P1 total population (PL 94-171 Redistricting Data)",
                     "acs": "ACS 2020-2024 5-year estimates, table B01003", "gnis": "USGS GNIS Domestic Names, November 2026 (populated places)"},
        "totals": totals, "unmatched_2020_records": sorted(unmatched_pl),
        "states": states_meta,
        "places": index_places,
    }
    txt = json.dumps(idx, separators=(",", ":"), ensure_ascii=False)
    with open(os.path.join(out_dir, "index.json"), "w", encoding="utf-8") as fh:
        fh.write(txt)
    print(json.dumps(totals, indent=1))
    print("index KB", len(txt) // 1024, "2020 records without a 2026 place:", len(unmatched_pl))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
