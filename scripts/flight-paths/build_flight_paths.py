#!/usr/bin/env python3
"""Build the static GLOBAL AIRLINE ROUTES pack.

Reads WhatFliesWhere routes.csv and airports.csv (CC BY 4.0). Optionally
joins OpenFlights airline names (ODbL, routes frozen in 2014) by undirected
IATA pair. Writes:

  globalstatus/layers-data/flight-paths/routes.bin.gz
  globalstatus/layers-data/flight-paths/meta.json
  globalstatus/layers-data/flight-paths/NOTICE.txt

Raw downloads stay in the source folder. Do not commit them, and do not
commit anything under globalstatus/data/.

PolylineCollection cannot draw arcType GEODESIC, so each route is sampled
along the great circle here (about one point per 160 km, coordinates rounded
to 3 decimals). Segments split at the antimeridian so a flat disc and a 2D
map do not draw the long way across the world.

Stdlib only. No API key.
"""

from __future__ import annotations

import argparse
import csv
import gzip
import json
import math
import struct
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SRC = ROOT / "source-data"
DEFAULT_OUT = ROOT / "globalstatus" / "layers-data" / "flight-paths"

KAGGLE_ZIP = (
    "https://www.kaggle.com/api/v1/datasets/download/"
    "whatflieswhere/flight-routes-airport-pairs-with-coordinates"
)
OF_BASE = "https://raw.githubusercontent.com/jpatokal/openflights/master/data/"
STEP_KM = 160.0
SHORT_KM = 200.0
EARTH_KM = 6371.0088
AIRLINE_CAP = 8
TOPS = (50, 100, 200, 500)  # tier 1..4; everything else is tier 5

CARD_CREDIT = (
    "Scheduled nonstop routes as of Nov 27, 2026. WhatFliesWhere, CC BY 4.0. "
    "Airlines (OpenFlights, 2014), Open Database License (ODbL)."
)
REGISTRY_CREDIT = (
    "Scheduled routes: WhatFliesWhere, CC BY 4.0, as of Nov 27, 2026. "
    "Contains information from OpenFlights, ODbL 1.0. "
    "A saved copy; the browser never calls other sites."
)
CC_BY_NOTICE = (
    "Credit: WhatFliesWhere. Licensed under Creative Commons Attribution 4.0 "
    "International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/ . "
    "Dataset: flight-routes-airport-pairs-with-coordinates, version 2026.11, "
    "as of 2026-11-27, DOI 10.5281/zenodo.24612968. "
    "Dataset page: https://www.kaggle.com/datasets/whatflieswhere/"
    "flight-routes-airport-pairs-with-coordinates . "
    "WhatFliesWhere asks for a credit and a link to "
    "https://whatflieswhere.com/data/routes . "
    "This file merges both directions of an airport pair into one line, "
    "ranks airports by weekly departures, and stores great-circle samples."
)
ODBL_NOTICE = (
    "Contains information from OpenFlights, which is made available here "
    "under the Open Database License (ODbL): "
    "https://github.com/jpatokal/openflights — license "
    "https://opendatacommons.org/licenses/odbl/1-0/ . "
    "OpenFlights also places the database contents under the Database "
    "Contents License, https://opendatacommons.org/licenses/dbcl/1.0/ . "
    "Airline names are from the OpenFlights routes freeze (June 2014) and "
    "are labelled Airlines (OpenFlights, 2014). "
    "Because those names are included, this derived database is offered "
    "under the ODbL."
)

# UN geoscheme, plus territories that appear in airports.csv.
# Turkey and Cyprus are Asia; Russia is Europe. A route shows in a region
# when either end is in that region.
_CONTINENTS = {
    "AF": (
        "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW "
        "KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO "
        "SS ST SZ TD TG TN TZ UG YT ZA ZM ZW"
    ),
    "AS": (
        "AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KR KW "
        "KZ LA LB LK MM MN MO MV MY NP OM PH PK QA SA SG SY TH TJ TL TM TR TW "
        "UZ VN"
    ),
    "EU": (
        "AL AT BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM "
        "IS IT JE LT LU LV MD ME MK MT NL NO PL PT RO RS RU SE SI SK UA XK"
    ),
    "NA": (
        "AG AI AW BB BL BM BQ BS BZ CA CR CU CW DM DO GD GL GP GT HN HT JM KN "
        "KY LC MF MQ MX NI PA PM PR SV SX TC TT US VC VG VI"
    ),
    "SA": "AR BO BR CL CO EC FK GF GY PE PY SR UY VE",
    "OC": (
        "AS AU CC CK CX FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TO TV VU "
        "WF WS"
    ),
    "AN": "AQ BV GS HM TF",
}


def continent_map():
    out = {}
    for cont, text in _CONTINENTS.items():
        for code in text.split():
            if code in out:
                raise RuntimeError("country %s is in two continents" % code)
            out[code] = cont
    return out


CONTINENT = continent_map()

FLAG_ONEWAY = 1
FLAG_HUB = 2
# bit 2: the "to" end (ib) is the busier airport by weekly departures.
# Used by the layer to colour a route by its busier end's region.
FLAG_IB_BUSIER = 4


def haversine_km(lat1, lon1, lat2, lon2):
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    a = min(1.0, max(0.0, a))
    return 2 * EARTH_KM * math.asin(math.sqrt(a))


def _unit(lat, lon):
    phi = math.radians(lat)
    lam = math.radians(lon)
    c = math.cos(phi)
    return (c * math.cos(lam), c * math.sin(lam), math.sin(phi))


def _slerp(a, b, f):
    dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    dot = max(-1.0, min(1.0, dot))
    omega = math.acos(dot)
    if omega < 1e-8:
        return a
    so = math.sin(omega)
    if so < 1e-8:
        # Antipodal ends have no unique great circle. Use one stable plane.
        px, py, pz = (-a[1], a[0], 0.0)
        pn = math.sqrt(px * px + py * py + pz * pz)
        if pn < 1e-8:
            px, py, pz = (0.0, -a[2], a[1])
            pn = math.sqrt(px * px + py * py + pz * pz) or 1.0
        px, py, pz = px / pn, py / pn, pz / pn
        ang = math.pi * f
        c, s = math.cos(ang), math.sin(ang)
        x = c * a[0] + s * px
        y = c * a[1] + s * py
        z = c * a[2] + s * pz
    else:
        s1 = math.sin((1.0 - f) * omega) / so
        s2 = math.sin(f * omega) / so
        x = s1 * a[0] + s2 * b[0]
        y = s1 * a[1] + s2 * b[1]
        z = s1 * a[2] + s2 * b[2]
    n = math.sqrt(x * x + y * y + z * z) or 1.0
    return (x / n, y / n, z / n)


def _to_ll(v):
    lat = math.degrees(math.asin(max(-1.0, min(1.0, v[2]))))
    lon = math.degrees(math.atan2(v[1], v[0]))
    return lon, lat


def great_circle_points(lat1, lon1, lat2, lon2, step_km=STEP_KM):
    """Return (points, distance_km).

    points is a list of (lon, lat) in degrees along the short great circle,
    including both endpoints. Routes of SHORT_KM or less keep the two ends
    only. Longer routes use about one vertex per step_km (100–200 km).
    """
    dist = haversine_km(lat1, lon1, lat2, lon2)
    if dist <= SHORT_KM:
        nseg = 1
    else:
        nseg = max(2, int(round(dist / step_km)))
    a = _unit(lat1, lon1)
    b = _unit(lat2, lon2)
    pts = []
    for i in range(nseg + 1):
        lon, lat = _to_ll(_slerp(a, b, i / nseg))
        pts.append((lon, lat))
    pts[0] = (lon1, lat1)
    pts[-1] = (lon2, lat2)
    return pts, dist


def split_antimeridian(points):
    """Split a great-circle sample where wrapped longitude jumps by more than 180.

    A jump that large, on samples of the short arc, is the antimeridian.
    A path over the pole changes longitude by about 180, not more, so it
    stays one segment. Each piece ends on ±180 and the next piece starts
    on the other side of the same meridian.
    """
    if len(points) < 2:
        return [list(points)]
    segs = [[points[0]]]
    for lon1, lat1 in points[1:]:
        lon0, lat0 = segs[-1][-1]
        delta = lon1 - lon0
        if delta > 180.0:
            unwrapped = lon1 - 360.0
            span = unwrapped - lon0
            t = 0.0 if span == 0 else ((-180.0) - lon0) / span
            t = min(1.0, max(0.0, t))
            latc = lat0 + t * (lat1 - lat0)
            segs[-1].append((-180.0, latc))
            segs.append([(180.0, latc), (lon1, lat1)])
        elif delta < -180.0:
            unwrapped = lon1 + 360.0
            span = unwrapped - lon0
            t = 0.0 if span == 0 else (180.0 - lon0) / span
            t = min(1.0, max(0.0, t))
            latc = lat0 + t * (lat1 - lat0)
            segs[-1].append((180.0, latc))
            segs.append([(-180.0, latc), (lon1, lat1)])
        else:
            segs[-1].append((lon1, lat1))
    return [s for s in segs if len(s) >= 2]


def mdeg(deg, limit):
    v = int(round(deg * 1000.0))
    if v > limit:
        return limit
    if v < -limit:
        return -limit
    return v


def encode_segments(segments):
    """Round to 3 decimal degrees and drop doubled vertices."""
    out = []
    for seg in segments:
        flat = []
        prev = None
        for lon, lat in seg:
            if abs(lon) >= 179.9995 and abs(abs(lon) - 180.0) < 0.01:
                pair = (180000 if lon > 0 else -180000, mdeg(lat, 90000))
            else:
                pair = (mdeg(lon, 180000), mdeg(lat, 90000))
            if pair == prev:
                continue
            flat.extend(pair)
            prev = pair
        if len(flat) >= 4:
            out.append(flat)
    return out


def tier_for(rank_a, rank_b):
    best = rank_a if rank_a < rank_b else rank_b
    if best < TOPS[0]:
        return 1
    if best < TOPS[1]:
        return 2
    if best < TOPS[2]:
        return 3
    if best < TOPS[3]:
        return 4
    return 5


def valid_iata(code):
    if not code or len(code) != 3:
        return False
    for ch in code:
        if not (("A" <= ch <= "Z") or ("0" <= ch <= "9")):
            return False
    return True


def valid_ll(lat, lon):
    return (
        lat is not None
        and lon is not None
        and -90.0 <= lat <= 90.0
        and -180.0 <= lon <= 180.0
    )


def _float(text):
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def _int(text):
    try:
        return int(float(text))
    except (TypeError, ValueError):
        return 0


def _null(text):
    if text is None:
        return ""
    s = str(text).strip()
    if s in ("", "\\N", "N/A", "-"):
        return ""
    return s


def load_airports_csv(path):
    airports = {}
    with open(path, newline="", encoding="utf-8-sig") as fh:
        for row in csv.DictReader(fh):
            iata = _null(row.get("iata")).upper()
            if not valid_iata(iata):
                continue
            lat = _float(row.get("latitude"))
            lon = _float(row.get("longitude"))
            if not valid_ll(lat, lon):
                continue
            cc = _null(row.get("country_code")).upper()
            airports[iata] = {
                "iata": iata,
                "name": _null(row.get("name")) or iata,
                "city": _null(row.get("city")),
                "cc": cc,
                "cont": CONTINENT.get(cc, "??"),
                "lat": lat,
                "lon": lon,
                "weekly": _int(row.get("weekly_departures")),
            }
    return airports


def load_routes_csv(path):
    rows = []
    dropped = {"bad": 0, "same": 0, "rows": 0}
    as_of = ""
    with open(path, newline="", encoding="utf-8-sig") as fh:
        for row in csv.DictReader(fh):
            dropped["rows"] += 1
            a = _null(row.get("from_iata")).upper()
            b = _null(row.get("to_iata")).upper()
            lat1 = _float(row.get("from_latitude"))
            lon1 = _float(row.get("from_longitude"))
            lat2 = _float(row.get("to_latitude"))
            lon2 = _float(row.get("to_longitude"))
            if not (valid_iata(a) and valid_iata(b) and valid_ll(lat1, lon1) and valid_ll(lat2, lon2)):
                dropped["bad"] += 1
                continue
            if a == b:
                dropped["same"] += 1
                continue
            stamp = _null(row.get("as_of"))
            if stamp > as_of:
                as_of = stamp
            rows.append({
                "a": a,
                "b": b,
                "lat1": lat1,
                "lon1": lon1,
                "lat2": lat2,
                "lon2": lon2,
                "km": _int(row.get("distance_km")),
            })
    return rows, dropped, as_of


def merge_routes(rows, airports):
    """Collapse A→B and B→A. Keep a one-direction flag.

    Order is the listed direction when only one way is present, otherwise
    the alphabetical IATA order. Coordinates come from airports.csv when
    that airport is known.
    """
    groups = {}
    for row in rows:
        key = tuple(sorted((row["a"], row["b"])))
        rec = groups.get(key)
        if rec is None:
            rec = {"dirs": set(), "samples": {}}
            groups[key] = rec
        rec["dirs"].add((row["a"], row["b"]))
        rec["samples"][row["a"]] = (row["lat1"], row["lon1"])
        rec["samples"][row["b"]] = (row["lat2"], row["lon2"])

    ranked = []
    for ap in airports.values():
        ranked.append((-ap["weekly"], ap["iata"], ap["iata"]))
    ranked.sort()
    rank_of = {}
    for i, (_w, _name, iata) in enumerate(ranked):
        rank_of[iata] = i

    unknown_cc = set()
    routes = []
    degenerate = 0
    for key, rec in groups.items():
        ends = {}
        for iata in key:
            if iata in airports:
                ends[iata] = airports[iata]
                if airports[iata]["cont"] == "??" and airports[iata]["cc"]:
                    unknown_cc.add(airports[iata]["cc"])
            else:
                lat, lon = rec["samples"][iata]
                ends[iata] = {
                    "iata": iata,
                    "name": iata,
                    "city": "",
                    "cc": "",
                    "cont": "??",
                    "lat": lat,
                    "lon": lon,
                    "weekly": 0,
                }
        one_way = len(rec["dirs"]) == 1
        if one_way:
            origin, dest = next(iter(rec["dirs"]))
        else:
            origin, dest = key
        a = ends[origin]
        b = ends[dest]
        pts, dist = great_circle_points(a["lat"], a["lon"], b["lat"], b["lon"])
        if dist < 1.0:
            degenerate += 1
            continue
        segs = encode_segments(split_antimeridian(pts))
        if not segs:
            degenerate += 1
            continue
        ra = rank_of.get(origin, 10 ** 6)
        rb = rank_of.get(dest, 10 ** 6)
        flags = 0
        if one_way:
            flags |= FLAG_ONEWAY
        if ra < TOPS[0] and rb < TOPS[0]:
            flags |= FLAG_HUB
        wa = ends[origin].get("weekly", 0) or 0
        wb = ends[dest].get("weekly", 0) or 0
        if wb > wa or (wb == wa and dest < origin):
            flags |= FLAG_IB_BUSIER
        routes.append({
            "a": origin,
            "b": dest,
            "km": int(round(dist)),
            "tier": tier_for(ra, rb),
            "flags": flags,
            "rank": ra if ra < rb else rb,
            "segs": segs,
            "airports": ends,
        })
    routes.sort(key=lambda r: (r["tier"], r["rank"], r["a"], r["b"]))
    return routes, sorted(unknown_cc), degenerate


def _of_rows(path):
    with open(path, newline="", encoding="utf-8") as fh:
        for row in csv.reader(fh):
            if row:
                yield row


def load_openflights(routes_path, airlines_path, airports_path):
    """Map an undirected IATA pair to a sorted list of airline names.

    Join key is the IATA pair. If a route row has no IATA, the OpenFlights
    airport id is looked up in airports.dat. Stops other than 0 are skipped.
    """
    iata_by_id = {}
    if airports_path and Path(airports_path).is_file():
        for row in _of_rows(airports_path):
            if len(row) < 5:
                continue
            iata = _null(row[4]).upper()
            if valid_iata(iata):
                iata_by_id[row[0]] = iata

    name_by_id = {}
    name_by_iata = {}
    if airlines_path and Path(airlines_path).is_file():
        for row in _of_rows(airlines_path):
            if len(row) < 2:
                continue
            name = _null(row[1])
            if not name or name in ("Unknown", "Private flight"):
                continue
            name_by_id[row[0]] = name
            if len(row) > 3:
                code = _null(row[3]).upper()
                if valid_iata(code) and code not in name_by_iata:
                    name_by_iata[code] = name

    found = {}
    skipped = 0
    if not routes_path or not Path(routes_path).is_file():
        return found, skipped
    for row in _of_rows(routes_path):
        if len(row) < 8:
            skipped += 1
            continue
        stops = _null(row[7])
        if stops not in ("", "0"):
            continue
        src = _null(row[2]).upper() if len(row) > 2 else ""
        dst = _null(row[4]).upper() if len(row) > 4 else ""
        if not valid_iata(src) and len(row) > 3:
            src = iata_by_id.get(row[3], "")
        if not valid_iata(dst) and len(row) > 5:
            dst = iata_by_id.get(row[5], "")
        if not (valid_iata(src) and valid_iata(dst)) or src == dst:
            skipped += 1
            continue
        name = name_by_id.get(row[1]) if len(row) > 1 else None
        if not name and row:
            name = name_by_iata.get(_null(row[0]).upper())
        if not name:
            skipped += 1
            continue
        key = tuple(sorted((src, dst)))
        found.setdefault(key, set()).add(name)
    capped = {}
    for key, names in found.items():
        ordered = sorted(names)
        capped[key] = (ordered[:AIRLINE_CAP], max(0, len(ordered) - AIRLINE_CAP))
    return capped, skipped


def build_pack(routes, airline_pairs):
    """Airport table plus route tuples.

    airports: [iata, name, city, country, continent, lat_mdeg, lon_mdeg]
    routes: [ia, ib, km, tier, flags, extra_airlines, [airline indexes], [segments]]
    A segment is [lon_mdeg, lat_mdeg, lon_mdeg, lat_mdeg, ...].
    """
    needed = {}
    for route in routes:
        for iata, ap in route["airports"].items():
            needed[iata] = ap
    order = sorted(needed)
    index = {iata: i for i, iata in enumerate(order)}
    airports = []
    for iata in order:
        ap = needed[iata]
        airports.append([
            ap["iata"],
            ap["name"],
            ap["city"],
            ap["cc"],
            ap["cont"],
            mdeg(ap["lat"], 90000),
            mdeg(ap["lon"], 180000),
        ])

    airline_names = []
    airline_index = {}
    built = []
    with_airlines = 0
    for route in routes:
        shown, extra = airline_pairs.get(tuple(sorted((route["a"], route["b"]))), ([], 0))
        idxs = []
        for name in shown:
            if name not in airline_index:
                airline_index[name] = len(airline_names)
                airline_names.append(name)
            idxs.append(airline_index[name])
        if idxs:
            with_airlines += 1
        built.append([
            index[route["a"]],
            index[route["b"]],
            route["km"],
            route["tier"],
            route["flags"],
            extra,
            idxs,
            route["segs"],
        ])
    pack = {
        "v": 1,
        "stepKm": int(STEP_KM),
        "airports": airports,
        "airlines": airline_names,
        "routes": built,
    }
    return pack, with_airlines


def tier_counts(routes):
    counts = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
    hubs = 0
    one_way = 0
    split = 0
    for route in routes:
        counts[route["tier"]] += 1
        if route["flags"] & FLAG_HUB:
            hubs += 1
        if route["flags"] & FLAG_ONEWAY:
            one_way += 1
        if len(route["segs"]) > 1:
            split += 1
    return counts, hubs, one_way, split


def _fits_delta(dx, dy):
    # dlon == -32768 is the extended-delta marker, so a real -32768 uses the long form.
    if dx == -32768:
        return False
    return -32767 <= dx <= 32767 and -32768 <= dy <= 32767


def encode_binary(pack):
    """Little-endian FPR1 blob. Geometry is i16 deltas from the previous point."""
    buf = bytearray()
    buf += b"FPR1"
    airports = pack["airports"]
    airlines = pack["airlines"]
    routes = pack["routes"]
    buf += struct.pack("<BHHHI", 1, int(pack.get("stepKm", STEP_KM)), len(airports), len(airlines), len(routes))
    for iata, name, city, cc, cont, lat, lon in airports:
        nb = name.encode("utf-8")
        cb = city.encode("utf-8")
        if len(iata) != 3 or len(nb) > 65535 or len(cb) > 65535:
            raise RuntimeError("airport field does not fit the pack")
        buf += iata.encode("ascii")
        buf += struct.pack("<H", len(nb)) + nb
        buf += struct.pack("<H", len(cb)) + cb
        buf += (cc or "  ").encode("ascii")[:2].ljust(2)
        buf += (cont or "??").encode("ascii")[:2].ljust(2)
        buf += struct.pack("<ii", int(lat), int(lon))
    for name in airlines:
        nb = name.encode("utf-8")
        buf += struct.pack("<H", len(nb)) + nb
    for ia, ib, km, tier, flags, extra, als, segs in routes:
        if not (0 <= extra <= 255 and len(als) <= 255 and len(segs) <= 255 and km <= 65535):
            raise RuntimeError("route field does not fit the pack")
        buf += struct.pack("<HHHBBBB", ia, ib, km, tier, flags, extra, len(als))
        for ix in als:
            buf += struct.pack("<H", ix)
        buf += struct.pack("<B", len(segs))
        for seg in segs:
            npts = len(seg) // 2
            if npts < 2 or npts > 65535:
                raise RuntimeError("segment length does not fit the pack")
            buf += struct.pack("<Hii", npts, seg[0], seg[1])
            px, py = seg[0], seg[1]
            for i in range(1, npts):
                x, y = seg[2 * i], seg[2 * i + 1]
                dx, dy = x - px, y - py
                px, py = x, y
                if _fits_delta(dx, dy):
                    buf += struct.pack("<hh", dx, dy)
                else:
                    buf += struct.pack("<hhii", -32768, 0, dx, dy)
    return bytes(buf)


def decode_binary(blob):
    """Inverse of encode_binary. Returns the same dict shape build_pack builds."""
    if blob[:4] != b"FPR1":
        raise ValueError("not an FPR1 flight-paths pack")
    off = 4
    version, step, nairports, nairlines, nroutes = struct.unpack_from("<BHHHI", blob, off)
    off += struct.calcsize("<BHHHI")
    if version != 1:
        raise ValueError("unsupported flight-paths pack version")
    airports = []
    for _ in range(nairports):
        iata = blob[off:off + 3].decode("ascii")
        off += 3
        nlen = struct.unpack_from("<H", blob, off)[0]
        off += 2
        name = blob[off:off + nlen].decode("utf-8")
        off += nlen
        clen = struct.unpack_from("<H", blob, off)[0]
        off += 2
        city = blob[off:off + clen].decode("utf-8")
        off += clen
        cc = blob[off:off + 2].decode("ascii").strip()
        cont = blob[off + 2:off + 4].decode("ascii")
        lat, lon = struct.unpack_from("<ii", blob, off + 4)
        off += 12
        airports.append([iata, name, city, cc, cont, lat, lon])
    airlines = []
    for _ in range(nairlines):
        nlen = struct.unpack_from("<H", blob, off)[0]
        off += 2
        airlines.append(blob[off:off + nlen].decode("utf-8"))
        off += nlen
    routes = []
    for _ in range(nroutes):
        ia, ib, km, tier, flags, extra, nair = struct.unpack_from("<HHHBBBB", blob, off)
        off += 10
        als = []
        for _j in range(nair):
            als.append(struct.unpack_from("<H", blob, off)[0])
            off += 2
        nseg = blob[off]
        off += 1
        segs = []
        for _s in range(nseg):
            npts, lon, lat = struct.unpack_from("<Hii", blob, off)
            off += 10
            flat = [lon, lat]
            for _p in range(npts - 1):
                dx, dy = struct.unpack_from("<hh", blob, off)
                off += 4
                if dx == -32768:
                    dx, dy = struct.unpack_from("<ii", blob, off)
                    off += 8
                lon += dx
                lat += dy
                flat.extend((lon, lat))
            segs.append(flat)
        routes.append([ia, ib, km, tier, flags, extra, als, segs])
    if off != len(blob):
        raise ValueError("flight-paths pack has %d trailing bytes" % (len(blob) - off))
    return {"v": version, "stepKm": step, "airports": airports, "airlines": airlines, "routes": routes}


def write_outputs(pack, meta, out_dir):
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    raw = encode_binary(pack)
    gz = gzip.compress(raw, compresslevel=9)
    gz_path = out_dir / "routes.bin.gz"
    gz_path.write_bytes(gz)
    stale = out_dir / "routes.json.gz"
    if stale.is_file():
        stale.unlink()
    meta["bytes"] = {
        "routes_bin": len(raw),
        "routes_bin_gz": len(gz),
        "under_1_5_mb": len(gz) <= int(1.5 * 1024 * 1024),
    }
    (out_dir / "meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    notice = (
        "GLOBAL AIRLINE ROUTES — saved copy for globalstatus.app\n\n"
        + CC_BY_NOTICE
        + "\n\n"
        + ODBL_NOTICE
        + "\n\n"
        "Card text (no links): "
        + CARD_CREDIT
        + "\n"
    )
    (out_dir / "NOTICE.txt").write_text(notice, encoding="utf-8")
    return gz_path, len(raw), len(gz)


def make_meta(as_of, dropped, routes, unknown_cc, degenerate, of_skipped, with_airlines, airports_n):
    counts, hubs, one_way, split = tier_counts(routes)
    touching = {
        "top_50": counts[1],
        "top_100": counts[1] + counts[2],
        "top_200": counts[1] + counts[2] + counts[3],
        "top_500": counts[1] + counts[2] + counts[3] + counts[4],
        "all": sum(counts.values()),
    }
    return {
        "layer": "GLOBAL AIRLINE ROUTES",
        "key": "flight-paths",
        "source": "WhatFliesWhere routes.csv and airports.csv",
        "source_url": (
            "https://www.kaggle.com/datasets/whatflieswhere/"
            "flight-routes-airport-pairs-with-coordinates"
        ),
        "download_url": KAGGLE_ZIP,
        "version": "2026.11",
        "as_of": as_of,
        "doi": "10.5281/zenodo.24612968",
        "license": "CC BY 4.0",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "license_text": CC_BY_NOTICE,
        "openflights": {
            "included": True,
            "label": "Airlines (OpenFlights, 2014)",
            "url": "https://github.com/jpatokal/openflights",
            "files": ["routes.dat", "airlines.dat", "airports.dat"],
            "routes_frozen": "2014-06",
            "license": "ODbL 1.0",
            "license_url": "https://opendatacommons.org/licenses/odbl/1-0/",
            "contents_license": "DbCL 1.0",
            "contents_license_url": "https://opendatacommons.org/licenses/dbcl/1.0/",
            "license_text": ODBL_NOTICE,
            "routes_with_a_name": with_airlines,
            "rows_skipped": of_skipped,
        },
        "derived_license": (
            "ODbL 1.0, because OpenFlights airline names are included. "
            "Route geometry and the airport table are from WhatFliesWhere (CC BY 4.0)."
        ),
        "credit": REGISTRY_CREDIT,
        "card_credit": CARD_CREDIT,
        "schema": {
            "v": 1,
            "file": "routes.bin.gz (gzip of little-endian FPR1, see encode_binary)",
            "magic": "FPR1",
            "airports": "iata[3], u16+utf8 name, u16+utf8 city, cc[2], continent[2], i32 lat_mdeg, i32 lon_mdeg",
            "routes": "u16 from, u16 to, u16 km, u8 tier, u8 flags, u8 extra_airlines, u8 nair, u16 airline indexes, u8 nseg, segments",
            "segment": "u16 npts, i32 lon0, i32 lat0, then i16 dlon/dlat. dlon -32768 starts an i32,i32 extended delta",
            "mdeg": "degrees × 1000, rounded to 3 decimal degrees",
            "tier": "1 touches top 50 airports by weekly_departures, 2 top 100, 3 top 200, 4 top 500, 5 the rest",
            "flags": "bit 0 one direction only, bit 1 both ends in the top 50, bit 2 the to end (ib) is busier by weekly_departures (tie: lower IATA)",
            "step_km": STEP_KM,
        },
        "counts": {
            "source_rows": dropped["rows"],
            "dropped_bad": dropped["bad"],
            "dropped_same_airport": dropped["same"],
            "dropped_degenerate": degenerate,
            "airports_in_csv": airports_n,
            "airports_in_pack": None,
            "routes": touching["all"],
            "one_way": one_way,
            "both_ways_hubs_top_50": hubs,
            "antimeridian_splits": split,
            "touching": touching,
            "by_tier": counts,
            "unknown_country_codes": unknown_cc,
        },
    }


def ensure_sources(src, download):
    src = Path(src)
    src.mkdir(parents=True, exist_ok=True)
    routes = src / "routes.csv"
    airports = src / "airports.csv"
    if download and not (routes.is_file() and airports.is_file()):
        zip_path = src / "wfw.zip"
        _fetch(KAGGLE_ZIP, zip_path)
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(src)
    of_names = ("routes.dat", "airlines.dat", "airports.dat")
    if download:
        for name in of_names:
            dest = src / name
            if not dest.is_file():
                _fetch(OF_BASE + name, dest)
    missing = [p for p in (routes, airports) if not p.is_file()]
    if missing:
        raise SystemExit("missing %s (pass --download or place the CSVs in the source folder)" % missing)
    return routes, airports, src / "routes.dat", src / "airlines.dat", src / "airports.dat"


def _fetch(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent": "globalstatus-research"})
    with urllib.request.urlopen(req, timeout=180) as resp:
        dest.write_bytes(resp.read())


def build(src, out, download=False):
    routes_path, airports_path, of_routes, of_airlines, of_airports = ensure_sources(src, download)
    airports = load_airports_csv(airports_path)
    rows, dropped, as_of = load_routes_csv(routes_path)
    routes, unknown_cc, degenerate = merge_routes(rows, airports)
    airline_pairs, of_skipped = load_openflights(of_routes, of_airlines, of_airports)
    pack, with_airlines = build_pack(routes, airline_pairs)
    meta = make_meta(
        as_of or "2026-11-27",
        dropped,
        routes,
        unknown_cc,
        degenerate,
        of_skipped,
        with_airlines,
        len(airports),
    )
    meta["counts"]["airports_in_pack"] = len(pack["airports"])
    meta["counts"]["airline_names"] = len(pack["airlines"])
    gz_path, plain_n, gz_n = write_outputs(pack, meta, out)
    return {
        "gz": str(gz_path),
        "plain": plain_n,
        "gzip": gz_n,
        "routes": len(routes),
        "meta": meta,
    }


def main(argv):
    parser = argparse.ArgumentParser(description="Build the GLOBAL AIRLINE ROUTES pack")
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--download", action="store_true", help="fetch any missing source files")
    args = parser.parse_args(argv)
    stats = build(args.src, args.out, download=args.download)
    meta = stats["meta"]
    touch = meta["counts"]["touching"]
    print("routes %d" % stats["routes"])
    print("touching top50 %d top100 %d top200 %d top500 %d" % (
        touch["top_50"], touch["top_100"], touch["top_200"], touch["top_500"]))
    print("one_way %d hubs %d splits %d airlines %d" % (
        meta["counts"]["one_way"],
        meta["counts"]["both_ways_hubs_top_50"],
        meta["counts"]["antimeridian_splits"],
        meta["counts"]["airline_names"],
    ))
    print("bin %d gzip %d under_1_5_mb %s" % (
        stats["plain"], stats["gzip"], meta["bytes"]["under_1_5_mb"]))
    print("unknown countries %s" % " ".join(meta["counts"]["unknown_country_codes"]))
    print(stats["gz"])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
