#!/usr/bin/env python3
"""Load Will's Dec 2026 SuperGrok research (v2 card + facts format) into globalstatus/sims/.

Usage:
  python3 scripts/sims/research_v2_load.py RESEARCH_ROOT [--report out.txt] [--dry-run]

RESEARCH_ROOT holds chemical/ALL-IN-ONE.txt, biological/ALL-IN-ONE.txt and
disease/ALL-IN-ONE.txt. Nukes are handled by card_convert.py.

* Entries that already exist in catalog.json (card-only blocks) get: origin
  and status fact rows, a background paragraph (`details`), new HISTORY_ADD
  places with real coordinates, and new sources (matched by URL). Nothing
  existing is removed, and models, zones and timelines are unchanged.
* Entries with a full FACTS block become new items. The research has no R0 and
  serial interval for any of them, so none get a spread model: they are
  `type: none` (C = 0) with an honest label, and their Spread steps keep the
  research order (`timeline_unit: step`) instead of an invented clock.
* NOT_PUBLISHED values are skipped, never guessed. A case-fatality fact is
  copied as written; when the research did not publish one the fact says so.
* Safety: every display string is checked against the site catalog test
  (FORBIDDEN) and the converter's HARD_SAFETY list. A failing sentence, list
  row, step or history row is dropped (never reworded) and listed in the
  report. An item that loses required parts is skipped.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import research_convert as rc  # noqa: E402

ROOT = HERE.parents[1] / "globalstatus" / "sims"
REVIEWED = "2026-12-03"
CATS = {"chemical": ("chembio", "chemical"), "biological": ("chembio", "biological"), "disease": ("disease", "disease")}
PALETTE = ["#ef4444", "#f97316", "#f59e0b", "#84cc16", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6",
           "#6366f1", "#8b5cf6", "#a855f7", "#d946ef", "#ec4899", "#f43f5e", "#0ea5e9", "#65a30d",
           "#b45309", "#be185d", "#0f766e", "#7c3aed"]
META = re.compile(r"opened page|opened pdf|on the pages? (opened|used)|CONFIDENCE|coordinate|can be pinned|"
                  r"is not used as|not averaged|are not averaged|not collapsed|not added|not merged|not copied|"
                  r"NOT_PUBLISHED|NOT_APPLICABLE|no clock|no day count|is not repeated|not the origin year|"
                  r"not the status line|sentences used here", re.I)
NO_CLOCK = re.compile(r"no clock|no time|no timing|no duration|no day|not give (a|any) (time|day)|"
                      r"(time|day|clock|duration)s? (is|are) not (given|published|stated)|do(es)? not (say|give) (how long|when|a time)|"
                      r"not on a timed|no timed", re.I)
HAS_TIME = re.compile(r"\b\d+(\.\d+)?\s*(to|-|–|and)?\s*(\d+(\.\d+)?\s*)?(minutes?|hours?|days?|weeks?|months?)\b", re.I)
PINS_NOTE = ("Country-level pins only, placed at the country's center or at a named city. They do not show any site. "
             "Status: declared = officially acknowledged by the country; reported = documented by governments, the UN "
             "or arms-control researchers; suspected = assessed but not acknowledged.")


KNOWN = set("""ID NAME ORIGIN_COUNTRY ORIGIN_YEAR ORIGIN_YEAR_MEANS STATUS_LINE STATUS_AS_OF CARD_SUBTITLE DETAILS
TYPE SPREADS_PERSON_TO_PERSON AGENT CLASS_LINE FACTS OVERVIEW WHAT_IT_DOES_IN_THE_BODY SYMPTOMS HOW_IT_SPREADS
TREATMENT PROTECTIVE_ACTIONS PERSON_STEPS SPREAD_STEPS NON_SPREADING_HAZARD_SCALE SPREAD_MODEL HISTORY HISTORY_ADD
PINS_ORIGIN PINS_DEVELOPED PINS_POSSESSION SOURCES NOTE R0_LOW R0_TYPICAL R0_HIGH R0_SETTING SERIAL_INTERVAL_DAYS
CONTAGIOUS_FROM INFECTIOUS_PERIOD_DAYS CFR_WITH_CARE CFR_WITH_CARE_SETTING CFR_WITHOUT_CARE CFR_WITHOUT_CARE_SETTING
DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS INTERVENTION_R_REDUCTION_PERCENT DAYS_TO_CONTROL_AFTER_INTERVENTIONS
LARGEST_OUTBREAK_NAME LARGEST_OUTBREAK_CASES LARGEST_OUTBREAK_DEATHS LARGEST_OUTBREAK_DURATION_DAYS
SPREAD_MODEL_SOURCES ACCIDENTS CHECKLIST SKIPPED TOTALS LOST_AND_UNRECOVERED""".split())


def parse_known(raw):
    """Like research_convert.parse_fields, but only known keys start a field (a source title such as
    'VX: a brief' stays inside SOURCES)."""
    fields, cur, buf = {}, None, []
    for line in raw.splitlines():
        m = rc.FIELD_RE.match(line)
        if m and m.group("key") in KNOWN:
            if cur is not None:
                fields[cur] = "\n".join(buf).strip()
            cur, buf = m.group("key"), [m.group("val")]
        elif cur is not None:
            buf.append(line)
    if cur is not None:
        fields[cur] = "\n".join(buf).strip()
    return fields


class Log:
    def __init__(self):
        self.lines = []

    def __call__(self, iid, msg):
        self.lines.append(f"{iid}: {msg}")


def bad(text):
    """Return the matched out-of-scope phrase, or None."""
    for rx in (rc.CATALOG_FORBIDDEN, rc.HARD_SAFETY):
        m = rx.search(text)
        if m:
            return m.group(0)
    if re.search(r"https?://|www\.", text):
        return "link"
    return None


def unpub(v):
    v = (v or "").strip()
    return not v or v.upper().startswith(("NOT_PUBLISHED", "NOT_APPLICABLE", "NONE", "UNKNOWN"))


def sentences(text):
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", (text or "").strip())
    return [p.strip() for p in parts if p.strip()]


def para(text, iid, where, log, drop_meta=True):
    keep = []
    for s in sentences(text):
        hit = bad(s)
        if hit:
            log(iid, f"dropped a {where} sentence (safety scan: {hit!r})")
            continue
        if drop_meta and META.search(s):
            continue
        keep.append(s)
    return " ".join(keep)


def items_list(text, iid, where, log):
    out = []
    for line in rc.bullet_lines(text):
        if unpub(line):
            continue
        hit = bad(line)
        if hit:
            log(iid, f"dropped a {where} row (safety scan: {hit!r})")
            continue
        out.append(line)
    return out


def color_for(iid):
    if iid in rc.COLORS:
        return rc.COLORS[iid]
    return PALETTE[int(hashlib.md5(iid.encode()).hexdigest(), 16) % len(PALETTE)]


def fmt_days(d):
    if d is None:
        return None
    if d == 0:
        return "0"
    if d < 1 / 24:
        return f"{max(1, round(d * 1440))} min"
    if d < 1:
        h = d * 24
        return f"{round(h)} h" if h >= 1.5 else f"{round(h * 60)} min"
    return f"{round(d) if abs(d - round(d)) < 1e-6 else round(d, 1)} d"


def when_text(a, b, first):
    if a is None and b is None:
        return "Time not published"
    fa, fb = fmt_days(a), fmt_days(b)
    if a == 0 and (b in (None, 0)):
        return "At exposure"
    unit = lambda s: s.replace(" d", " days").replace(" h", " hours").replace(" min", " minutes")
    if fa and fb and fa != fb:
        if fa.split(" ")[-1] == fb.split(" ")[-1] and " " in fa:
            return unit(fa.split(" ")[0] + "–" + fb) + " after exposure"
        return unit(fa) + " to " + unit(fb) + " after exposure"
    return unit(fa or fb) + " after exposure"


def num(v):
    if unpub(v):
        return None
    try:
        return float(v.strip().split()[0])
    except (ValueError, IndexError):
        return None


def history_rows(text, iid, log, where="HISTORY"):
    rows = []
    if not text or unpub(text):
        return rows
    for parts in rc.pipe_rows(text):
        if len(parts) < 6:
            continue
        name, years, place, la, lo, summary = parts[:6]
        try:
            lat, lon = float(la), float(lo)
        except ValueError:
            log(iid, f"skipped {where} row '{name}' (no coordinates published)")
            continue
        if not rc.is_real_coord(lat, lon):
            continue
        summary = para(summary, iid, where + " summary", log, drop_meta=False)
        row = {"name": name, "years": years, "place": place, "lat": round(lat, 4), "lon": round(lon, 4), "summary": summary}
        hit = next((bad(v) for v in (name, years, place, summary) if bad(v)), None)
        if hit or not summary:
            log(iid, f"skipped {where} row '{name}' ({'safety scan: ' + repr(hit) if hit else 'no summary left'})")
            continue
        rows.append(row)
    return rows


def sources(text, iid, log):
    errs = []
    rows = rc.parse_sources(text or "", errs)
    out = []
    for r in rows:
        if bad(r["title"]) or bad(r["publisher"]):
            log(iid, f"skipped source '{r['title'][:50]}' (safety scan)")
            continue
        out.append(r)
    for e in errs:
        log(iid, "source row skipped: " + e)
    return out


def origin_facts(f, iid, log):
    rows = []
    c, y = f.get("ORIGIN_COUNTRY", ""), f.get("ORIGIN_YEAR", "")
    bits = [x.strip() for x in (c, y) if not unpub(x)]
    if bits:
        rows.append({"k": "Origin", "v": " · ".join(bits)})
    s = f.get("STATUS_LINE", "")
    if not unpub(s):
        if bad(s):
            log(iid, f"dropped status line '{s}' (safety scan: {bad(s)!r})")
        else:
            asof = f.get("STATUS_AS_OF", "")
            rows.append({"k": "Status", "v": s.strip() + ("" if unpub(asof) else f" (as of {asof.strip()})")})
    return rows


def facts(f, iid, log):
    rows, cfr = [], None
    for r in rc.fact_rows(f.get("FACTS", "")):
        k = r["k"].strip().rstrip(".")
        v = r["v"].strip()
        if k.lower() in ("case fatality", "case fatality rate"):
            cfr = None if unpub(v) else v
            continue
        if unpub(v):
            continue
        if bad(k + " " + v):
            log(iid, f"dropped fact '{k}' (safety scan: {bad(k + ' ' + v)!r})")
            continue
        rows.append({"k": k[:1].upper() + k[1:], "v": v})
    if cfr and bad(cfr):
        log(iid, f"dropped case-fatality fact (safety scan: {bad(cfr)!r})")
        cfr = None
    rows.append({"k": "Case fatality", "v": cfr or "Not published in the research sources"})
    return rows + origin_facts(f, iid, log), cfr


def person_steps(f, zones, iid, log):
    raw = [p for p in rc.pipe_rows(f.get("PERSON_STEPS", "")) if len(p) >= 4]
    steps, used = [], set()
    for parts in raw:
        label, a, b, text = parts[:4]
        if bad(label) or bad(text):
            log(iid, f"dropped person step '{label}' (safety scan: {bad(label) or bad(text)!r})")
            continue
        clean = para(text, iid, "person step", log) or text
        if bad(clean):
            continue
        na_, nb_ = num(a), num(b)
        if not steps and na_ == 0:
            na_, nb_ = 0, 0
        elif NO_CLOCK.search(text) or not HAS_TIME.search(text) or (na_ == 0 and nb_ in (None, 0)):
            # The research spaced these steps without a published time; do not show a clock.
            na_ = nb_ = None
        steps.append({"label": label[:1].upper() + label[1:], "when": when_text(na_, nb_, not steps), "text": clean})
    n = len(steps)
    for i, s in enumerate(steps):
        s["id"] = rc.slug(s["label"], used)
        s["zone"] = zones[min(len(zones) - 1, i * len(zones) // max(1, n))]["id"]
    return [{"id": s["id"], "label": s["label"], "when": s["when"], "zone": s["zone"], "text": s["text"]} for s in steps]


def spread_steps(f, zones, chemical, iid, log):
    raw = [p for p in rc.pipe_rows(f.get("SPREAD_STEPS", "")) if len(p) >= 3]
    kept = []
    for parts in raw:
        label, _t, cap = parts[0], parts[1], " | ".join(parts[2:])
        hit = bad(label) or bad(cap)
        if hit:
            log(iid, f"dropped spread step '{label}' (safety scan: {hit!r})")
            continue
        if len(cap) > 320:
            cut = cap[:317].rsplit(" ", 1)[0]
            cap = cut.rstrip(".,;:") + "\u2026"
        kept.append((label[:1].upper() + label[1:], cap))
    scales = rc.parse_scale_list(f.get("NON_SPREADING_HAZARD_SCALE", "")) if f.get("NON_SPREADING_HAZARD_SCALE") else []
    if chemical or scales:
        sizes = rc.chemical_zone_sizes(zones, list(scales) if scales else None, len(kept))
    else:
        sizes = [{z["id"]: float(z["r"]) for z in zones} for _ in kept]
    out = []
    for i, ((label, cap), z) in enumerate(zip(kept, sizes)):
        out.append({"id": f"s{i + 1}", "label": label, "day": i, "zones": z, "caption": cap})
    return out


def new_item(iid, f, mode, group, log):
    spreads = (f.get("SPREADS_PERSON_TO_PERSON") or "").strip().lower() in ("yes", "limited")
    chemical = group == "chemical"
    tgroup = group if (chemical or group == "biological" or spreads) else "biological"
    ztitle, znote, zones = rc.zone_templates(iid, tgroup, spreads and not chemical)
    zones = [{k: v for k, v in z.items() if k != "share"} for z in zones]
    overview = para(f.get("OVERVIEW", ""), iid, "overview", log)
    affects = para(f.get("WHAT_IT_DOES_IN_THE_BODY", ""), iid, "body", log)
    details = para(f.get("DETAILS", ""), iid, "details", log)
    fr, cfr = facts(f, iid, log)
    stages = person_steps(f, zones, iid, log)
    timeline = spread_steps(f, zones, chemical, iid, log)
    srcs = sources(f.get("SOURCES", ""), iid, log)
    hist = history_rows(f.get("HISTORY", ""), iid, log)
    problems = []
    if not overview:
        problems.append("no overview left after the safety scan")
    if not affects:
        affects = overview
    if not 4 <= len(stages) <= 6:
        problems.append(f"{len(stages)} person steps")
    if not 4 <= len(timeline) <= 6:
        problems.append(f"{len(timeline)} spread steps")
    if not srcs:
        problems.append("no usable sources")
    if problems:
        return None, problems
    perr, pnotes = [], []
    origin = [] if unpub(f.get("PINS_ORIGIN", "")) else rc.parse_pin_list(f.get("PINS_ORIGIN", ""), "PINS_ORIGIN", pnotes, perr)
    origin = [p for p in origin if not any(bad(str(v)) for v in p.values())]
    poss = [] if unpub(f.get("PINS_POSSESSION", "")) else rc.parse_possession(f.get("PINS_POSSESSION", ""), pnotes, perr)
    poss = [{k: v for k, v in p.items() if k != "_url"} for p in poss if not any(bad(str(v)) for k, v in p.items() if k != "_url")]
    for e in perr:
        log(iid, "pin row skipped: " + e)
    if spreads:
        label = "Spread rate not published, so no spread is modeled (C = 0)"
        note = ("This disease can spread between people, but the research did not find a published reproduction number "
                "and serial interval, so the simulator does not run the contact spread formula for it. The rings show "
                "only how a response is organized, in the order the research describes.")
    else:
        label = "Does not spread person to person (C = 0)"
        note = ("It does not spread from person to person, so the contact spread formula gives C = 0. The simulator does "
                "not estimate casualties. The rings show only how a response is organized.")
    item = {
        "schema_version": 1, "id": iid, "mode": mode, "group": group,
        "name": f["NAME"].strip(),
        "class": f.get("CLASS_LINE", f.get("CARD_SUBTITLE", "")).replace(" - ", " · ").strip(),
        "agent": (f.get("AGENT") or f["NAME"]).strip(),
        "color": color_for(iid),
        "facts": fr, "overview": overview, "affects": affects,
        "details": details,
        "symptoms": items_list(f.get("SYMPTOMS", ""), iid, "symptom", log),
        "transmission": items_list(f.get("HOW_IT_SPREADS", ""), iid, "spread", log),
        "treatment": items_list(f.get("TREATMENT", ""), iid, "treatment", log),
        "protective": items_list(f.get("PROTECTIVE_ACTIONS", ""), iid, "protective", log),
        "zones_title": ztitle, "zones_note": znote, "zones": zones,
        "stages_title": "One person's course", "stages": stages,
        "history_title": "Historical locations", "history": hist,
        "sources": srcs, "last_reviewed": REVIEWED,
        "timeline_title": "How it unfolds" if not chemical else "After a release",
        "timeline_extent": "local" if chemical else "regional",
        "timeline_note": "Illustrative, not to scale. The steps follow the order in the research, not a timed clock.",
        "timeline_unit": "step",
        "timeline": timeline,
        "model": {"type": "none", "C": 0, "label": label, "note": note},
        "pins": {"note": PINS_NOTE, "as_of": "Nov 2026", "sources": srcs[:3], "origin": origin, "possession": poss},
    }
    if not details:
        del item["details"]
    if not cfr:
        log(iid, "no published case-fatality rate")
    return item, []


def update_existing(item, f, iid, log):
    changed = []
    have = {r["k"] for r in item.get("facts", [])}
    for r in origin_facts(f, iid, log):
        if r["k"] not in have:
            item["facts"].append(r)
            changed.append("fact " + r["k"].lower())
    d = para(f.get("DETAILS", ""), iid, "details", log)
    if d and not item.get("details"):
        item["details"] = d
        changed.append("background")
    rows = history_rows(f.get("HISTORY_ADD", ""), iid, log, "HISTORY_ADD") + history_rows(f.get("HISTORY", ""), iid, log)
    for r in rows:
        dup = any(abs(h["lat"] - r["lat"]) < 0.3 and abs(h["lon"] - r["lon"]) < 0.3 and str(h["years"])[:4] == str(r["years"])[:4]
                  for h in item["history"])
        if not dup:
            item["history"].append(r)
            changed.append("history " + r["name"])
    urls = {s["url"] for s in item["sources"]}
    for s in sources(f.get("SOURCES", ""), iid, log):
        if s["url"] not in urls:
            item["sources"].append(s)
            urls.add(s["url"])
            changed.append("source")
    return changed


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("research_root")
    ap.add_argument("--report", default="")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args(argv)
    log = Log()
    cat_path = ROOT / "catalog.json"
    catalog = json.loads(cat_path.read_text())
    existing = {e["id"]: e for e in catalog["items"]}
    summary = {c: {"filled": [], "added": [], "skipped": [], "no_cfr": []} for c in CATS}
    for cat, (mode, group) in CATS.items():
        text = (Path(a.research_root) / cat / "ALL-IN-ONE.txt").read_text()
        for iid, raw, f in rc.split_items(text):
            iid = iid.strip()
            f = parse_known(raw)
            if iid in existing:
                path = ROOT / existing[iid]["file"]
                item = json.loads(path.read_text())
                ch = update_existing(item, f, iid, log)
                if ch:
                    summary[cat]["filled"].append(f"{iid} ({len(ch)} additions)")
                    if not a.dry_run:
                        path.write_text(json.dumps(item, indent=2, ensure_ascii=False) + "\n")
                continue
            if "FACTS" not in f:
                summary[cat]["skipped"].append(f"{iid}: card-only entry with no matching site item")
                continue
            item, problems = new_item(iid, f, mode, group, log)
            if not item:
                summary[cat]["skipped"].append(f"{iid}: " + "; ".join(problems))
                continue
            if not any(r["k"] == "Case fatality" and not r["v"].startswith("Not published") for r in item["facts"]):
                summary[cat]["no_cfr"].append(iid)
            summary[cat]["added"].append(iid)
            existing[iid] = {"id": iid, "mode": mode, "group": group, "name": item["name"], "class": item["class"],
                             "file": f"items/{iid}.json"}
            catalog["items"].append(existing[iid])
            if not a.dry_run:
                (ROOT / "items" / f"{iid}.json").write_text(json.dumps(item, indent=2, ensure_ascii=False) + "\n")
    if not a.dry_run:
        cat_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    out = []
    for cat, s in summary.items():
        out.append(f"== {cat}: filled {len(s['filled'])}, added {len(s['added'])}, skipped {len(s['skipped'])}")
        for k in ("filled", "added", "skipped", "no_cfr"):
            out.append(f"  {k}: " + ", ".join(s[k]))
    out.append("\n== notes")
    out += log.lines
    rep = "\n".join(out) + "\n"
    if a.report:
        Path(a.report).write_text(rep)
    print("\n".join(out[: 3 * 5 + 3]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
