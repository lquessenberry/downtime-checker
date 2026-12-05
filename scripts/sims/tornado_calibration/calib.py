# Builds globalstatus/sims/tornado.json from the NOAA SPC tornado record and the GPW exposure run.
import json, math, random, sys, statistics as S
random.seed(7)
EXP = sys.argv[1] if len(sys.argv) > 1 else "exposure_2007.json"
OUT = sys.argv[2] if len(sys.argv) > 2 else "../../../globalstatus/sims/tornado.json"
rows = [r for r in json.load(open(EXP)) if r["exposed"] is not None]
# CPI-U annual averages (BLS, 1982-84=100). 2025 = average of Jan-Sep 2025 releases.
CPI = {2007: 207.342, 2008: 215.303, 2009: 214.537, 2010: 218.056, 2011: 224.939, 2012: 229.594, 2013: 232.957, 2014: 236.736,
       2015: 237.017, 2016: 240.007, 2017: 245.120, 2018: 251.107, 2019: 255.657, 2020: 258.811, 2021: 270.970, 2022: 292.655,
       2023: 304.702, 2024: 313.689, 2025: 321.5}
def loss_usd(r):
    return r["loss"] * CPI[2025] / CPI[r["yr"]]
def night(r):
    h = int(r["time"][:2])  # SPC times are CST (tz=3)
    return h >= 20 or h < 6
WID = {}
for m in range(6):
    w = sorted(r["wid_km"] * 1000 for r in rows if r["mag"] == m)
    WID[m] = S.median(w)
def agg(sub):
    E = sum(r["w"] * r["exposed"] for r in sub)
    return E, sum(r["w"] * r["fat"] for r in sub), sum(r["w"] * r["inj"] for r in sub), sum(r["w"] * loss_usd(r) for r in sub)
def boot(sub, B=2000):
    out = []
    n = len(sub)
    for _ in range(B):
        s = [sub[random.randrange(n)] for _ in range(n)]
        E, D, I, L = agg(s)
        out.append((D / E if E else 0, I / E if E else 0, L / E if E else 0))
    def pct(k, p):
        v = sorted(x[k] for x in out); return v[int(p * (len(v) - 1))]
    return out, pct
res = {}
for m in range(6):
    sub = [r for r in rows if r["mag"] == m]
    E, D, I, L = agg(sub)
    out, pct = boot(sub, 1000 if m < 2 else 2000)
    res[m] = dict(n=round(sum(r["w"] for r in sub)), sampled=len(sub), exposed=E, deaths=D, injuries=I, loss=L,
                  d=D / E, i=I / E, l=L / E,
                  d10=pct(0, 0.10), d90=pct(0, 0.90), i10=pct(1, 0.10), i90=pct(1, 0.90), l10=pct(2, 0.10), l90=pct(2, 0.90))
# Day / night factor: observed over expected deaths (expected from the EF rates above).
def oe(flag):
    O = sum(r["w"] * r["fat"] for r in rows if night(r) == flag)
    Ex = sum(r["w"] * r["exposed"] * res[r["mag"]]["d"] for r in rows if night(r) == flag)
    Oi = sum(r["w"] * r["inj"] for r in rows if night(r) == flag)
    Ei = sum(r["w"] * r["exposed"] * res[r["mag"]]["i"] for r in rows if night(r) == flag)
    return O / Ex, Oi / Ei
dayF, nightF = oe(False), oe(True)
json.dump({"res": res, "day": dayF, "night": nightF, "wid": WID}, open("calib_raw.json", "w"), indent=1, default=float)
for m in range(6):
    r = res[m]
    print(f"EF{m} n={r['n']} sampled={r['sampled']} exposed={r['exposed']:.0f} deaths={r['deaths']:.0f} inj={r['injuries']:.0f} "
          f"d/1e5={r['d']*1e5:.2f} [{r['d10']*1e5:.2f},{r['d90']*1e5:.2f}] i/1e5={r['i']*1e5:.1f} [{r['i10']*1e5:.1f},{r['i90']*1e5:.1f}] "
          f"$/p={r['l']:.0f} [{r['l10']:.0f},{r['l90']:.0f}] wid_m={WID[m]:.0f}")
print("day", dayF, "night", nightF, "ratio", nightF[0] / dayF[0])
