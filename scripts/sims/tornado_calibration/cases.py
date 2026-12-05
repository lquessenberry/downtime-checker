# Runs Joplin 2011, Moore 2013 and Mayfield 2021 through the simulator's method (same strips, same rates).
import json, math, urllib.parse, urllib.request, time, sys
URL = "https://gis.earthdata.nasa.gov/portal/rest/services/gpw-v4/gpw_v4_population_density_adjusted_to_2015_unwpp_country_totals_rev11/ImageServer/computeStatisticsHistograms"
D = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "../../../globalstatus/sims/tornado.json"))
CASES = [
  # name, EF, start lon/lat, end lon/lat, minutes on ground, night, warned, real deaths, injuries, homes damaged, homes destroyed/heavy, loss
  dict(name="Joplin, MO 2011-05-22", ef=5, way=[(-94.5932, 37.0524), (-94.545, 37.062), (-94.513, 37.063), (-94.478, 37.061), (-94.43, 37.055), (-94.37, 37.04), (-94.2213, 36.9838)], minutes=38, night=False, warned=True, deaths=158, inj=1150, dmg=7411, destroyed=3187, loss=2.8e9, loss_year=2011, real_w=1600 * 0.9144),
  dict(name="Moore, OK 2013-05-20", ef=5, way=[(-97.6280, 35.2840), (-97.55, 35.305), (-97.49, 35.325), (-97.44, 35.335), (-97.3999, 35.3410)], minutes=39, night=False, warned=True, deaths=24, inj=212, dmg=2308, destroyed=1463, loss=2.0e9, loss_year=2013, real_w=1900 * 0.9144),
  dict(name="Mayfield, KY 2021-12-10 (TN-KY track)", ef=4, way=[(-89.1350, 36.4830), (-88.636, 36.741), (-88.10, 36.95), (-87.69, 37.17), (-87.21, 37.36), (-86.5062, 37.6078)], minutes=180, night=True, warned=True, deaths=57, inj=515, dmg=None, destroyed=None, loss=None, loss_year=2021, real_w=2600 * 0.9144),
]
CPI = {2011: 224.939, 2013: 232.957, 2021: 270.970, 2025: 321.5}
def dest(lon, lat, brg, km):
    R = 6371.0088; d = km / R; b = math.radians(brg); la = math.radians(lat); lo = math.radians(lon)
    la2 = math.asin(math.sin(la) * math.cos(d) + math.cos(la) * math.sin(d) * math.cos(b))
    lo2 = lo + math.atan2(math.sin(b) * math.sin(d) * math.cos(la), math.cos(d) - math.sin(la) * math.sin(la2))
    return (math.degrees(lo2), math.degrees(la2))
def bearing(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1]); dl = math.radians(b[0] - a[0])
    return (math.degrees(math.atan2(math.sin(dl) * math.cos(la2), math.cos(la1) * math.sin(la2) - math.sin(la1) * math.cos(la2) * math.cos(dl))) + 360) % 360
def dist(a, b):
    R = 6371.0088; la1, la2 = math.radians(a[1]), math.radians(b[1]); dla = la2 - la1; dlo = math.radians(b[0] - a[0])
    h = math.sin(dla / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dlo / 2) ** 2
    return 2 * R * math.asin(min(1, math.sqrt(h)))
def strip(p0, p1, half):
    h = bearing(p0, p1)
    s0 = dest(*p0, h + 180, half); e1 = dest(*p1, h, half)
    l0 = dest(*p0, h - 90, half); l1 = dest(*p1, h - 90, half); r0 = dest(*p0, h + 90, half); r1 = dest(*p1, h + 90, half)
    ring = [list(s0), list(l0), list(l1), list(e1), list(r1), list(r0)]; ring.append(ring[0]); return ring
def q(ring):
    g = json.dumps({"rings": [ring], "spatialReference": {"wkid": 4326}})
    u = URL + "?" + urllib.parse.urlencode({"geometry": g, "geometryType": "esriGeometryPolygon", "f": "json"})
    for t in range(8):
        try:
            with urllib.request.urlopen(u, timeout=30) as r:
                d = json.load(r)
            s = (d.get("statistics") or [None])[0]
            return (float(s["mean"]), int(s["count"])) if s and s.get("count") else (0.0, 0)
        except Exception:
            time.sleep(1 + t)
    raise SystemExit("lookup failed")
def people(c, wm):
    way = c["way"]
    segs = []
    for a, b in zip(way[:-1], way[1:]):
        n = max(1, round(dist(a, b) / 2))
        for k in range(n):
            segs.append(((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), (a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n)))
    wkm = wm / 1000; half = max(wkm / 2, 0.75); tot = 0; L = 0
    for a, b in segs:
        m, n = q(strip(a, b, half))
        if n == 0: m, n = q(strip(a, b, 2))
        tot += m * dist(a, b) * wkm; L += dist(a, b)
        time.sleep(0.2)
    return L, tot
out = []
for c in CASES:
    r = D["ef"][c["ef"]]
    tod = D["adjust"]["night" if c["night"] else "day"]; wr = D["adjust"]["warned" if c["warned"] else "unwarned"]
    L, P = people(c, r["width_m"])
    Lr, Pr = people(c, c["real_w"])
    def rng(P):
        return dict(people=P, d=(P * r["deaths_per_person"]["lo"] * tod["deaths"] * wr["deaths_lo"], P * r["deaths_per_person"]["hi"] * tod["deaths"] * wr["deaths_hi"]),
                    i=(P * r["injuries_per_person"]["lo"] * tod["injuries"] * wr["injuries"], P * r["injuries_per_person"]["hi"] * tod["injuries"] * wr["injuries"]),
                    homes=P * D["homes_per_person"], dmg=P * D["homes_per_person"] * r["homes_damaged_share"], des=P * D["homes_per_person"] * r["homes_destroyed_share"],
                    usd=(P * r["loss_per_person_usd"]["lo"], P * r["loss_per_person_usd"]["hi"]))
    o = dict(name=c["name"], ef=c["ef"], km=L, mph=L / 1.609344 / (c["minutes"] / 60), typical=rng(P), realwidth=rng(Pr), real=c)
    if c["loss"]: o["real_loss_2025"] = c["loss"] * CPI[2025] / CPI[c["loss_year"]]
    out.append(o)
    t = o["typical"]; rw = o["realwidth"]
    print(f"{c['name']}: {L:.1f} km, {o['mph']:.0f} mph | typical width {r['width_m']} m: people {t['people']:.0f} deaths {t['d'][0]:.0f}-{t['d'][1]:.0f} inj {t['i'][0]:.0f}-{t['i'][1]:.0f} homes dmg {t['dmg']:.0f} des {t['des']:.0f} usd {t['usd'][0]/1e6:.0f}-{t['usd'][1]/1e6:.0f}M"
          f" | real width {c['real_w']:.0f} m: people {rw['people']:.0f} deaths {rw['d'][0]:.0f}-{rw['d'][1]:.0f} inj {rw['i'][0]:.0f}-{rw['i'][1]:.0f} homes dmg {rw['dmg']:.0f} des {rw['des']:.0f} usd {rw['usd'][0]/1e6:.0f}-{rw['usd'][1]/1e6:.0f}M"
          f" | real deaths {c['deaths']} inj {c['inj']} dmg {c['dmg']} des {c['destroyed']}")
json.dump(out, open("cases_out.json", "w"), indent=1)
