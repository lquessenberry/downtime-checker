# Writes globalstatus/sims/tornado.json from calib_raw.json plus the calibration choices below.
import json, sys
raw = json.load(open("calib_raw.json"))
res = {int(k): v for k, v in raw["res"].items()}
wid = {int(k): v for k, v in raw["wid"].items()}
T = json.load(open("tune.json"))  # range widening and home-damage shares (see README)
WIND = ["65–85 mph", "86–110 mph", "111–135 mph", "136–165 mph", "166–200 mph", "over 200 mph"]
DAMAGE = [
  "Light damage. Shingles and gutters torn off, tree branches broken, shallow-rooted trees pushed over.",
  "Moderate damage. Roofs badly stripped, mobile homes overturned, windows and doors blown in.",
  "Considerable damage. Roofs torn off well-built houses, mobile homes destroyed, large trees snapped or uprooted, cars lifted off the ground.",
  "Severe damage. Entire stories of well-built houses destroyed, heavy damage to large buildings such as shopping malls, trains overturned, heavy cars thrown.",
  "Devastating damage. Well-built houses leveled, cars thrown long distances, and heavy debris flung through the air.",
  "Incredible damage. Strong frame houses leveled and swept away, steel-reinforced concrete buildings badly damaged, high-rise buildings with major structural damage."
]
COL = ["#f6e05e", "#f6ad55", "#ed8936", "#e53e3e", "#c53030", "#b83280"]
ef = []
klo, khi = T["widen_lo"], T["widen_hi"]
l5 = res[5]["l"]
def share(m, anchor, power, floor0=False):
    if floor0 and m == 0: return 0.0
    return round(min(anchor, anchor * (res[m]["l"] / l5) ** power), 3)
for m in range(6):
    r = res[m]
    ef.append({
        "ef": m, "wind": WIND[m], "damage": DAMAGE[m], "color": COL[m],
        "width_m": round(wid[m]), "n": r["n"],
        "deaths_per_person": {"mid": r["d"], "lo": r["d10"] / klo, "hi": r["d90"] * khi},
        "injuries_per_person": {"mid": r["i"], "lo": r["i10"] / klo, "hi": r["i90"] * khi},
        "loss_per_person_usd": {"mid": r["l"], "lo": r["l10"], "hi": r["l90"]},
        "homes_damaged_share": share(m, T["ef5_damaged"], 0.25), "homes_destroyed_share": share(m, T["ef5_destroyed"], 0.5, True)
    })
day, night = raw["day"], raw["night"]
out = {
  "version": "20261205t1",
  "title": "Tornado Simulator",
  "lede": "Click the globe to set where a tornado touches down, drag the end of the dashed line (or use Heading) to aim it, pick a strength, time on the ground and speed, then press Run simulation. Illustrative, not a prediction.",
  "disclaimer": "Illustrative estimate for public-safety education, not a prediction. Real tornadoes vary widely; deaths depend on shelter, building type and warning. Follow your local weather service.",
  "dollars_year": 2025,
  "homes_per_person": T["homes_per_person"],
  "ef": ef,
  "adjust": {
    "day": {"deaths": round(day[0], 3), "injuries": round(day[1], 3)},
    "night": {"deaths": round(night[0], 3), "injuries": round(night[1], 3)},
    "warned": {"deaths_lo": 1, "deaths_hi": 1, "injuries": 1},
    "unwarned": {"deaths_lo": 1, "deaths_hi": T["unwarned_deaths_hi"], "injuries": T["unwarned_injuries"]}
  },
  "method": T["method"],
  "checks": T["checks"],
  "safety": [
    "When a tornado warning is issued, go to a basement or storm shelter, or an interior room without windows on the lowest floor.",
    "Mobile homes and cars are not safe in a tornado. Go to a sturdy building or a community shelter ahead of time.",
    "Cover your head and neck, and wear shoes. Most injuries come from flying debris.",
    "Have more than one way to get warnings, including at night, such as a weather radio and phone alerts."
  ],
  "sources": T["sources"]
}
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else "../../../globalstatus/sims/tornado.json", "w"), indent=1, ensure_ascii=False)
print("wrote")
