#!/usr/bin/env python3
"""Convert AI-researched fill-in-format text files into Global Status simulator item JSON.

This script is stdlib-only. It does not touch globalstatus/ in any repo checkout.
Output is written to --out (items/, catalog-fragment.json, report.txt).

Spread-model math (same as hazard-sim.js and scripts/sims/sim_model.py):
  new infections on day d = C^d, with C = contacts_per_day * p.
  After a care option's intervention start_day, C is lowered:
      C_t = C0 * max(floor, (1 - daily_reduction)^(d - start_day))
  New infections are then scaled by the still-susceptible share S/N of an
  illustrative community, and deaths = cumulative infections * cfr.

  Research files give R0 and a serial interval T (days). R0 is the average
  number of secondary cases per case over one generation, so
      C = R0_TYPICAL ** (1 / SERIAL_INTERVAL_DAYS)
  That is the daily growth factor in the C^d model. Existing catalog items
  (Ebola C about 1.04, smallpox C about 1.10, plague C about 1.05) match this.

  When R0 < 1 (Nipah, Hantavirus pulmonary syndrome, MERS), C is also < 1.
  New infections decay each day (a fading cluster) and the outbreak dies out
  on its own. That is the realistic representation: keep type=contact-branching
  with C<1, do not inflate R0, and do not switch to type=none (which is for
  agents that do not spread person to person at all).

Time units:
  An optional item.timeline_unit of "day" (default), "hour", or "minute"
  tells hazard-sim.js and the catalog test how to read timeline.day.
  Day-scale items stay unchanged: timeline.day is a day index 0..365, and
  stage labels are Hour/Day/Week/Month/Year N. Minute-scale chemical items
  store whole minutes in timeline.day, set timeline_unit to "minute", and
  use Minute/Hour/Day labels. Person-step `when` stays free text.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path


SCHEMA_VERSION = 1
POPULATION = 100_000
SEED_CASES = 1
RING_FLOOR = 0.06
DEFAULT_CONTACTS = 10
MAX_DAY = 365

REQUIRED = [
    "ID", "NAME", "TYPE", "SPREADS_PERSON_TO_PERSON", "AGENT", "CLASS_LINE",
    "FACTS", "OVERVIEW", "WHAT_IT_DOES_IN_THE_BODY", "SYMPTOMS", "HOW_IT_SPREADS",
    "TREATMENT", "PROTECTIVE_ACTIONS", "PERSON_STEPS", "SPREAD_STEPS",
    "HISTORY", "PINS_ORIGIN", "PINS_DEVELOPED", "PINS_POSSESSION", "SOURCES",
]
SPREAD_REQUIRED = [
    "R0_LOW", "R0_TYPICAL", "R0_HIGH", "SERIAL_INTERVAL_DAYS",
    "INFECTIOUS_PERIOD_DAYS", "CFR_WITH_CARE", "CFR_WITHOUT_CARE",
    "DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS", "INTERVENTION_R_REDUCTION_PERCENT",
    "DAYS_TO_CONTROL_AFTER_INTERVENTIONS",
]

FIELD_RE = re.compile(r"^(?P<key>[A-Z][A-Z0-9_]+):\s?(?P<val>.*)$")
STEP_RE = re.compile(r"^\d+\.\s*(.*)$")
TIME_NOTE_RE = re.compile(r"TIME(?:_UNIT|_ NOTE| NOTE)?:?\s*.*?\b(MINUTES|HOURS|DAYS)\b", re.I)
TIME_SUFFIX_RE = re.compile(
    r"^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(min|mins|minutes|h|hr|hrs|hours|d|day|days)?\s*$",
    re.I,
)

# Catalog test (test_sim_catalog.py) rejects these in any display string.
# Built as joined fragments so the pattern stays identical to the site test.
CATALOG_FORBIDDEN = re.compile(
    r"ld\s?50|lc\s?50|lct\s?50|"
    r"lethal dose|infectious dose|median dose|mg/kg|mg-min|"
    r"synthes|precursor|weaponi[sz]|aerosoli[sz]|"
    r"cultur(e|ing)\b|enhanc|dissemina|stabiliz|munition|"
    r"spray(er|ing)? (system|device)|particle size|"
    r"\b\d[\d,.]*\s*(deaths|dead|killed|infected|casualties)\b",
    re.I,
)
# Fail the item when the research itself contains out-of-scope how-to or dose wording.
HARD_SAFETY = re.compile(
    r"ld\s?50|lc\s?50|lct\s?50|"
    r"lethal dose|infectious dose|median dose|"
    r"\bmg/kg\b|\bmg-min\b|"
    r"\bprecursors?\b|weaponi[sz]|cultur(e|ing)\b|"
    r"\benhanc(?:e|ing|ement)\b|"
    r"disseminat(?:e|ion|ing) (?:device|method|technique|system)|"
    r"how to (?:make|produce|cultivate)",
    re.I,
)

STAGE_LABEL = re.compile(r"^(Hour|Day|Week|Month|Year) \d+$")

# Country-level pin coordinates only (geographic center, not a site).
COUNTRY_CENTERS = {
    "United States": (39.8, -98.6),
    "Russia": (61.5, 96.0),
    "Russia (Soviet Union)": (61.5, 96.0),
    "Soviet Union": (61.5, 96.0),
    "United Kingdom": (54.0, -2.5),
    "Iraq": (33.2, 43.7),
    "Japan": (36.2, 138.3),
    "North Korea": (40.3, 127.4),
    "Syria": (35.0, 38.5),
    "Germany": (51.16, 10.45),
    "France": (46.23, 2.21),
    "China": (35.86, 104.19),
    "Iran": (32.43, 53.69),
    "Libya": (26.3, 17.2),
    "Egypt": (26.8, 30.8),
    "India": (20.6, 79.0),
    "Pakistan": (30.4, 69.3),
    "South Korea": (35.9, 127.8),
    "Israel": (31.0, 35.0),
    "Saudi Arabia": (23.9, 45.1),
    "Yemen": (15.6, 48.5),
    "Belgium": (50.5, 4.47),
    "Netherlands": (52.13, 5.29),
    "Canada": (56.1, -106.3),
    "Australia": (-25.3, 133.8),
    "Italy": (41.87, 12.57),
    "Spain": (40.46, -3.75),
    "Poland": (51.92, 19.15),
    "South Africa": (-30.56, 22.94),
    "Brazil": (-14.2, -51.9),
    "Mexico": (23.6, -102.5),
    "Cuba": (21.5, -77.8),
    "Vietnam": (14.06, 108.3),
    "Malaysia": (4.2, 101.9),
    "Indonesia": (-0.79, 113.92),
    "Thailand": (15.87, 100.99),
    "Bangladesh": (23.7, 90.4),
    "Nigeria": (9.08, 8.68),
    "Angola": (-11.2, 17.9),
    "Kenya": (0.02, 37.9),
    "Ethiopia": (9.15, 40.49),
    "Democratic Republic of the Congo": (-4.0, 21.8),
    "DRC": (-4.0, 21.8),
    "Uganda": (1.37, 32.29),
    "Sudan": (12.86, 30.22),
    "Sierra Leone": (8.46, -11.78),
    "Liberia": (6.43, -9.43),
    "Guinea": (9.95, -9.7),
    "Equatorial Guinea": (1.6, 10.3),
    "Chile": (-35.7, -71.5),
    "Argentina": (-38.4, -63.6),
    "Peru": (-9.2, -75.0),
    "Colombia": (4.57, -74.3),
    "Ukraine": (48.38, 31.17),
    "Turkey": (38.96, 35.24),
    "Afghanistan": (33.94, 67.71),
    "Albania": (41.15, 20.17),
    "Myanmar": (21.9, 95.96),
    "Philippines": (12.9, 121.8),
    "Ghana": (7.95, -1.02),
    "South Sudan": (6.88, 31.31),
}

COLORS = {
    "marburg": "#be123c",
    "nipah": "#7c3aed",
    "hantavirus-pulmonary-syndrome": "#0d9488",
    "lassa-fever": "#ca8a04",
    "sars": "#2563eb",
    "mers": "#db2777",
    "covid-19": "#0284c7",
    "influenza-1918": "#4b5563",
    "sarin": "#38bdf8",
    "vx": "#e879f9",
    "sulfur-mustard": "#a3a032",
    "chlorine": "#22c55e",
    "anthrax-inhalational": "#a3e635",
    "ricin": "#fb7185",
    "botulinum-toxin": "#818cf8",
    "tularemia": "#34d399",
    "phosgene": "#94a3b8",
    "hydrogen-cyanide": "#facc15",
    "soman": "#0ea5e9",
    "tabun": "#6366f1",
    "novichok": "#c026d3",
    "lewisite": "#84cc16",
    "measles": "#dc2626",
    "cholera": "#06b6d4",
    "hiv": "#9333ea",
    "rabies": "#78716c",
    "brucellosis": "#d97706",
    "q-fever": "#14b8a6",
    "glanders": "#a16207",
    "pneumonic-plague": "#ea580c",
    "eastern-equine-encephalitis": "#8b5cf6",
    "seasonal-influenza": "#0369a1",
    "mpox": "#c2410c",
    "dengue": "#e11d48",
    "west-nile": "#4d7c0f",
    "crimean-congo": "#9f1239",
    "yellow-fever": "#eab308",
    "nitrogen-mustard": "#65a30d",
    "phosgene-oxime": "#f97316",
    "diphosgene": "#57534e",
    "cyclosarin": "#1d4ed8",
    "chloropicrin": "#92400e",
    "zika": "#be185d",
    "chikungunya": "#9a3412",
    "rift-valley-fever": "#166534",
}


def na(val):
    if val is None:
        return True
    return val.strip().upper() in ("", "NOT_APPLICABLE", "N/A", "NONE", "NA")


def unpublished(val):
    if val is None:
        return True
    return val.strip().upper() in ("", "NOT_PUBLISHED", "UNKNOWN", "UNAVAILABLE", "NOT AVAILABLE")


DISCLAIMER_LINE = re.compile(
    r"public-education facts only|no ld\s?50|no production details|no facility locations",
    re.I,
)


def safety_corpus(raw):
    """Drop header/footer disclaimer lines so a 'No LD50' prohibition is not flagged."""
    return "\n".join(ln for ln in (raw or "").splitlines() if not DISCLAIMER_LINE.search(ln))


def parse_fields(text):
    fields = {}
    current = None
    buf = []
    for line in text.splitlines():
        m = FIELD_RE.match(line)
        if m:
            if current is not None:
                fields[current] = "\n".join(buf).strip()
            current = m.group("key")
            buf = [m.group("val")]
        elif current is not None:
            buf.append(line)
    if current is not None:
        fields[current] = "\n".join(buf).strip()
    return fields


def split_items(text):
    """Split a research file into (id, raw, fields) by 'ID:' blocks."""
    parts = re.split(r"(?m)^ID:\s*", text)
    items = []
    for part in parts[1:]:
        raw = "ID: " + part
        raw = re.split(r"(?m)^===== END", raw)[0]
        fields = parse_fields(raw)
        iid = (fields.get("ID") or part.split("\n", 1)[0]).strip()
        if iid:
            items.append((iid, raw, fields))
    return items


def detect_unit(file_text, fields):
    blob = "\n".join([
        file_text.split("ID:", 1)[0],
        fields.get("TIME_UNIT", ""),
        fields.get("PERSON_STEPS", "")[:400],
    ])
    m = TIME_NOTE_RE.search(blob)
    if m:
        return {"minutes": "minutes", "hours": "hours", "days": "days"}[m.group(1).lower()]
    steps = fields.get("PERSON_STEPS", "") + "\n" + fields.get("SPREAD_STEPS", "")
    suffixes = []
    for line in steps.splitlines():
        if not STEP_RE.match(line):
            continue
        bits = [b.strip() for b in line.split("|")]
        for bit in bits[1:3]:
            sm = TIME_SUFFIX_RE.match(bit)
            if sm and sm.group(2):
                suffixes.append(sm.group(2).lower())
    if any(s.startswith("min") for s in suffixes):
        return "minutes"
    if any(s.startswith("h") for s in suffixes):
        return "hours"
    return "days"


def parse_time_token(token, default_unit):
    token = token.strip()
    if na(token):
        return None, None
    m = TIME_SUFFIX_RE.match(token)
    if not m:
        return None, None
    value = float(m.group(1))
    suf = (m.group(2) or "").lower()
    if suf.startswith("min"):
        unit = "minutes"
    elif suf.startswith("h"):
        unit = "hours"
    elif suf.startswith("d"):
        unit = "days"
    else:
        unit = default_unit
    return value, unit


def to_days(value, unit):
    if unit == "minutes":
        return value / 1440.0
    if unit == "hours":
        return value / 24.0
    return value


def to_minutes(value, unit):
    if unit == "minutes":
        return value
    if unit == "hours":
        return value * 60.0
    return value * 1440.0


def bullet_lines(text):
    if not text:
        return []
    out = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.lower().startswith("note:"):
            continue
        s = re.sub(r"^[-*•]\s*", "", s)
        s = re.sub(r"^\d+\.\s*", "", s)
        if s:
            out.append(s)
    return out


def fact_rows(text):
    rows = []
    for line in bullet_lines(text):
        if ":" in line:
            k, v = line.split(":", 1)
            k, v = k.strip(), v.strip()
        else:
            k, v = "Fact", line
        if k and v:
            rows.append({"k": k[:1].upper() + k[1:], "v": v})
    return rows


def pipe_rows(text):
    rows = []
    if not text or na(text):
        return rows
    for line in text.splitlines():
        s = line.strip()
        if not s or s.lower().startswith("note:") or s.startswith("===="):
            continue
        s = re.sub(r"^\d+\.\s*", "", s)
        parts = [p.strip() for p in s.split("|")]
        if len(parts) >= 3:
            rows.append(parts)
    return rows


def parse_number(val):
    if val is None or na(val):
        return None
    m = re.search(r"[+-]?(?:\d+(?:\.\d+)?|\.\d+)", val.strip().split("\n")[0])
    return float(m.group(0)) if m else None


def is_real_coord(lat, lon):
    if abs(lat) < 1e-9 and abs(lon) < 1e-9:
        return False
    return -90 <= lat <= 90 and -180 <= lon <= 180


def sanitize_display(text, notes, where):
    """Rewrite catalog-test collisions that are ordinary medical English."""
    original = text
    repls = [
        (re.compile(r"\bfirst synthesized\b", re.I), "first made"),
        (re.compile(r"\bsynthesized\b", re.I), "first made"),
        (re.compile(r"\bsynthesised\b", re.I), "first made"),
        (re.compile(r"\bsynthesis\b", re.I), "making"),
        (re.compile(r"\baerosolized\b", re.I), "airborne"),
        (re.compile(r"\baerosolised\b", re.I), "airborne"),
        (re.compile(r"\bdisseminate[sd]?\b", re.I), "spread"),
        (re.compile(r"\bdissemination\b", re.I), "spread"),
        (re.compile(r"\bculturing\b", re.I), "growing"),
        (re.compile(r"\benhancement\b", re.I), "improvement"),
        (re.compile(r"\benhanced\b", re.I), "improved"),
        (re.compile(r"\benhances\b", re.I), "improves"),
        (re.compile(r"\benhance\b", re.I), "improve"),
    ]
    for rx, rep in repls:
        text = rx.sub(rep, text)

    def _count_repl(m):
        word = m.group(1).lower()
        if word in ("deaths", "dead", "killed", "casualties"):
            return "fatalities"
        return "infections"

    text = re.sub(
        r"\b\d[\d,.]*\s*(deaths|dead|killed|infected|casualties)\b",
        _count_repl,
        text,
        flags=re.I,
    )
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"\bwww\.\S+", "", text)
    text = re.sub(r"\s{2,}", " ", text).strip()
    if text != original.strip():
        notes.append(f"sanitized display text in {where}")
    return text


def display_walk(obj, skip=("url", "file")):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in skip:
                continue
            yield from display_walk(v, skip)
    elif isinstance(obj, list):
        for v in obj:
            yield from display_walk(v, skip)
    elif isinstance(obj, str):
        yield obj


def format_remaining(low, high, unit):
    if low is None and high is None:
        return None
    def fmt(n):
        if n is None:
            return None
        if abs(n - round(n)) < 1e-9:
            return str(int(round(n)))
        return f"{n:.1f}".rstrip("0").rstrip(".")
    a, b = fmt(low), fmt(high)
    noun = {"minutes": "minutes", "hours": "hours", "days": "days"}[unit]
    singular = {"minutes": "minute", "hours": "hour", "days": "day"}[unit]
    if a and b and a != b:
        return f"~{a}–{b} {noun}"
    v = a or b
    if v == "1":
        return f"~{v} {singular}"
    return f"~{v} {noun}"


def format_when(start, end, unit, is_first):
    if start is None:
        return "Start"
    if unit == "days":
        if is_first and start == 0 and (end is None or end == 0):
            return "Day 0"
        if end is None or end == start:
            if start == 0:
                return "Day 0"
            n = int(round(start)) if abs(start - round(start)) < 1e-9 else start
            return f"Day {n}"
        return f"{int(round(start))} to {int(round(end))} days"

    def parts(n, u):
        if u == "minutes":
            if n >= 1440 and abs(n % 1440) < 1e-6:
                d = int(round(n / 1440))
                return f"{d} day" if d == 1 else f"{d} days"
            if n >= 60 and abs(n % 60) < 1e-6:
                h = int(round(n / 60))
                return f"{h} hour" if h == 1 else f"{h} hours"
            n = int(round(n)) if abs(n - round(n)) < 1e-9 else n
            return f"{n} minute" if n == 1 else f"{n} minutes"
        n = int(round(n)) if abs(n - round(n)) < 1e-9 else n
        return f"{n} hour" if n == 1 else f"{n} hours"

    if is_first and start == 0 and (end is None or end == 0):
        return "Start"
    if end is None or end == start:
        return parts(start, unit)
    return f"{parts(start, unit)} to {parts(end, unit)}"


def timeline_label_and_value(value, unit="days"):
    """Return (stage label, stored timeline.day) for a step.

    For days, timeline.day is a day index 0..365 (existing items unchanged).
    For minutes, timeline.day is whole minutes and the label is Minute/Hour/Day N.
    For hours, timeline.day is whole hours and the label is Hour/Day N.
    """
    if unit == "minutes":
        m = max(0.0, float(value))
        stored = int(round(m)) if abs(m - round(m)) < 1e-9 else m
        if m < 60:
            n = 0 if m == 0 else max(1, int(round(m)))
            return f"Minute {n}", stored
        if m < 1440:
            return f"Hour {max(1, int(round(m / 60.0)))}", stored
        return f"Day {max(1, int(round(m / 1440.0)))}", stored
    if unit == "hours":
        h = max(0.0, float(value))
        stored = int(round(h)) if abs(h - round(h)) < 1e-9 else h
        if h < 24:
            n = 0 if h == 0 else max(1, int(round(h)))
            return f"Hour {n}", stored
        return f"Day {max(1, int(round(h / 24.0)))}", stored
    d = max(0.0, min(float(MAX_DAY), float(value)))
    # Exact day 0 for a days-scale item is "Day 1", matching existing catalog items.
    if d == 0:
        return "Day 1", d
    if d < 1:
        hours = 1 if d <= 0 else max(1, int(round(d * 24)))
        return f"Hour {hours}", d
    if d < 7:
        return f"Day {max(1, int(round(d)))}", d
    if d < 28:
        return f"Week {max(1, int(round(d / 7.0)))}", d
    if d < 365:
        return f"Month {max(1, int(round(d / 30.0)))}", d
    return "Year 1", float(MAX_DAY)


def timeline_label_and_day(days, unit="days"):
    # Back-compat alias used in older comments/tests.
    return timeline_label_and_value(days, unit)


def slug(label, used):
    s = re.sub(r"[^a-z0-9]+", "-", label.lower()).strip("-") or "step"
    base, i = s, 2
    while s in used:
        s = f"{base}-{i}"
        i += 1
    used.add(s)
    return s


def parse_scale_list(text):
    if not text or na(text):
        return None
    m = re.search(r"Scale relative to initial area:\s*(.*)", text, re.I | re.S)
    blob = m.group(1) if m else text
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", blob)]
    frac = [n for n in nums if 0 <= n <= 1]
    if len(frac) >= 4:
        return frac[:5] if len(frac) >= 5 else frac
    return None


def growth_C(r0, serial):
    if serial <= 0:
        raise ValueError("serial interval must be > 0")
    if r0 <= 0:
        raise ValueError("R0 must be > 0")
    return r0 ** (1.0 / serial)


def split_C(C):
    contacts = float(DEFAULT_CONTACTS)
    p = C / contacts
    if p > 1:
        contacts = min(100.0, max(1.0, math.ceil(C / 0.5)))
        p = C / contacts
    if p > 1:
        contacts = min(100.0, 100.0 if C > 100 else math.ceil(C * 100) / 100.0)
        p = min(1.0, C / contacts)
    if p <= 0 or contacts <= 0 or contacts > 100:
        raise ValueError(f"cannot split C={C} into contacts_per_day and p")
    p = min(1.0, max(1e-6, p))
    return contacts, p


def intervention_from_research(start, reduction_pct, days_to_control):
    if start is None:
        return None
    start_day = int(max(0, min(MAX_DAY, round(start))))
    if reduction_pct is None or reduction_pct <= 0:
        return None
    remaining = max(0.0, 1.0 - (reduction_pct / 100.0))
    T = days_to_control if days_to_control and days_to_control > 0 else 30
    floor = remaining if remaining > 0 else 0.05
    floor = min(1.0, max(0.0, floor))
    if floor <= 0:
        daily, floor = 0.05, 0.05
    else:
        daily = 1.0 - (floor ** (1.0 / T))
    daily = min(0.99, max(0.001, daily))
    if not (0 < daily < 1):
        return None
    return {"start_day": start_day, "daily_reduction": round(daily, 6), "floor": round(floor, 4)}


def run_model(model, care_key, max_day=MAX_DAY):
    """Same recurrence as hazard-sim.js / sim_model.py."""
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


def estimates_for(item):
    model = item.get("model") or {}
    if model.get("type") != "contact-branching":
        return None
    runs = {k: run_model(model, k) for k in model["care"]}
    result = []
    for step in item["timeline"]:
        day = max(0, min(MAX_DAY, int(math.floor(float(step["day"])))))
        est = {}
        for k, cum in runs.items():
            inf = cum[day]
            est[k] = {
                "infections": round(inf),
                "deaths": round(inf * float(model["care"][k]["cfr"])),
            }
        result.append(est)
    return result


def ring_fracs(item, care_key):
    est = estimates_for(item)
    floor = float(item["model"]["rings"].get("floor", RING_FLOOR))
    inf = [e[care_key]["infections"] for e in est]
    top = math.log1p(max(inf + [1]))
    return [max(floor, math.log1p(i) / top) for i in inf]


def zone_templates(item_id, group, spreading):
    red, amber, violet = "#ef4444", "#f59e0b", "#a78bfa"
    if group == "chemical":
        title = "Illustrative protective-action zones"
        note = (
            "Generic zones modeled on how emergency planning guidance "
            "(such as the US DOT Emergency Response Guidebook) organizes a "
            "response: an isolation area, then a downwind area where people "
            "shelter in place or evacuate. Not to scale, not based on any "
            "release size or weather, and not a measured distance."
        )
        zones = [
            {"id": "isolate", "label": "Isolation zone (hot zone)",
             "meaning": "The area immediately around the release. Responders isolate it so people can get out and stay out until officials say it is safe.",
             "color": red, "r": 0.2},
            {"id": "protect", "label": "Protective action zone",
             "meaning": "A downwind area where people shelter in place or evacuate, as officials direct.",
             "color": amber, "r": 0.55},
            {"id": "watch", "label": "Stay-informed area",
             "meaning": "A wider area where people should follow official instructions and stay alert.",
             "color": violet, "r": 1},
        ]
        return title, note, zones
    if group == "biological" and not spreading:
        title = "Illustrative protective-action zones"
        note = (
            "Generic zones that show how a response is organized around an exposure. "
            "Not to scale and not a measured distance."
        )
        zones = [
            {"id": "site", "label": "Exposure site",
             "meaning": "The place where the exposure happened. Access is restricted while it is assessed and cleaned.",
             "color": red, "r": 0.2},
            {"id": "exposure", "label": "People who may have been exposed",
             "meaning": "Health officials identify and offer care or preventive treatment to people who may have been at the site.",
             "color": amber, "r": 0.55},
            {"id": "watch", "label": "Public health watch area",
             "meaning": "A wider area where officials watch for illness and tell people how to get care.",
             "color": violet, "r": 1},
        ]
        return title, note, zones
    title = "Illustrative public health response zones"
    note = (
        "Generic zones that show how a response is organized around a case. "
        "Not to scale and not a measured distance."
    )
    rodent = item_id in {"hantavirus-pulmonary-syndrome", "lassa-fever"}
    if rodent:
        zones = [
            {"id": "cases", "label": "Case investigation & care",
             "meaning": "Health workers care for the patient and look for how the exposure happened.",
             "color": red, "r": 0.22, "share": 0.22},
            {"id": "rodent", "label": "Rodent control & household checks",
             "meaning": "Teams help households reduce rodent contact and watch close contacts for illness.",
             "color": amber, "r": 0.55, "share": 0.55},
            {"id": "watch", "label": "Public health watch area",
             "meaning": "Clinics are alerted. Residents are told how to reduce exposure and when to seek care.",
             "color": violet, "r": 1, "share": 1},
        ]
    else:
        zones = [
            {"id": "care", "label": "Isolation & care of patients",
             "meaning": "Patients are isolated and given supportive care. Caregivers use protective equipment.",
             "color": red, "r": 0.22, "share": 0.22},
            {"id": "tracing", "label": "Contact tracing",
             "meaning": "Health workers find and watch people who had close contact with the patient.",
             "color": amber, "r": 0.55, "share": 0.55},
            {"id": "watch", "label": "Public health watch area",
             "meaning": "Clinics are alerted. Residents are told what to watch for and when to seek care.",
             "color": violet, "r": 1, "share": 1},
        ]
    return title, note, zones


def classify(fields):
    typ = (fields.get("TYPE") or "").strip().lower()
    spreads = (fields.get("SPREADS_PERSON_TO_PERSON") or "").strip().lower()
    spreading = spreads in {"yes", "limited"}
    if typ.startswith("chem") or "nerve" in typ or "blister" in typ or typ == "cw":
        return "chembio", "chemical", spreading
    if typ.startswith("bio") or "toxin" in typ:
        return "chembio", "biological", spreading
    return "disease", "disease", spreading


def map_status(raw):
    s = (raw or "").strip().lower()
    if s in {"declared", "reported", "suspected"}:
        return s
    if "declar" in s:
        return "declared"
    if "suspect" in s:
        return "suspected"
    if any(w in s for w in ("report", "former", "histori", "ended", "developed", "held", "program")):
        return "reported"
    return None


def country_center(name):
    if name in COUNTRY_CENTERS:
        return COUNTRY_CENTERS[name]
    low = name.lower().strip()
    for k, v in COUNTRY_CENTERS.items():
        if k.lower() == low or low in k.lower() or k.lower() in low:
            return v
    return None


def parse_history(fields, notes, errors):
    rows = []
    raw = fields.get("HISTORY")
    if na(raw):
        errors.append("HISTORY is missing")
        return rows
    for parts in pipe_rows(raw):
        if len(parts) < 6:
            errors.append("HISTORY row does not have name|years|place|lat|lon|summary: " + "|".join(parts)[:80])
            continue
        name, years, place, lat_s, lon_s, summary = parts[:6]
        try:
            lat, lon = float(lat_s), float(lon_s)
        except ValueError:
            errors.append(f"HISTORY {name}: bad lat/lon")
            continue
        if not is_real_coord(lat, lon):
            notes.append(f"dropped HISTORY '{name}' at {place}: coordinates are {lat}, {lon} (not a real place)")
            continue
        rows.append({"name": name, "years": years, "place": place, "lat": lat, "lon": lon, "summary": summary})
    if not rows:
        errors.append("HISTORY has no rows with real coordinates")
    return rows


def parse_pin_list(text, kind, notes, errors):
    if na(text):
        return []
    out = []
    for parts in pipe_rows(text):
        if len(parts) < 6:
            errors.append(f"{kind} row is not name|years|place|lat|lon|summary: " + "|".join(parts)[:80])
            continue
        name, years, place, lat_s, lon_s, summary = parts[:6]
        if na(lat_s) or na(lon_s) or unpublished(lat_s) or unpublished(lon_s):
            notes.append(f"{kind} '{name}' is NOT_APPLICABLE; no map pin from this row")
            continue
        try:
            lat, lon = float(lat_s), float(lon_s)
        except ValueError:
            notes.append(f"dropped {kind} '{name}' at {place}: coordinates are {lat_s}, {lon_s} (not a real place)")
            continue
        if not is_real_coord(lat, lon):
            notes.append(f"dropped {kind} '{name}' at {place}: coordinates are {lat}, {lon} (not a real place)")
            continue
        out.append({"name": name, "years": years, "place": place, "lat": lat, "lon": lon, "summary": summary})
    return out


def parse_possession(text, notes, errors):
    if na(text):
        return []
    out = []
    for parts in pipe_rows(text):
        if len(parts) < 6:
            errors.append("PINS_POSSESSION row is not country|status|summary|as_of|source|url|ended: " + "|".join(parts)[:80])
            continue
        country, status_s, summary, as_of, source = parts[:5]
        url = parts[5] if len(parts) > 5 else ""
        ended = parts[6] if len(parts) > 6 else ""
        if na(country) or unpublished(country):
            continue
        if country.lower() in {"regulated toxin", "not a declared chemical weapon", "various"}:
            errors.append(f"PINS_POSSESSION is not a country: {country}")
            continue
        status = map_status(status_s)
        if not status:
            errors.append(f"PINS_POSSESSION {country}: status '{status_s}' is not declared/reported/suspected")
            continue
        coords = country_center(country)
        if not coords:
            errors.append(f"PINS_POSSESSION {country}: no country-center coordinates in the converter table")
            continue
        pin = {
            "country": country, "lat": coords[0], "lon": coords[1],
            "status": status, "summary": summary, "as_of": as_of, "source": source,
        }
        if ended and not na(ended):
            pin["destroyed"] = ended
        if url and url.startswith("http"):
            pin["_url"] = url
        out.append(pin)
    return out


def parse_sources(text, errors):
    rows = []
    if na(text):
        errors.append("SOURCES is missing")
        return rows
    for parts in pipe_rows(text):
        if len(parts) < 3:
            errors.append("SOURCES row is not title|org|url|accessed: " + "|".join(parts)[:80])
            continue
        title = parts[0]
        org = parts[1] if len(parts) > 1 else ""
        url = next((p for p in parts if p.startswith("http")), "")
        accessed = parts[-1] if re.fullmatch(r"\d{4}-\d{2}-\d{2}", parts[-1]) else ""
        if not url.startswith("https://"):
            errors.append(f"SOURCES '{title[:50]}' needs an https URL")
            continue
        if not accessed:
            accessed = "2026-11-29"
        rows.append({"title": title, "publisher": org, "url": url, "accessed": accessed})
    return rows


def parse_person_steps(fields, unit, errors):
    raw = fields.get("PERSON_STEPS")
    lines = [ln for ln in (raw or "").splitlines() if STEP_RE.match(ln.strip())]
    if len(lines) != 5:
        errors.append(f"PERSON_STEPS must have 5 steps, found {len(lines)}")
    steps = []
    prev_start = None
    for i, ln in enumerate(lines):
        bits = [b.strip() for b in STEP_RE.match(ln.strip()).group(1).split("|")]
        if len(bits) < 4:
            errors.append(f"PERSON_STEPS bad fields: {ln[:80]}")
            continue
        label, start_s, end_s, text = bits[0], bits[1], bits[2], bits[3]
        low_s = bits[4] if len(bits) > 4 else "NONE"
        high_s = bits[5] if len(bits) > 5 else "NONE"
        start, su = parse_time_token(start_s, unit)
        end, eu = parse_time_token(end_s, unit)
        low, lu = parse_time_token(low_s, unit)
        high, hu = parse_time_token(high_s, unit)
        if start is None:
            errors.append(f"PERSON_STEPS '{label}' has a bad start time '{start_s}'")
            continue
        start_days = to_days(start, su or unit)
        if prev_start is not None and start_days < prev_start - 1e-9:
            errors.append(f"PERSON_STEPS '{label}' starts earlier than the previous step")
        prev_start = start_days
        last = i == len(lines) - 1
        if last and (low is not None or high is not None):
            errors.append("PERSON_STEPS last step should have NONE/NONE untreated times")
        if not last and low is None and high is None:
            errors.append(f"PERSON_STEPS '{label}' needs untreated low/high (not NONE)")
        steps.append({
            "label": label, "start": start, "end": end,
            "start_unit": su or unit, "end_unit": eu or unit, "text": text,
            "low": low, "high": high, "remain_unit": lu or hu or unit,
            "start_days": start_days,
        })
    return steps


def parse_spread_steps(fields, unit, errors):
    raw = fields.get("SPREAD_STEPS")
    lines = [ln for ln in (raw or "").splitlines() if STEP_RE.match(ln.strip())]
    if len(lines) != 5:
        errors.append(f"SPREAD_STEPS must have 5 stages, found {len(lines)}")
    steps = []
    prev = None
    for ln in lines:
        bits = [b.strip() for b in STEP_RE.match(ln.strip()).group(1).split("|")]
        if len(bits) < 3:
            errors.append(f"SPREAD_STEPS bad fields: {ln[:80]}")
            continue
        label, time_s, caption = bits[0], bits[1], bits[2]
        val, u = parse_time_token(time_s, unit)
        if val is None:
            errors.append(f"SPREAD_STEPS '{label}' has a bad time '{time_s}'")
            continue
        days = to_days(val, u or unit)
        minutes = to_minutes(val, u or unit)
        if prev is not None and days < prev - 1e-12:
            errors.append(f"SPREAD_STEPS times are not in increasing order ({label})")
        prev = days
        if len(caption) > 320:
            cut = caption[:317]
            if " " in cut:
                cut = cut.rsplit(" ", 1)[0]
            caption = cut.rstrip(".,;:") + "\u2026"
        steps.append({"label": label, "days": days, "minutes": minutes, "caption": caption})
    return steps


def assign_cohorts(person, zones, timeline):
    eligible = [p for p in person if p.get("untreated_remaining")]
    if not eligible:
        return
    pidx = {p["id"]: i for i, p in enumerate(person)}
    zone_ids = [z["id"] for z in zones]
    starts = [(p["id"], p.get("_start_days", 0.0)) for p in eligible]

    def at_time(t):
        chosen = starts[0][0]
        for pid, st in starts:
            if st <= t + 1e-9:
                chosen = pid
        return chosen

    for i, step in enumerate(timeline):
        day = float(step["day"])
        if i == 0:
            pid = eligible[1]["id"] if len(eligible) > 1 else eligible[0]["id"]
            step["cohorts"] = {zone_ids[0]: pid}
            continue
        center = at_time(day)
        ci = pidx[center]
        behind = [p for p in eligible if pidx[p["id"]] < ci]
        mid = behind[-1]["id"] if behind else None
        early = None
        if len(behind) >= 2:
            early = behind[0]["id"]
        elif behind and mid != behind[0]["id"]:
            early = behind[0]["id"]
        if early is None and len(eligible) >= 3 and ci >= 2:
            early = eligible[0]["id"]
            mid = mid or eligible[1]["id"]
        cohorts = {zone_ids[0]: center}
        if mid and len(zone_ids) > 1:
            cohorts[zone_ids[1]] = mid
        if early and len(zone_ids) > 2 and early != mid:
            cohorts[zone_ids[2]] = early
        seq = [pidx[cohorts[z]] for z in zone_ids if z in cohorts]
        if seq != sorted(seq, reverse=True):
            pick = eligible[-len(zone_ids):] if len(eligible) >= len(zone_ids) else eligible
            cohorts = {}
            for zid, p in zip(zone_ids, reversed(pick)):
                cohorts[zid] = p["id"]
        step["cohorts"] = cohorts


def chemical_zone_sizes(n_zones, scales, n_steps):
    if not scales:
        scales = [1.0, 0.7, 0.4, 0.2, 0.05]
    while len(scales) < n_steps:
        scales.append(scales[-1] * 0.5)
    scales = scales[:n_steps]
    cleaned = [scales[0]]
    for s in scales[1:]:
        cleaned.append(min(s, cleaned[-1]))
    base = [float(z["r"]) for z in n_zones]
    out = []
    for s in cleaned:
        sizes = {z["id"]: round(max(0.0, min(1.0, base[i] * s)), 4) for i, z in enumerate(n_zones)}
        if not any(v > 0 for v in sizes.values()):
            sizes[n_zones[0]["id"]] = 0.05
        out.append(sizes)
    return out


def convert_item(iid, raw, fields, file_text, source_name):
    errors, notes = [], []
    flags = {"r0_below_one": False, "influenza_1918_cfr": False, "equal_cfr": False, "minutes_timeline": False}

    for k in REQUIRED:
        if k not in fields or fields[k] is None or str(fields[k]).strip() == "":
            errors.append(f"missing required field {k}")

    hard = HARD_SAFETY.search(safety_corpus(raw))
    if hard:
        errors.append(f"safety: out-of-scope wording in research text: {hard.group(0)!r}")

    unit = detect_unit(file_text, fields)
    mode, group, spreading = classify(fields)
    flags["minutes_timeline"] = unit == "minutes"

    person_raw = parse_person_steps(fields, unit, errors)
    spread_raw = parse_spread_steps(fields, unit, errors)
    history = parse_history(fields, notes, errors)
    origin = parse_pin_list(fields.get("PINS_ORIGIN"), "PINS_ORIGIN", notes, errors)
    developed = parse_pin_list(fields.get("PINS_DEVELOPED"), "PINS_DEVELOPED", notes, errors)
    possession = parse_possession(fields.get("PINS_POSSESSION"), notes, errors)
    sources = parse_sources(fields.get("SOURCES"), errors)
    if 0 < len(sources) < 5:
        errors.append(f"SOURCES: {len(sources)} (need 5 to 8)")
    elif len(sources) > 8:
        notes.append(f"SOURCES has {len(sources)} entries (research rule was 5-8); keeping all")

    if not origin and not developed and history:
        # Worldwide / 0,0 origin pins are dropped; use the first real history place.
        h0 = history[0]
        origin = [{
            "name": h0["name"],
            "years": h0["years"],
            "place": h0["place"],
            "lat": h0["lat"],
            "lon": h0["lon"],
            "summary": h0["summary"],
        }]
        notes.append(
            f"PINS_ORIGIN had no real coordinates; used history pin '{h0['name']}' at {h0['place']} as the origin pin"
        )
    if group == "chemical" and not developed:
        errors.append("chemical items need a PINS_DEVELOPED map pin")
    if not origin and not developed:
        errors.append("need PINS_ORIGIN or PINS_DEVELOPED")
    if spreading:
        for k in SPREAD_REQUIRED:
            if na(fields.get(k)):
                errors.append(f"missing spread-model field {k}")
    if errors:
        return None, errors, notes, flags

    zt_title, zt_note, zones = zone_templates(iid, group, spreading)
    used_ids = set()
    stages = []
    for i, ps in enumerate(person_raw):
        sid = slug(ps["label"], used_ids)
        when = format_when(ps["start"], ps["end"], ps["start_unit"], i == 0)
        if i == len(person_raw) - 1:
            zone = zones[-1]["id"]
        elif spreading:
            zone = zones[0]["id"] if i in (0, 2, 3) else (zones[1]["id"] if i == 1 else zones[-1]["id"])
        else:
            zone = zones[min(i, len(zones) - 1)]["id"]
        st = {
            "id": sid, "label": ps["label"], "when": when, "zone": zone,
            "text": ps["text"], "_start_days": ps["start_days"],
        }
        if spreading and i < len(person_raw) - 1:
            rem = format_remaining(ps["low"], ps["high"], ps["remain_unit"])
            if rem:
                st["untreated_remaining"] = rem
        stages.append(st)

    timeline = []
    for i, ss in enumerate(spread_raw):
        if unit == "minutes":
            label, day = timeline_label_and_value(ss["minutes"], "minutes")
        elif unit == "hours":
            label, day = timeline_label_and_value(ss["minutes"] / 60.0, "hours")
        else:
            value = ss["days"]
            if iid == "hiv" and value > MAX_DAY:
                notes.append(
                    f"HIV: clamped spread stage '{ss['label']}' from {value} days to {MAX_DAY}"
                )
                value = float(MAX_DAY)
            label, day = timeline_label_and_value(value, "days")
            if day > MAX_DAY:
                notes.append(f"clamped spread stage '{ss['label']}' from {ss['days']} days to {MAX_DAY}")
                day = float(MAX_DAY)
        timeline.append({
            "id": f"s{i+1}",
            "label": label,
            "day": day if day != int(day) else int(day),
            "caption": ss["caption"][:320],
            "_research_label": ss["label"],
            "_minutes": ss["minutes"],
        })

    if not spreading:
        scales = parse_scale_list(fields.get("NON_SPREADING_HAZARD_SCALE"))
        sizes = chemical_zone_sizes(zones, scales, len(timeline))
        for step, sz in zip(timeline, sizes):
            step["zones"] = sz

    if spreading:
        r0 = parse_number(fields.get("R0_TYPICAL"))
        r0_low = parse_number(fields.get("R0_LOW"))
        r0_high = parse_number(fields.get("R0_HIGH"))
        serial = parse_number(fields.get("SERIAL_INTERVAL_DAYS"))
        cfr_t = parse_number(fields.get("CFR_WITH_CARE"))
        cfr_u = parse_number(fields.get("CFR_WITHOUT_CARE"))
        start_iv = parse_number(fields.get("DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS"))
        red = parse_number(fields.get("INTERVENTION_R_REDUCTION_PERCENT"))
        ctrl = parse_number(fields.get("DAYS_TO_CONTROL_AFTER_INTERVENTIONS"))
        if r0 is None or serial is None or cfr_t is None or cfr_u is None:
            errors.append("spread model numbers could not be parsed")
            return None, errors, notes, flags
        if not (r0_low is None or r0_high is None or r0_low <= r0 <= r0_high):
            errors.append(f"R0_LOW <= R0_TYPICAL <= R0_HIGH does not hold ({r0_low}, {r0}, {r0_high})")
        C = growth_C(r0, serial)
        contacts, p = split_C(C)
        flags["r0_below_one"] = r0 < 1
        flags["equal_cfr"] = abs(cfr_t - cfr_u) < 1e-12
        flags["influenza_1918_cfr"] = iid == "influenza-1918"
        if flags["r0_below_one"]:
            notes.append(
                f"R0_TYPICAL={r0} < 1 so C={C:.5f} < 1: a decaying cluster that fades out on its own "
                "(contact-branching, not type=none)."
            )
        if flags["equal_cfr"]:
            notes.append(
                "CFR_WITH_CARE equals CFR_WITHOUT_CARE (no published untreated figure); "
                "both care options use the same rate, and the setting text is kept as a note."
            )
        if flags["influenza_1918_cfr"]:
            notes.append(
                "Influenza-1918 CFR is 0.10 per CDC (sourced; this is the upper-end estimate). Kept as researched."
            )
        iv = intervention_from_research(start_iv, red, ctrl)
        setting_t = (fields.get("CFR_WITH_CARE_SETTING") or "").strip()
        setting_u = (fields.get("CFR_WITHOUT_CARE_SETTING") or "").strip()
        r0_setting = (fields.get("R0_SETTING") or "").strip()
        treated_note = (
            f"Public-health measures lower C over time. Case fatality with care is {cfr_t:.4g} "
            f"({setting_t or 'published with-care figure'})."
        )
        untreated_note = (
            f"No control measures. Case fatality without care is {cfr_u:.4g} "
            f"({setting_u or 'published without-care figure'})."
        )
        if flags["equal_cfr"]:
            extra = " No published untreated figure; the same rate is used for both options."
            treated_note += extra
            untreated_note += extra
        if flags["influenza_1918_cfr"]:
            extra = " CDC 10 percent figure is an upper-end estimate."
            treated_note += extra
            untreated_note += extra
        outbreak = fields.get("LARGEST_OUTBREAK_NAME") or ""
        assumptions = [
            f"One illustrative case on Day 1 in an illustrative community of {POPULATION:,} people.",
            f"C is set from published R0 {r0:g} over a serial interval of {serial:g} days: "
            f"C = R0^(1/serial interval) = {C:.4f} (R0 setting: {r0_setting or 'as cited'}).",
            "Deaths = cumulative infections times the case-fatality rate. Real outbreaks depend on health systems, behaviour and how fast cases are found.",
            "The numbers show how the formula behaves. They are not a forecast for any real place.",
        ]
        if flags["r0_below_one"]:
            assumptions.append(
                "R0 is below 1, so C is below 1 and new infections shrink each day. "
                "This is a fading spillover cluster, not sustained growth."
            )
        if outbreak and not na(outbreak) and not unpublished(outbreak):
            assumptions.append(
                f"The researched largest named outbreak is {outbreak} "
                "(used to set context, not the illustrative counts)."
            )
        elif unpublished(outbreak) or unpublished(fields.get("LARGEST_OUTBREAK_CASES")):
            notes.append("LARGEST_OUTBREAK fields are NOT_PUBLISHED; omitted from the model text.")
        model_sources = []
        sms = fields.get("SPREAD_MODEL_SOURCES") or ""
        urls = re.findall(r"https://[^\s|]+", sms)
        by_url = {s["url"]: s for s in sources}
        for u in urls:
            if u in by_url:
                model_sources.append(by_url[u])
            else:
                model_sources.append({"title": "Spread-model source", "publisher": "", "url": u, "accessed": "2026-11-29"})
        if not model_sources:
            model_sources = sources[:3]
        model = {
            "type": "contact-branching",
            "label": "Illustrative estimate from a simple spread model, not a prediction",
            "formula": (
                "New infections on day d = C^d, with C = contacts_per_day x p "
                "(the contact spread formula). Control measures lower C over time, "
                "and each day's new infections are scaled by S / N, the share of the "
                "illustrative community not yet infected, so the total can never pass N."
            ),
            "contacts_per_day": contacts,
            "p": p,
            "population": POPULATION,
            "seed_cases": SEED_CASES,
            "care": {
                "treated": {"label": "With care and control measures", "cfr": cfr_t, "intervention": iv, "note": treated_note},
                "untreated": {"label": "Without care or control measures", "cfr": cfr_u, "intervention": None, "note": untreated_note},
            },
            "default_care": "treated",
            "assumptions": assumptions,
            "sources": model_sources,
            "rings": {
                "basis": "log-cumulative-infections",
                "floor": RING_FLOOR,
                "note": (
                    "Ring size comes from the spread model: the radius grows with the "
                    "logarithm of illustrative cumulative infections, scaled so the "
                    "largest stage in the selected scenario fills the rings. A log scale "
                    "keeps the early days visible next to later, much larger numbers. "
                    "Compare the counts, not ring sizes, between care options."
                ),
            },
            "cohorts": {
                "note": (
                    "Each ring is a group of people infected at a different time: the "
                    "center ring was infected first and is furthest along, the outer ring "
                    "most recently. Each label shows that group's illness stage and a rough "
                    "time to outcome if untreated, from published illness-course timing. "
                    "Illustrative education only."
                ),
                "treatment_note": (
                    "Treatment and control measures greatly improve the course of the "
                    "outbreak and, where a lower fatality rate is published, survival."
                ),
                "treatment_short": "Care and control measures improve survival.",
            },
        }
    else:
        hz = (fields.get("NON_SPREADING_HAZARD_SCALE") or "").strip()
        note = (
            f"{fields.get('NAME') or iid} does not spread from person to person, so the "
            "contact spread formula gives C = 0: no one catches it from another person. "
            "The simulator does not estimate casualties. The rings show only how the "
            "response and hazard area are organized over time."
        )
        if hz and not na(hz):
            short = re.split(r"Scale relative", hz, flags=re.I)[0].strip()
            if short:
                note += " " + short
        model = {"type": "none", "C": 0, "label": "Does not spread person to person (C = 0)", "note": note}
        if unit == "minutes":
            notes.append(
                "Chemical timeline is in minutes. timeline_unit is 'minute', timeline.day "
                "stores whole minutes, and stage labels are Minute/Hour/Day N. Person-step "
                "'when' stays in minutes."
            )


    pin_sources = []
    seen_url = set()

    def add_pin_source(title, publisher, url, accessed="2026-11-29"):
        if url and url.startswith("https://") and url not in seen_url:
            seen_url.add(url)
            pin_sources.append({"title": title, "publisher": publisher, "url": url, "accessed": accessed})

    for pinv in possession:
        url = pinv.pop("_url", "")
        add_pin_source(pinv.get("source") or "Possession source", pinv.get("source") or "", url)
    for s in sources:
        blob = ((s.get("publisher") or "") + " " + (s.get("title") or "")).lower()
        if any(w in blob for w in ("opcw", "arms control", "nti", "crs")):
            add_pin_source(s["title"], s["publisher"], s["url"], s["accessed"])
    if not pin_sources:
        pin_sources = sources[:2]

    as_of = possession[0].get("as_of") if possession else "Nov 2026"
    pins = {
        "note": (
            "Country-level pins only, placed at the country's center. They do not show "
            "any site. Status: declared = officially acknowledged by the country; "
            "reported = documented by governments, the UN or researchers; "
            "suspected = publicly assessed but not officially confirmed."
        ),
        "as_of": as_of or "Nov 2026",
        "origin": origin,
        "possession": possession,
        "sources": pin_sources,
    }
    if developed:
        pins["developed"] = developed

    if spreading:
        tl_title, tl_extent = "Spread over time", "regional"
        tl_note = (
            "Illustrative, not to scale. Rings show how a response area broadly widens "
            "over time, based on a simple spread model. Counts come from that model and "
            "are not a prediction."
        )
        hist_title, stages_title = "Historical outbreaks", "One person's course"
    else:
        tl_title, tl_extent = "Response over time", "local"
        tl_note = (
            "Illustrative, not to scale. This agent does not spread person to person. "
            "The rings show how the hazard and response area change over time. "
            "Not based on any release size or weather."
        )
        hist_title, stages_title = "Historical incidents", "One exposed person's course"

    item = {
        "schema_version": SCHEMA_VERSION,
        "id": iid,
        "mode": mode,
        "group": group,
        "name": fields["NAME"].strip(),
        "class": fields["CLASS_LINE"].strip(),
        "agent": fields["AGENT"].strip(),
        "color": COLORS.get(iid, "#64748b"),
        "facts": fact_rows(fields.get("FACTS")),
        "overview": fields["OVERVIEW"].strip(),
        "affects": fields["WHAT_IT_DOES_IN_THE_BODY"].strip(),
        "symptoms": bullet_lines(fields.get("SYMPTOMS")),
        "transmission": bullet_lines(fields.get("HOW_IT_SPREADS")),
        "treatment": bullet_lines(fields.get("TREATMENT")),
        "protective": bullet_lines(fields.get("PROTECTIVE_ACTIONS")),
        "zones_title": zt_title,
        "zones_note": zt_note,
        "zones": zones,
        "stages_title": stages_title,
        "stages": stages,
        "history_title": hist_title,
        "history": history,
        "sources": sources,
        "last_reviewed": "2026-11-29",
        "timeline_title": tl_title,
        "timeline_extent": tl_extent,
        "timeline_note": tl_note,
        "timeline": timeline,
        "model": model,
        "pins": pins,
    }
    if unit == "minutes":
        item["timeline_unit"] = "minute"
    elif unit == "hours":
        item["timeline_unit"] = "hour"

    if spreading:
        assign_cohorts(stages, zones, timeline)
        est = estimates_for(item)
        if est:
            for step, e in zip(item["timeline"], est):
                step["estimate"] = e
        for key in model["care"]:
            fr = ring_fracs(item, key)
            if fr != sorted(fr):
                errors.append(f"{key}: model rings shrink across stages {fr}")
            if abs(fr[-1] - 1.0) > 1e-6:
                errors.append(f"{key}: last ring fraction is {fr[-1]}, expected 1")
            if fr[0] > 0 and fr[-1] / fr[0] < 2:
                errors.append(
                    f"{key}: rings grow {fr[-1]/fr[0]:.2f}x (need at least 2x). "
                    f"fractions={['%.3f' % x for x in fr]}"
                )

    def walk_sanitize(obj, path=""):
        if isinstance(obj, dict):
            for k, v in list(obj.items()):
                if k in ("url", "file") or k.startswith("_"):
                    continue
                if isinstance(v, str):
                    obj[k] = sanitize_display(v, notes, f"{path}.{k}" if path else k)
                else:
                    walk_sanitize(v, f"{path}.{k}" if path else k)
        elif isinstance(obj, list):
            for i, v in enumerate(obj):
                if isinstance(v, str):
                    obj[i] = sanitize_display(v, notes, f"{path}[{i}]")
                else:
                    walk_sanitize(v, f"{path}[{i}]")

    walk_sanitize(item)

    def strip_helper(obj):
        if isinstance(obj, dict):
            for k in [k for k in obj if k.startswith("_")]:
                obj.pop(k)
            for v in obj.values():
                strip_helper(v)
        elif isinstance(obj, list):
            for v in obj:
                strip_helper(v)

    strip_helper(item)

    for text in display_walk(item):
        m = CATALOG_FORBIDDEN.search(text)
        if m:
            errors.append(f"catalog-forbidden wording after sanitize: {m.group(0)!r} in {text[:120]!r}")
        if re.search(r"https?://|www\.", text):
            errors.append(f"URL leaked into display text: {text[:120]!r}")

    if errors:
        return None, errors, notes, flags
    return item, errors, notes, flags


def catalog_entry(item):
    return {
        "id": item["id"], "mode": item["mode"], "group": item["group"],
        "name": item["name"], "class": item["class"], "file": f"items/{item['id']}.json",
    }


def collect_files(paths):
    out = []
    for pth in paths:
        if pth.is_dir():
            out.extend(sorted(pth.glob("*.txt")))
        elif pth.is_file():
            out.append(pth)
        else:
            raise SystemExit(f"not found: {pth}")
    return out


def load_manifest(path):
    if not path:
        return None
    return json.loads(path.read_text())


def convert_paths(paths, out_dir, manifest, accepted_only):
    files = collect_files(paths)
    if manifest and (accepted_only or manifest.get("accepted_files")):
        by_name = {f.name: f for f in files}
        ordered = []
        for name in manifest.get("accepted_files", []):
            name = Path(name).name
            if name in by_name:
                ordered.append(by_name[name])
        if accepted_only:
            files = ordered
        else:
            extra = [f for f in files if f not in ordered]
            files = ordered + extra

    merged = {}
    report_lines = [
        "Global Status research converter report",
        "======================================",
        "",
        "Spread model: C = R0_TYPICAL ** (1 / SERIAL_INTERVAL_DAYS),",
        "matching new infections on day d = C^d in hazard-sim.js.",
        "R0 < 1 is kept as contact-branching with C < 1 (decaying cluster).",
        "",
    ]

    if not files:
        report_lines.append("No input files.")
        (out_dir / "report.txt").write_text("\n".join(report_lines) + "\n")
        print("\n".join(report_lines))
        return 1

    for f in files:
        text = f.read_text(encoding="utf-8")
        items = split_items(text)
        report_lines.append(f"Read {f} ({len(items)} item blocks)")
        for iid, raw, fields in items:
            merged[iid] = (iid, raw, fields, text, f.name)

    if manifest and accepted_only and manifest.get("accepted_ids"):
        allowed = set(manifest["accepted_ids"])
        for i in [k for k in merged if k not in allowed]:
            report_lines.append(f"  skip {i}: not in manifest accepted_ids")
            merged.pop(i)

    out_items = out_dir / "items"
    out_items.mkdir(parents=True, exist_ok=True)
    passed, failed, flag_summary = [], [], []

    for iid, (iid, raw, fields, file_text, src_name) in merged.items():
        item, errors, notes, flags = convert_item(iid, raw, fields, file_text, src_name)
        report_lines.append("")
        report_lines.append(f"== {iid}  (from {src_name}) ==")
        if flags.get("r0_below_one"):
            flag_summary.append(iid)
        if item is None:
            report_lines.append("FAIL")
            for e in errors:
                report_lines.append(f"  - {e}")
            for n in notes:
                report_lines.append(f"  note: {n}")
            failed.append((iid, errors))
            continue
        path = out_items / f"{iid}.json"
        path.write_text(json.dumps(item, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        report_lines.append("PASS")
        report_lines.append(f"  wrote {path}")
        report_lines.append(f"  mode={item['mode']} group={item['group']} type={item['model']['type']}")
        if item["model"]["type"] == "contact-branching":
            C = item["model"]["contacts_per_day"] * item["model"]["p"]
            report_lines.append(
                f"  C={C:.5f} (contacts_per_day={item['model']['contacts_per_day']:g}, "
                f"p={item['model']['p']:.6g})"
            )
            for ck, cv in item["model"]["care"].items():
                report_lines.append(f"  care.{ck}: cfr={cv['cfr']}, intervention={cv.get('intervention')}")
        else:
            report_lines.append("  C=0, no casualty fields")
        report_lines.append(
            f"  person steps={len(item['stages'])} spread stages={len(item['timeline'])} "
            f"sources={len(item['sources'])} history={len(item['history'])}"
        )
        for n in notes:
            report_lines.append(f"  note: {n}")
        passed.append(item)

    fragment = {
        "schema_version": 1,
        "disclaimer": (
            "Illustrative simulation, not a prediction. Public-education information "
            "from CDC, WHO and OPCW. Not a forecast, not a planning tool, and not medical advice. "
            "In a real emergency, follow local officials."
        ),
        "items": [catalog_entry(it) for it in passed],
    }
    (out_dir / "catalog-fragment.json").write_text(
        json.dumps(fragment, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    report_lines += [
        "",
        "Summary",
        "-------",
        f"PASS: {len(passed)}  FAIL: {len(failed)}",
        "Passed: " + (", ".join(it["id"] for it in passed) if passed else "(none)"),
        "Failed: " + (", ".join(i for i, _ in failed) if failed else "(none)"),
        "",
        "R0 < 1 representation",
        "Items with R0_TYPICAL below 1 are converted as contact-branching with C < 1. "
        "New infections on day d = C^d shrink each day, so the cluster fades out. "
        "This is the realistic choice (outbreaks fade out on their own, no sustained growth). "
        "type=none is reserved for agents that do not spread person to person.",
        ("R0<1 items: " + ", ".join(flag_summary)) if flag_summary else "No R0<1 items in this run.",
        "",
        "Minute-scale chemical timelines",
        "Items with times in minutes set timeline_unit to 'minute' and store whole "
        "minutes in timeline.day, with Minute/Hour/Day stage labels. Day-scale items "
        "omit timeline_unit (default day) so existing catalog items stay unchanged. "
        "hazard-sim.js and test_sim_catalog.py read timeline_unit. type=none items "
        "do not run the daily infection recurrence.",
        "",
        "How to apply an accepted item later (do not do this until Will says build):",
        "  1. Copy converted/items/<id>.json to globalstatus/sims/items/<id>.json",
        "  2. python3 scripts/sims/sim_model.py --write globalstatus/sims/items/<id>.json",
        "  3. Add the catalog-fragment entry to globalstatus/sims/catalog.json",
        "  4. Bump catalog.json version and CATALOG_URL in hazard-sim.js",
        "  5. python3 -m unittest scripts/sims/test_sim_catalog.py",
    ]
    report_text = "\n".join(report_lines) + "\n"
    (out_dir / "report.txt").write_text(report_text, encoding="utf-8")
    print(report_text)
    return 0 if not failed else 1


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("inputs", nargs="+", help="Research text files or a directory of them")
    ap.add_argument("--out", required=True, help="Output directory (items/, catalog-fragment.json, report.txt)")
    ap.add_argument(
        "--accepted-only",
        metavar="MANIFEST",
        help="Only convert files/ids listed as accepted in this manifest JSON",
    )
    args = ap.parse_args(argv)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest(Path(args.accepted_only)) if args.accepted_only else None
    paths = [Path(x) for x in args.inputs]
    return convert_paths(paths, out_dir, manifest, accepted_only=bool(args.accepted_only))


if __name__ == "__main__":
    sys.exit(main())
