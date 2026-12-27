# Exposure (people in the damage path) for SPC tornadoes, from NASA SEDAC GPWv4 2015 density.
import csv, json, math, random, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
URL = "https://gis.earthdata.nasa.gov/portal/rest/services/gpw-v4/gpw_v4_population_density_adjusted_to_2015_unwpp_country_totals_rev11/ImageServer/computeStatisticsHistograms"
Y0 = int(sys.argv[1]) if len(sys.argv) > 1 else 2007
random.seed(42)
rows = [x for x in csv.DictReader(open("spc_1950_2025.csv")) if int(x["yr"]) >= Y0 and x["mag"] in "012345" and x["mag"] != ""]
def ok(x):
    return float(x["elat"]) != 0 and float(x["elon"]) != 0 and float(x["len"]) > 0 and float(x["wid"]) > 0
rows = [x for x in rows if ok(x)]
SAMPLE = {"0": 2000, "1": 2000}
sel = []
for m in "012345":
    cas = [x for x in rows if x["mag"] == m and (int(x["fat"]) > 0 or int(x["inj"]) > 0)]
    non = [x for x in rows if x["mag"] == m and not (int(x["fat"]) > 0 or int(x["inj"]) > 0)]
    k = SAMPLE.get(m)
    pick = random.sample(non, k) if k and len(non) > k else non
    w = len(non) / max(1, len(pick))
    for x in cas: sel.append((x, 1.0))
    for x in pick: sel.append((x, w))
print("tornadoes", len(rows), "queries", len(sel), file=sys.stderr)
def corridor(slat, slon, elat, elon, half_km):
    lat0 = (slat + elat) / 2
    kx = 111.32 * math.cos(math.radians(lat0)); ky = 110.57
    x1, y1, x2, y2 = slon * kx, slat * ky, elon * kx, elat * ky
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-6
    ux, uy = dx / L, dy / L; nx, ny = -uy, ux
    a = (x1 - ux * half_km, y1 - uy * half_km); b = (x2 + ux * half_km, y2 + uy * half_km)
    pts = [(a[0] + nx * half_km, a[1] + ny * half_km), (b[0] + nx * half_km, b[1] + ny * half_km),
           (b[0] - nx * half_km, b[1] - ny * half_km), (a[0] - nx * half_km, a[1] - ny * half_km)]
    ring = [[p[0] / kx, p[1] / ky] for p in pts]; ring.append(ring[0])
    return ring
def query(ring):
    g = json.dumps({"rings": [ring], "spatialReference": {"wkid": 4326}})
    q = urllib.parse.urlencode({"geometry": g, "geometryType": "esriGeometryPolygon", "f": "json"})
    for t in range(4):
        try:
            with urllib.request.urlopen(URL + "?" + q, timeout=30) as r:
                d = json.load(r)
            s = (d.get("statistics") or [None])[0]
            if not s or not s.get("count"): return 0.0, 0
            return float(s["mean"]), int(s["count"])
        except Exception as e:
            time.sleep(1 + t * 2)
    return None, 0
def work(item):
    x, w = item
    slat, slon, elat, elon = map(float, (x["slat"], x["slon"], x["elat"], x["elon"]))
    wid_km = float(x["wid"]) * 0.9144 / 1000; len_km = float(x["len"]) * 1.609344
    half = max(wid_km / 2, 1.0)
    mean, cnt = query(corridor(slat, slon, elat, elon, half))
    if mean is not None and cnt == 0:
        mean, cnt = query(corridor(slat, slon, elat, elon, 2.5))
    return {"om": x["om"], "yr": int(x["yr"]), "date": x["date"], "time": x["time"], "st": x["st"], "mag": int(x["mag"]),
            "fat": int(x["fat"]), "inj": int(x["inj"]), "loss": float(x["loss"]), "len_km": len_km, "wid_km": wid_km,
            "density": mean, "px": cnt, "exposed": None if mean is None else mean * len_km * wid_km, "w": w,
            "slat": slat, "slon": slon, "elat": elat, "elon": elon}
out = []
with ThreadPoolExecutor(4) as ex:
    for i, r in enumerate(ex.map(work, sel)):
        out.append(r)
        if i % 500 == 0: print(i, file=sys.stderr, flush=True)
json.dump(out, open(f"exposure_{Y0}.json", "w"))
print("done", len(out), sum(1 for r in out if r["density"] is None), file=sys.stderr)
