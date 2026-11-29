#!/usr/bin/env python3
"""Validate a fill-in-format research file (or a directory of them).

Splits items on "ID:" blocks so files that use a bare "=====" divider (instead
of "===== SECTION n =====") still work. Run:

    python3 scripts/sims/research_validate.py path/to/section-09.txt
    python3 scripts/sims/research_validate.py path/to/research-dir
"""
import re
import sys
from pathlib import Path

REQ = [
    "ID", "NAME", "TYPE", "SPREADS_PERSON_TO_PERSON", "AGENT", "CLASS_LINE",
    "FACTS", "OVERVIEW", "WHAT_IT_DOES_IN_THE_BODY", "SYMPTOMS", "HOW_IT_SPREADS",
    "TREATMENT", "PROTECTIVE_ACTIONS", "PERSON_STEPS", "SPREAD_STEPS",
    "HISTORY", "PINS_ORIGIN", "PINS_DEVELOPED", "PINS_POSSESSION", "SOURCES",
]
SM = [
    "R0_LOW", "R0_TYPICAL", "R0_HIGH", "R0_SETTING", "SERIAL_INTERVAL_DAYS",
    "CONTAGIOUS_FROM", "INFECTIOUS_PERIOD_DAYS", "CFR_WITH_CARE",
    "CFR_WITH_CARE_SETTING", "CFR_WITHOUT_CARE", "CFR_WITHOUT_CARE_SETTING",
    "DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS", "INTERVENTION_R_REDUCTION_PERCENT",
    "DAYS_TO_CONTROL_AFTER_INTERVENTIONS", "LARGEST_OUTBREAK_NAME",
    "LARGEST_OUTBREAK_CASES", "LARGEST_OUTBREAK_DEATHS",
    "LARGEST_OUTBREAK_DURATION_DAYS", "SPREAD_MODEL_SOURCES",
]
BAD = re.compile(
    r"ld\s?50|lethal dose|infectious dose|synthes|cultur(?:e|ing)|weaponi[sz]|dissemina",
    re.I,
)
FIELD = re.compile(r"^(?P<key>[A-Z][A-Z0-9_]+):\s?(?P<val>.*)$")
STEP = re.compile(r"^\d+\.\s*(.*)$")
TIME = re.compile(
    r"^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(min|mins|minutes|h|hr|hrs|hours|d|day|days)?\s*$",
    re.I,
)


def parse_fields(text):
    fields, current, buf = {}, None, []
    for line in text.splitlines():
        m = FIELD.match(line)
        if m:
            if current is not None:
                fields[current] = "\n".join(buf).strip()
            current, buf = m.group("key"), [m.group("val")]
        elif current is not None:
            buf.append(line)
    if current is not None:
        fields[current] = "\n".join(buf).strip()
    return fields


def split_items(text):
    parts = re.split(r"(?m)^ID:\s*", text)
    items = []
    for part in parts[1:]:
        raw = re.split(r"(?m)^===== END", "ID: " + part)[0]
        fields = parse_fields(raw)
        iid = (fields.get("ID") or part.split("\n", 1)[0]).strip()
        if iid:
            items.append((iid, raw, fields))
    return items


def block(fields, key):
    v = fields.get(key)
    return v.strip() if v else None


def na(v):
    return v is None or v.strip().upper() in ("", "NOT_APPLICABLE", "N/A", "NONE", "NA")


def validate_item(iid, raw, fields):
    print("==", iid, block(fields, "SPREADS_PERSON_TO_PERSON"))
    miss = [k for k in REQ if na(block(fields, k)) and k not in ("PINS_DEVELOPED", "PINS_POSSESSION")]
    # Developed/possession may be NOT_APPLICABLE
    for k in ("PINS_DEVELOPED", "PINS_POSSESSION"):
        if k not in fields:
            miss.append(k)
    spread = (block(fields, "SPREADS_PERSON_TO_PERSON") or "") in ("yes", "limited")
    if spread:
        miss += [k for k in SM if na(block(fields, k))]
    print(" missing:", miss)
    ps = [l for l in (block(fields, "PERSON_STEPS") or "").split("\n") if STEP.match(l.strip())]
    ss = [l for l in (block(fields, "SPREAD_STEPS") or "").split("\n") if STEP.match(l.strip())]
    print(" person steps", len(ps), "spread steps", len(ss))
    if len(ps) != 5:
        print("  expected 5 person steps")
    if len(ss) != 5:
        print("  expected 5 spread steps")
    for l in ps:
        f = [x.strip() for x in STEP.match(l.strip()).group(1).split("|")]
        if len(f) != 6:
            print("  person step bad fields:", l[:70])
    if spread:
        nn = [l for l in ps if l.split("|")[-1].strip() == "NONE" and l.split("|")[-2].strip() == "NONE"]
        print("  steps with no untreated times:", len(nn), "of", len(ps), "(only last allowed)")
    days = []
    for l in ss:
        f = [x.strip() for x in STEP.match(l.strip()).group(1).split("|")]
        if len(f) != 3:
            print("  spread step bad:", l[:80])
            continue
        if len(f[2]) > 320:
            print("  caption >320:", f[0], len(f[2]))
        tm = TIME.match(f[1])
        if not tm:
            print("  spread step bad time:", l[:80])
        else:
            days.append(float(tm.group(1)))
    if days != sorted(days):
        print("  spread times not increasing", days)
    for k in [
        "CFR_WITH_CARE", "CFR_WITHOUT_CARE", "R0_LOW", "R0_TYPICAL", "R0_HIGH",
        "SERIAL_INTERVAL_DAYS", "INTERVENTION_R_REDUCTION_PERCENT",
        "DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS", "DAYS_TO_CONTROL_AFTER_INTERVENTIONS",
        "INFECTIOUS_PERIOD_DAYS",
    ]:
        v = block(fields, k)
        if v is not None and not na(v) and not re.fullmatch(r"[\d.]+", v.split("\n")[0].strip()):
            print("  non-number", k, "=", v[:50])
    for l in (block(fields, "HISTORY") or "").split("\n"):
        if not l.strip() or l.lower().startswith("note:"):
            continue
        if l.strip().upper() == "NOT_APPLICABLE":
            continue
        if l.count("|") != 6:
            print("  history fields", l.count("|") + 1, ":", l[:60])
        else:
            f = [x.strip() for x in l.split("|")]
            try:
                lat, lon = float(f[3]), float(f[4])
                if abs(lat) < 1e-9 and abs(lon) < 1e-9:
                    print("  history 0,0 coords:", f[0])
            except ValueError:
                print("  history lat/lon bad:", f[0])
            if len(f) > 6 and not f[6].startswith("http"):
                print("  history no url:", f[0])
    for k in ["PINS_ORIGIN", "PINS_DEVELOPED"]:
        print(" ", k, (block(fields, k) or "")[:60].replace("\n", " "))
    pos = [l for l in (block(fields, "PINS_POSSESSION") or "").split("\n") if l.strip()]
    print("  possession lines", len(pos), (pos[0][:70] if pos else ""))
    for l in pos:
        if l.strip() != "NOT_APPLICABLE" and l.count("|") != 6:
            print("   possession fields bad:", l[:70])
    so = [l for l in (block(fields, "SOURCES") or "").split("\n") if l.strip()]
    nu = [l[:50] for l in so if "http" not in l]
    print("  sources", len(so), "no url:", nu)
    if so and not (5 <= len(so) <= 8):
        print("  sources count outside 5-8")
    for m in BAD.finditer(raw):
        start = max(0, m.start() - 30)
        end = min(len(raw), m.end() + 30)
        print("  SAFETY word:", m.group(0), "in", repr(raw[start:end].replace("\n", " ")))


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    paths = []
    for a in argv[1:]:
        p = Path(a)
        if p.is_dir():
            paths.extend(sorted(p.glob("*.txt")))
        elif p.is_file():
            paths.append(p)
        else:
            print("not found:", p)
            return 2
    for p in paths:
        print("====", p)
        text = p.read_text(encoding="utf-8")
        items = split_items(text)
        if not items:
            print(" no ID: blocks found")
            continue
        for iid, raw, fields in items:
            validate_item(iid, raw, fields)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
