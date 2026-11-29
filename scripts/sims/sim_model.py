"""Illustrative spread model for the Global Status simulators (same math as hazard-sim.js).

Contact spread formula (Will's reference): new infections on day d = C^d, with
C = contacts_per_day x p. Bounded for education: a care option's intervention
lowers C over time, and new infections are scaled by the share still
susceptible (S/N) of an illustrative community N. Deaths = cumulative
infections x case-fatality rate.

Rings: radius ~ log(1 + cumulative infections), normalized per scenario (ring_fracs).

Write each timeline stage's estimate into the item JSON:
  python3 scripts/sims/sim_model.py --write globalstatus/sims/items/plague-bubonic.json
"""
import json
import math
import sys
from pathlib import Path


def run(model, care_key, max_day=365):
    care = model["care"][care_key]
    c0 = float(model["contacts_per_day"]) * float(model["p"])
    n = max(1.0, float(model["population"]))
    iv = care.get("intervention")
    base = max(1.0, float(model.get("seed_cases", 1)))
    cum = base
    out = [cum]
    for d in range(1, max_day + 1):
        c = c0
        if iv and d > iv["start_day"]:
            c = c0 * max(iv["floor"], (1 - iv["daily_reduction"]) ** (d - iv["start_day"]))
        base *= c
        cum = min(n, cum + base * max(0.0, n - cum) / n)
        out.append(cum)
    return out


def estimates(item):
    model = item.get("model") or {}
    if model.get("type") != "contact-branching":
        return None
    result = []
    runs = {k: run(model, k) for k in model["care"]}
    for step in item["timeline"]:
        day = max(0, min(365, int(math.floor(float(step["day"])))))
        est = {}
        for k, cum in runs.items():
            inf = cum[day]
            est[k] = {"infections": round(inf), "deaths": round(inf * float(model["care"][k]["cfr"]))}
        result.append(est)
    return result


def ring_fracs(item, care_key):
    """Outer-ring fraction per spread stage (same as hazard-sim.js ringFrac): radius grows
    with log(1 + cumulative infections), normalized so the largest stage in the scenario
    is 1, with a small floor. A log scale keeps early exponential growth visible."""
    floor = float(item["model"]["rings"].get("floor", 0.04))
    inf = [e[care_key]["infections"] for e in estimates(item)]
    top = math.log1p(max(inf + [1]))
    return [max(floor, math.log1p(i) / top) for i in inf]


def write(path):
    p = Path(path)
    item = json.loads(p.read_text())
    est = estimates(item)
    if est is None:
        print(f"{p.name}: no spread model (C = 0); nothing to write")
        return
    for step, e in zip(item["timeline"], est):
        step["estimate"] = e
    p.write_text(json.dumps(item, indent=2, ensure_ascii=False) + "\n")
    print(f"{p.name}: wrote estimates for {len(est)} stages")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "--write":
        for f in sys.argv[2:]:
            write(f)
    else:
        print(__doc__)
