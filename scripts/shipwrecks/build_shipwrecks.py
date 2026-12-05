#!/usr/bin/env python3
"""Bake the raw shipwreck sources into compact, tiled, lazy-loadable static files.

  python3 build_shipwrecks.py RAW_DIR OUT_DIR

Inputs (from fetch_sources.py): enc-<band>-<point|area>.geojson, mc-wrecks-obstructions.geojson,
wikidata-shipwrecks.json. Output (OUT_DIR, normally globalstatus/layers-data/shipwrecks/):

  manifest.json   sources + real counts, decade histogram, 2-degree overview bins, tile index
  dated.json      every record that has a year sunk, with all facts inline (small)
  t-<x>-<y>.json  10-degree tiles, columnar (struct of arrays), coordinates as integers (deg * 1e5)

Nothing is inferred: year sunk comes only from NOAA's yearsunk field (AWOIS) and Wikidata's dated
shipwrecking / sinking / scuttling events. Standard library only.
"""
import glob, json, math, os, re, sys, time

BAND_RANK = {"overview": 1, "general": 2, "coastal": 3, "approach": 4, "harbour": 5, "berthing": 6}
CATS = ["Not categorised", "Dangerous wreck", "Non-dangerous wreck", "Wreck showing part of hull",
        "Wreck showing mast(s)", "Distributed remains of wreck"]
CAT_MAP = {"dangerous wreck": 1, "non-dangerous wreck": 2, "non-dangerous wreck (test)": 2,
           "wreck showing any portion of h": 3, "wreck showing any portion of hull": 3,
           "wreck showing mast/masts": 4, "distributed remains of wreck": 5}
SRC_ENC, SRC_AWOIS, SRC_WD = 1, 2, 4
TILE = 10
CELL = 0.001  # dedupe grid, ~110 m


def mdist(a_lat, a_lon, b_lat, b_lon):
    dy = (a_lat - b_lat) * 111320.0
    dx = (a_lon - b_lon) * 111320.0 * math.cos(math.radians((a_lat + b_lat) / 2))
    return math.hypot(dx, dy)


class Grid:
    def __init__(self):
        self.g = {}

    def add(self, i, lat, lon):
        self.g.setdefault((int(lat // CELL), int(lon // CELL)), []).append(i)

    def near(self, lat, lon, radius_m):
        r = int(radius_m / 110000.0 / CELL) + 1
        cy, cx = int(lat // CELL), int(lon // CELL)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                for i in self.g.get((cy + dy, cx + dx), ()):
                    yield i


def centroid(geom):
    t, c = geom["type"], geom["coordinates"]
    if t == "Point":
        return c[0], c[1]
    ring = c[0] if t == "Polygon" else c[0][0]
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2


def year_of(s):
    m = re.match(r"^(-?\d{1,6})-", s or "")
    if not m:
        return 0
    y = int(m.group(1))
    return y if 0 < y <= time.gmtime().tm_year else 0


def clean(t, n=200):
    t = re.sub(r"\s+", " ", re.sub(r"https?://\S+", "", str(t or ""))).strip()
    return t[: n - 1] + "…" if len(t) > n else t


def norm(t):
    return re.sub(r"[^a-z0-9]", "", (t or "").lower())


def build(raw, out):
    stats = {}
    recs = []  # dict records

    # ---------------------------------------------------------------- ENC Direct
    enc = []
    per_layer = {}
    for f in sorted(glob.glob(os.path.join(raw, "enc-*-*.geojson"))):
        band, kind = os.path.basename(f)[4:-8].split("-")
        feats = json.load(open(f))["features"]
        per_layer["%s_%s" % (band, kind)] = len(feats)
        for ft in feats:
            p = ft["properties"]
            lon, lat = centroid(ft["geometry"])
            cat = CAT_MAP.get(str(p.get("CATWRK") or "").strip().lower(), 0)
            sord = str(p.get("SORDAT") or "")
            enc.append({"lon": lon, "lat": lat, "rank": BAND_RANK[band], "area": kind == "area", "cat": cat,
                        "depth": p.get("VALSOU"), "name": clean(p.get("OBJNAM"), 80), "note": clean(p.get("INFORM")),
                        "charted": int(sord[:4]) if sord[:4].isdigit() else 0, "cell": str(p.get("DSNM") or "")[:8]})
    stats["enc_raw"] = len(enc)
    stats["enc_raw_by_layer"] = per_layer
    enc.sort(key=lambda r: (-r["rank"], r["lat"], r["lon"]))
    grid = Grid()
    kept = []
    dup_band = dup_same = 0
    for r in enc:
        hit = None
        for i in grid.near(r["lat"], r["lon"], 50):
            k = kept[i]
            d = mdist(r["lat"], r["lon"], k["lat"], k["lon"])
            if k["rank"] > r["rank"] and d <= 50 and k["area"] == r["area"]:
                hit, dup_band = k, dup_band + 1
                break
            if k["rank"] == r["rank"] and d <= 2 and k["cat"] == r["cat"] and k["area"] == r["area"]:
                hit, dup_same = k, dup_same + 1
                break
        if hit:  # same wreck charted at a smaller scale: keep the large-scale record, fill gaps
            for fld in ("name", "note"):
                if not hit[fld] and r[fld]:
                    hit[fld] = r[fld]
            if hit["depth"] is None and r["depth"] is not None:
                hit["depth"] = r["depth"]
            continue
        r.update({"src": SRC_ENC, "year": 0, "type": "", "cause": "", "deaths": 0, "qid": ""})
        grid.add(len(kept), r["lat"], r["lon"])
        kept.append(r)
    stats["enc_dedup_cross_scale"] = dup_band
    stats["enc_dedup_same_scale"] = dup_same
    stats["enc_unique"] = len(kept)
    recs = kept

    # ---------------------------------------------------------------- AWOIS (MarineCadastre copy)
    mc = json.load(open(os.path.join(raw, "mc-wrecks-obstructions.geojson")))["features"]
    stats["mc_total"] = len(mc)
    stats["mc_awois_total"] = sum(1 for f in mc if f["properties"].get("sourcerecord") == "AWOIS")
    aw = [f for f in mc if f["properties"].get("sourcerecord") == "AWOIS" and f["properties"].get("objectcategory") == "wreck"]
    stats["awois_wrecks"] = len(aw)
    stats["awois_skipped_obstruction_or_uncategorised"] = stats["mc_awois_total"] - len(aw)
    used = set()
    merged = added = 0
    for ft in aw:
        p = ft["properties"]
        lon, lat = ft["geometry"]["coordinates"][:2]
        best, bd = None, 61.0
        for i in grid.near(lat, lon, 60):
            k = recs[i]
            if i in used or not (k["src"] & SRC_ENC):
                continue
            d = mdist(lat, lon, k["lat"], k["lon"])
            if d < bd:
                best, bd = i, d
        name = clean(p.get("objectname"), 80)
        ys = p.get("yearsunk") or 0
        note = clean(p.get("comment"), 200)
        if best is not None:
            used.add(best)
            k = recs[best]
            k["src"] |= SRC_AWOIS
            k["name"] = k["name"] or name
            k["year"] = ys
            if note:
                k["note"] = k["note"] if k["note"] and len(k["note"]) > 25 else note
            merged += 1
        else:
            i = len(recs)
            recs.append({"lon": lon, "lat": lat, "rank": 0, "area": False, "cat": 0, "depth": None, "name": name,
                         "note": note, "charted": 0, "cell": "", "src": SRC_AWOIS, "year": ys, "type": "", "cause": "",
                         "deaths": 0, "qid": ""})
            grid.add(i, lat, lon)
            added += 1
    stats["awois_merged_into_enc"] = merged
    stats["awois_added"] = added

    # ---------------------------------------------------------------- Wikidata
    wdp = os.path.join(raw, "wikidata-shipwrecks.json")
    wd = {}
    if os.path.exists(wdp):
        W = json.load(open(wdp))
        def parse_pt(s):
            m = re.match(r"Point\(([-\d.eE+]+) ([-\d.eE+]+)\)", s or "")
            return (float(m.group(1)), float(m.group(2))) if m else None
        def ent(r):
            q = r["w"].rsplit("/", 1)[-1]
            return wd.setdefault(q, {"qid": q, "name": "", "lat": None, "lon": None, "year": 0, "types": [], "cause": "",
                                     "deaths": 0, "notable": False})
        for r in W["core"]:
            e, pt = ent(r), parse_pt(r.get("c"))
            if e["lat"] is None and pt:
                e["lon"], e["lat"] = pt
            if r.get("lbl") and not e["name"]:
                e["name"] = r["lbl"]
        for r in W["types"]:
            e = ent(r)
            if r["tl"] not in e["types"] and r["tl"] != "ship":
                e["types"].append(r["tl"])
        for r in W["events"]:
            e = ent(r)
            y = year_of(r.get("d"))
            if y and (not e["year"] or y < e["year"]):
                e["year"] = y
            if r.get("cl") and not e["cause"]:
                e["cause"] = r["cl"]
            if r.get("dead") and not e["deaths"]:
                try: e["deaths"] = int(float(r["dead"]))
                except ValueError: pass
        for r in W.get("cause_item", []):
            e = ent(r)
            e["cause"] = e["cause"] or r["cl"]
        n_core = len(wd)
        for r in W.get("notable", []):
            e = ent(r)
            e["notable"] = True
            pt = parse_pt(r.get("c"))
            if e["lat"] is None and pt:
                e["lon"], e["lat"] = pt
            if r.get("lbl") and not e["name"]:
                e["name"] = r["lbl"]
            if r.get("tl") and r["tl"] not in e["types"] and r["tl"] != "ship":
                e["types"].append(r["tl"])
            y = year_of(r.get("d"))
            if y and (not e["year"] or y < e["year"]):
                e["year"] = y
            if r.get("cl") and not e["cause"]:
                e["cause"] = r["cl"]
            if r.get("dead") and not e["deaths"]:
                try: e["deaths"] = int(float(r["dead"]))
                except ValueError: pass
        stats["wikidata_items"] = len(wd)
        stats["wikidata_notable_ships"] = sum(1 for e in wd.values() if e["notable"])
        wmerged = wadded = 0
        for q in sorted(wd):
            e = wd[q]
            if e["lat"] is None or not (-90 <= e["lat"] <= 90):
                continue
            nm = e["name"]
            note = ""
            if re.match(r"(?i)^unnamed|^unknown", nm) or re.match(r"^Q\d+$", nm):
                note, nm = nm, ""
            tp = ", ".join(e["types"][:2])
            best = None
            if nm:
                for i in grid.near(e["lat"], e["lon"], 500):
                    k = recs[i]
                    if k["name"] and norm(k["name"]) == norm(nm) and mdist(e["lat"], e["lon"], k["lat"], k["lon"]) <= 500:
                        best = k
                        break
            if best:
                best["src"] |= SRC_WD
                best["qid"] = q
                best["type"] = best["type"] or tp
                best["cause"] = best["cause"] or e["cause"]
                best["year"] = best["year"] or e["year"]
                best["deaths"] = best["deaths"] or e["deaths"]
                wmerged += 1
                continue
            i = len(recs)
            recs.append({"lon": e["lon"], "lat": e["lat"], "rank": 0, "area": False, "cat": 0, "depth": None, "name": nm,
                         "note": clean(note), "charted": 0, "cell": "", "src": SRC_WD, "year": e["year"], "type": tp,
                         "cause": e["cause"], "deaths": e["deaths"], "qid": q})
            grid.add(i, e["lat"], e["lon"])
            wadded += 1
        stats["wikidata_merged_into_existing"] = wmerged
        stats["wikidata_added"] = wadded

    # ---------------------------------------------------------------- outputs
    os.makedirs(out, exist_ok=True)
    for f in glob.glob(os.path.join(out, "*.json")):
        os.remove(f)
    for r in recs:
        r["hz"] = 1 if r["cat"] == 1 else 0
    total = len(recs)
    dated = [r for r in recs if r["year"]]
    dec = {}
    for r in dated:
        dec[r["year"] // 10 * 10] = dec.get(r["year"] // 10 * 10, 0) + 1
    decades = [[d, dec[d]] for d in sorted(dec)]
    bins = {}
    for r in recs:
        k = (int((r["lon"] + 180) // 2), int((r["lat"] + 90) // 2))
        b = bins.setdefault(k, [0, 0, 0.0, 0.0])
        b[0] += 1; b[1] += r["hz"]; b[2] += r["lon"]; b[3] += r["lat"]
    bin_rows = [[round(b[2] / b[0], 3), round(b[3] / b[0], 3), b[0], b[1]] for b in bins.values()]

    def row_obj(r):
        o = {"lon": round(r["lon"], 5), "lat": round(r["lat"], 5), "n": r["name"], "y": r["year"], "c": r["cat"],
             "d": None if r["depth"] is None else round(float(r["depth"]), 1), "h": r["hz"], "s": r["src"],
             "ar": 1 if r["area"] else 0}
        for k, f in (("t", "type"), ("k", "cause"), ("q", "qid"), ("nt", "note"), ("ce", "cell")):
            if r[f]: o[k] = r[f]
        if r["deaths"]: o["dd"] = r["deaths"]
        if r["charted"]: o["ch"] = r["charted"]
        return o

    json.dump([row_obj(r) for r in sorted(dated, key=lambda r: (r["year"], r["name"]))], open(os.path.join(out, "dated.json"), "w"),
              separators=(",", ":"), ensure_ascii=False)
    tiles = {}
    for r in recs:
        tiles.setdefault((int((r["lon"] + 180) // TILE), int((r["lat"] + 90) // TILE)), []).append(r)
    tindex = []
    for (tx, ty), rs in sorted(tiles.items()):
        rs.sort(key=lambda r: (r["lat"], r["lon"]))
        col = {"lon": [int(round(r["lon"] * 1e5)) for r in rs], "lat": [int(round(r["lat"] * 1e5)) for r in rs],
               "y": [r["year"] for r in rs], "c": [r["cat"] for r in rs],
               "d": [-1 if r["depth"] is None else int(round(float(r["depth"]) * 10)) for r in rs],
               "f": [r["hz"] | (2 if r["area"] else 0) | (r["src"] << 2) for r in rs]}
        sp = {}
        for i, r in enumerate(rs):
            x = {}
            for k, f in (("n", "name"), ("t", "type"), ("k", "cause"), ("q", "qid"), ("nt", "note"), ("ce", "cell")):
                if r[f]: x[k] = r[f]
            if r["deaths"]: x["dd"] = r["deaths"]
            if r["charted"]: x["ch"] = r["charted"]
            if x: sp[i] = x
        col["x"] = sp
        name = "t-%d-%d.json" % (tx, ty)
        json.dump(col, open(os.path.join(out, name), "w"), separators=(",", ":"), ensure_ascii=False)
        tindex.append([tx, ty, len(rs), name])
    by_src = {"enc": sum(1 for r in recs if r["src"] & 1), "awois": sum(1 for r in recs if r["src"] & 2),
              "wikidata": sum(1 for r in recs if r["src"] & 4)}
    manifest = {
        "version": time.strftime("%Y-%m-%d", time.gmtime()), "built": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "tile_deg": TILE, "cats": CATS,
        "total": total, "dated": len(dated), "hazard": sum(r["hz"] for r in recs), "with_depth": sum(1 for r in recs if r["depth"] is not None),
        "named": sum(1 for r in recs if r["name"]),
        "year_min": min((r["year"] for r in dated), default=0), "year_max": max((r["year"] for r in dated), default=0),
        "decades": decades, "bins": bin_rows, "tiles": tindex, "records_by_source": by_src, "stats": stats,
        "sources": [
            {"id": "enc", "name": "NOAA Office of Coast Survey, ENC Direct to GIS (wreck features)", "licence": "US Government work, public domain",
             "url": "https://nauticalcharts.noaa.gov/learn/encdirect/", "updated": "weekly by NOAA"},
            {"id": "awois", "name": "NOAA AWOIS wrecks (retired 2016), via the MarineCadastre.gov Wrecks and Obstructions dataset", "licence": "CC0 (data.gov); NOAA public domain",
             "url": "https://www.fisheries.noaa.gov/inport/item/70439", "updated": "frozen 2016 (served by the PEDP HIFLD Next mirror)"},
            {"id": "wikidata", "name": "Wikidata shipwrecks with coordinates", "licence": "CC0",
             "url": "https://www.wikidata.org/wiki/Q852190", "updated": "per refresh"},
        ],
    }
    json.dump(manifest, open(os.path.join(out, "manifest.json"), "w"), separators=(",", ":"), ensure_ascii=False)
    return manifest


if __name__ == "__main__":
    m = build(sys.argv[1], sys.argv[2])
    print(json.dumps({k: m[k] for k in ("total", "dated", "hazard", "with_depth", "named", "year_min", "year_max", "records_by_source", "stats")}, indent=1))
    tot = 0
    for f in sorted(os.listdir(sys.argv[2])):
        tot += os.path.getsize(os.path.join(sys.argv[2], f))
    print("files", len(os.listdir(sys.argv[2])), "bytes", tot)
