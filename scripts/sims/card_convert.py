"""Turn short card-field research text into Nuke Simulator card JSON.

The site never loads this file. It writes a report and JSON under --out.
It does not write into globalstatus/ unless you pass --apply after reading
the report.

Research phrases for ORIGIN_YEAR_MEANS are mapped onto the five year_basis
tokens the catalog already uses. That map does not change a year or a place.
A status near-miss such as "Retired 1998" becomes "Out of service 1998".
No other wording is rewritten. Rows that fail a check are left out.
"""
import argparse
import json
import re
from datetime import datetime
from pathlib import Path

FIELD_RE = re.compile(r"^([A-Z][A-Z0-9_]*):\s*(.*)$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
FORBIDDEN = re.compile(
    r"\bfission\b|\bfusion\b|\bimplosion\b|gun-type|\blithium\b|\bdeuterium\b|"
    r"\buranium\b|\bplutonium\b|\btamper\b|physics package|"
    r"how to (build|make|obtain)|synthes|weaponi[sz]|vaults?\b|\bbunker\b|"
    r"transport route|dissemina|\bLD50\b|\bdoses?\b|\benrichment\b|\bpit\b|\bcore\b",
    re.I,
)
DAYS_WORD = re.compile(r"\bdays\b", re.I)
BARE_PLACES = {
    "united states", "europe", "asia", "africa", "russia", "china", "france",
    "united kingdom", "soviet union", "india", "pakistan", "north korea",
}
# Mechanical phrase map only. The year number stays whatever the file says.
YEAR_BASIS = {
    "first_tested": "first_tested",
    "first_fielded": "first_fielded",
    "first_produced": "first_produced",
    "designed": "designed",
    "illustrative": "illustrative",
    "first deployment": "first_fielded",
    "first deployments": "first_fielded",
    "initial deployment": "first_fielded",
    "entered the inventory": "first_fielded",
    "entered service": "first_fielded",
    "entered the u.s. nuclear stockpile": "first_fielded",
    "asmp operational on the mirage ivp": "first_fielded",
    "first test launch": "first_tested",
    "date of the announced test": "first_tested",
    "year of the pokhran-ii tests": "first_tested",
    "year of the announced chagai-i test": "first_tested",
    "not_applicable (hypothetical)": "illustrative",
}
FILL_IDS = {
    "w78", "w88", "b83", "topol", "r12", "df4", "df5", "tn8081",
    "nk-2006", "nk-2009", "nk-2013", "nk-2017", "india-largest", "pakistan-largest",
    "crude-terrorist", "improvised-heu",
}
ALIASES = {"india-largest": "india", "pakistan-largest": "pakistan"}
LIVERMORE_NOTE = (
    "The Livermore laboratory pin was removed. It marked a laboratory, "
    "and the card file has no other design place from a named public source."
)


def parse_blocks(text):
    blocks = []
    current = None
    field = None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or set(line) <= {"="} or line.startswith("ALL-IN-ONE"):
            field = None
            continue
        match = FIELD_RE.match(line)
        if match and match.group(1) == "ID":
            current = {"ID": match.group(2).strip()}
            blocks.append(current)
            field = "ID"
            continue
        if current is None or not match and field is None:
            continue
        if match:
            field = match.group(1)
            current.setdefault(field, [])
            if match.group(2).strip():
                current[field].append(match.group(2).strip())
            continue
        current.setdefault(field, [])
        current[field].append(line)
    return blocks


def scalar(block, key):
    rows = block.get(key) or []
    return " ".join(rows).strip()


def safety_hit(text):
    if not text:
        return None
    found = FORBIDDEN.search(text)
    if found:
        return found.group(0)
    found = DAYS_WORD.search(text)
    if found:
        return found.group(0)
    return None


def parse_accessed(value):
    cleaned = re.sub(r"(?i)^accessed\s+", "", value.strip())
    if not DATE_RE.match(cleaned):
        return None
    try:
        datetime.strptime(cleaned, "%Y-%m-%d")
    except ValueError:
        return None
    return cleaned


def clean_url(url):
    url = url.strip()
    base, _, query = url.partition("?")
    if not query:
        return url
    kept = []
    dropped = False
    for part in query.split("&"):
        key = part.split("=", 1)[0].lower()
        if key.startswith("utm_") or key in {"fbclid", "gclid"}:
            dropped = True
            continue
        kept.append(part)
    if not dropped:
        return url
    return base if not kept else base + "?" + "&".join(kept)


def homepage(url):
    path = re.sub(r"^https://[^/]+", "", url.split("?", 1)[0])
    return path in ("", "/")


def parse_coord(value):
    if not value or "NOT_" in value.upper():
        return None
    try:
        number = float(value)
    except ValueError:
        return None
    return number


def good_place(place, lat, lon):
    if not place or not place.strip():
        return "missing place"
    if place.strip().lower() in BARE_PLACES:
        return "place is a country or continent, not a site"
    if lat is None or lon is None:
        return "no real coordinates"
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return "coordinates out of range"
    if lat == 0 and lon == 0:
        return "coordinates are 0,0"
    return None


def status_from_line(raw):
    text = " ".join(raw.split())
    note = None
    retired = re.fullmatch(r"Retired (\d{4})", text, re.I)
    if retired:
        text = "Out of service " + retired.group(1)
        note = "mechanical status: %r -> %s" % (raw.strip(), text)
    if text == "Still in service":
        return "in_service", "Still in service", None, note
    out = re.fullmatch(r"Out of service (\d{4})", text)
    if out:
        return "retired", text, int(out.group(1)), note
    if text == "Test only":
        return "test_only", "Test only", None, note
    used = re.fullmatch(r"Used (\d{4}), out of service (\d{4})", text)
    if used:
        return "retired", text, int(used.group(2)), note
    if text == "Never fielded":
        return "designed_not_deployed", "Never fielded", None, note
    if text == "Hypothetical scenario":
        return "illustrative", "Hypothetical scenario", None, note
    return None


def parse_sources(lines):
    sources = []
    problems = []
    for line in lines:
        parts = [part.strip() for part in line.split("|")]
        if len(parts) != 4:
            problems.append("source is not title | publisher | url | date: " + line[:80])
            continue
        title, publisher, url, accessed = parts
        url = clean_url(url)
        accessed = parse_accessed(accessed)
        if not title or not publisher:
            problems.append("source is missing a title or publisher")
            continue
        if not url.startswith("https://"):
            problems.append("source URL is not https: " + url[:80])
            continue
        if homepage(url):
            problems.append("source URL is only a home page: " + url)
            continue
        if not accessed:
            problems.append("source accessed date is missing or not a real date: " + title)
            continue
        hit = safety_hit(title + "\n" + publisher)
        if hit:
            problems.append("source text failed the safety scan (%s): %s" % (hit, title))
            continue
        sources.append({
            "title": title,
            "publisher": publisher,
            "url": url,
            "accessed": accessed,
        })
    return sources, problems


def parse_history(lines):
    rows = []
    skipped = []
    for line in lines:
        if line.upper().startswith("NOT_") or line.upper().startswith("NONE"):
            skipped.append((line[:60], "no place row"))
            continue
        parts = [part.strip() for part in line.split("|")]
        if len(parts) < 6:
            skipped.append((line[:60], "history row has fewer than 6 fields"))
            continue
        name, years, place, lat_s, lon_s, summary = parts[:6]
        lat = parse_coord(lat_s)
        lon = parse_coord(lon_s)
        problem = good_place(place, lat, lon)
        if problem:
            skipped.append((name or place or line[:40], problem))
            continue
        blob = "\n".join([name, years, place, summary])
        hit = safety_hit(blob)
        if hit:
            skipped.append((name or place, "safety scan (%s)" % hit))
            continue
        rows.append({
            "name": name,
            "years": years,
            "place": place,
            "lat": lat,
            "lon": lon,
            "summary": summary,
        })
    return rows, skipped


def accident_fields(parts):
    """Two layouts are in the file. Both keep the written summary as-is."""
    url = parts[-1].strip() if parts and parts[-1].strip().startswith("https://") else ""
    coords = []
    for index in range(len(parts) - 1):
        lat = parse_coord(parts[index])
        lon = parse_coord(parts[index + 1])
        if lat is None or lon is None:
            continue
        if "." not in parts[index] or "." not in parts[index + 1]:
            continue
        coords.append(index)
    if not coords:
        return None, "no real coordinates"
    lat_at = coords[0]
    if lat_at == 2 and len(parts) >= 6:
        return {
            "years": parts[0],
            "place": parts[1],
            "lat": parse_coord(parts[2]),
            "lon": parse_coord(parts[3]),
            "name": parts[4],
            "summary": parts[5],
            "url": url,
        }, None
    if lat_at == 3 and len(parts) >= 6 and url:
        return {
            "name": parts[0],
            "years": parts[1],
            "place": parts[2],
            "lat": parse_coord(parts[3]),
            "lon": parse_coord(parts[4]),
            "summary": parts[-2],
            "url": url,
        }, None
    return None, "row layout is not one of the two accident layouts"


def match_source(url, sources):
    target = clean_url(url).rstrip("/")
    for source in sources:
        have = source["url"].rstrip("/")
        if target == have or target.startswith(have):
            return source
    return None


def parse_accidents(block):
    kept = []
    skipped = []
    sources, source_problems = parse_sources(block.get("SOURCES") or [])
    list_id = block.get("ID", "")
    for line in block.get("ACCIDENTS") or []:
        if line.upper().startswith("NONE"):
            continue
        parts = [part.strip() for part in line.split("|")]
        label = parts[0][:80] if parts else line[:80]
        parsed, problem = accident_fields(parts)
        if problem:
            skipped.append({"list_id": list_id, "label": label, "reason": problem})
            continue
        place_problem = good_place(parsed["place"], parsed["lat"], parsed["lon"])
        if place_problem:
            skipped.append({"list_id": list_id, "label": label, "reason": place_problem})
            continue
        source = match_source(parsed["url"], sources) if parsed["url"] else None
        if not parsed["url"] or not parsed["url"].startswith("https://") or homepage(parsed["url"]):
            skipped.append({"list_id": list_id, "label": label, "reason": "source URL is missing, not https, or only a home page"})
            continue
        if source is None:
            skipped.append({"list_id": list_id, "label": label, "reason": "no named source in the block matches this URL"})
            continue
        row_source = {
            "title": source["title"],
            "publisher": source["publisher"],
            "url": clean_url(parsed["url"]),
            "accessed": source["accessed"],
        }
        blob = "\n".join([
            parsed["name"], parsed["years"], parsed["place"], parsed["summary"],
            row_source["title"], row_source["publisher"],
        ])
        hit = safety_hit(blob)
        if hit:
            skipped.append({"list_id": list_id, "label": label, "reason": "safety scan (%s)" % hit})
            continue
        if not parsed["summary"].strip():
            skipped.append({"list_id": list_id, "label": label, "reason": "summary is empty"})
            continue
        kept.append({
            "name": parsed["name"],
            "years": parsed["years"],
            "place": parsed["place"],
            "lat": parsed["lat"],
            "lon": parsed["lon"],
            "summary": parsed["summary"],
            "source": row_source,
            "list_id": list_id,
        })
    for problem in source_problems:
        skipped.append({"list_id": list_id, "label": "(source list)", "reason": problem})
    return kept, skipped


def convert_block(block, today):
    item_id = block.get("ID", "")
    notes = []
    origin = scalar(block, "ORIGIN_COUNTRY")
    year_text = scalar(block, "ORIGIN_YEAR")
    means = scalar(block, "ORIGIN_YEAR_MEANS")
    status_line = scalar(block, "STATUS_LINE")
    subtitle = scalar(block, "CARD_SUBTITLE")
    details = scalar(block, "DETAILS")
    note = scalar(block, "NOTE")
    reasons = []
    if origin.upper().startswith("NOT_"):
        reasons.append("origin country is not published")
    if not re.fullmatch(r"\d{4}", year_text or ""):
        reasons.append("origin year is not a 4-digit year")
    basis = YEAR_BASIS.get((means or "").strip().lower())
    if not basis:
        reasons.append("origin-year meaning is not a known basis: %s" % (means or "(missing)"))
    status = status_from_line(status_line) if status_line else None
    if status is None:
        reasons.append("status line is not an allowed phrase: %s" % (status_line or "(missing)"))
    else:
        _status, _label, _until, status_note = status
        if status_note:
            notes.append(status_note)
    sources, source_problems = parse_sources(block.get("SOURCES") or [])
    reasons.extend(source_problems)
    if len(sources) < 2 and not source_problems:
        reasons.append("fewer than 2 sources")
    history, history_skipped = parse_history(block.get("HISTORY") or [])
    if len(history) < 3:
        why = "; ".join("%s (%s)" % pair for pair in history_skipped) or "no history rows"
        reasons.append("fewer than 3 history rows with real coordinates: " + why)
    shown = "\n".join([
        subtitle, details, origin, status_line,
        *[piece for row in history for piece in (row["name"], row["years"], row["place"], row["summary"])],
        *[piece for source in sources for piece in (source["title"], source["publisher"])],
    ])
    hit = safety_hit(shown)
    if hit:
        reasons.append("safety scan failed on the card text (%s)" % hit)
    if note and safety_hit(note):
        notes.append("NOTE left off the card because it failed the safety scan")
        note = ""
    if reasons:
        return None, reasons, notes
    _status, label, until, _status_note = status
    card = {
        "class": subtitle,
        "origin_country": origin,
        "year": int(year_text),
        "year_basis": basis,
        "status": _status,
        "in_service_until": until,
        "status_label": label,
        "discovering_country": origin,
        "discovery_year": int(year_text),
        "details": details,
        "history": history,
        "sources": sources,
        "last_reviewed": today,
        "details_pending": False,
    }
    if note:
        card["notes"] = note
    if means.strip().lower() not in {
        "first_tested", "first_fielded", "first_produced", "designed", "illustrative",
    }:
        notes.append("mechanical year basis: %r -> %s" % (means.strip(), basis))
    return card, [], notes


def convert_text(text, today):
    cards = {}
    accidents = []
    rejected = []
    accident_skipped = []
    mechanical = []
    for block in parse_blocks(text):
        item_id = block.get("ID", "")
        if item_id.startswith("K"):
            kept, skipped = parse_accidents(block)
            accidents.extend(kept)
            accident_skipped.extend(skipped)
            continue
        card, reasons, notes = convert_block(block, today)
        mechanical.extend("%s: %s" % (item_id, note) for note in notes)
        if reasons:
            rejected.append({"id": item_id, "reasons": reasons})
            continue
        cards[item_id] = card
    return {
        "cards": cards,
        "accidents": accidents,
        "rejected": rejected,
        "accident_skipped": accident_skipped,
        "mechanical": mechanical,
    }


def report_text(result):
    lines = ["Card convert report", ""]
    lines.append("Converted: %d" % len(result["cards"]))
    for item_id in result["cards"]:
        lines.append("  converted " + item_id)
    lines.append("")
    lines.append("Rejected: %d" % len(result["rejected"]))
    for row in result["rejected"]:
        lines.append("  rejected " + row["id"])
        for reason in row["reasons"]:
            lines.append("    - " + reason)
    lines.append("")
    lines.append("Accident rows kept: %d" % len(result["accidents"]))
    for row in result["accidents"]:
        lines.append("  kept %s | %s | %s" % (row["list_id"], row["years"], row["place"]))
    lines.append("")
    lines.append("Accident rows skipped: %d" % len(result["accident_skipped"]))
    for row in result["accident_skipped"]:
        lines.append("  skipped %s | %s | %s" % (row["list_id"], row["label"], row["reason"]))
    lines.append("")
    lines.append("Mechanical fixes:")
    if not result["mechanical"]:
        lines.append("  (none)")
    for note in result["mechanical"]:
        lines.append("  " + note)
    lines.append("")
    return "\n".join(lines)


def write_out(result, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    payload = {
        "cards": result["cards"],
        "accidents": result["accidents"],
        "rejected": result["rejected"],
        "accident_skipped": result["accident_skipped"],
        "mechanical": result["mechanical"],
    }
    (out / "cards.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n")
    (out / "report.txt").write_text(report_text(result))


def apply_cards(catalog, result, today, version):
    by_id = {item["id"]: item for item in catalog["items"]}
    filled = []
    for research_id, card in result["cards"].items():
        if research_id not in FILL_IDS:
            continue
        live_id = ALIASES.get(research_id, research_id)
        item = by_id[live_id]
        name = item["name"]
        yields = {key: item[key] for key in ("yield_amount", "yield_unit", "yield_label")}
        pins = item.get("related_nuclear_pins")
        item.clear()
        item["id"] = live_id
        item["name"] = name
        item["class"] = card["class"]
        item["origin_country"] = card["origin_country"]
        item["year"] = card["year"]
        item["year_basis"] = card["year_basis"]
        item["status"] = card["status"]
        item["in_service_until"] = card["in_service_until"]
        item["status_label"] = card["status_label"]
        item["yield_amount"] = yields["yield_amount"]
        item["yield_unit"] = yields["yield_unit"]
        item["yield_label"] = yields["yield_label"]
        item["discovering_country"] = card["discovering_country"]
        item["discovery_year"] = card["discovery_year"]
        item["details"] = card["details"]
        item["history"] = card["history"]
        item["sources"] = card["sources"]
        item["last_reviewed"] = card["last_reviewed"]
        item["details_pending"] = False
        if pins:
            item["related_nuclear_pins"] = pins
        if card.get("notes"):
            item["notes"] = card["notes"]
        filled.append(live_id)
    for weapon_id in ("w80", "w87"):
        item = by_id[weapon_id]
        history = []
        for row in item.get("history") or []:
            blob = (row.get("name") or "") + " " + (row.get("place") or "")
            if "livermore" in blob.lower():
                continue
            history.append(row)
        item["history"] = history
        item["notes"] = LIVERMORE_NOTE
        item["last_reviewed"] = today
    public_accidents = []
    for row in result["accidents"]:
        public_accidents.append({
            "name": row["name"],
            "years": row["years"],
            "place": row["place"],
            "lat": row["lat"],
            "lon": row["lon"],
            "summary": row["summary"],
            "source": row["source"],
        })
    catalog["accidents"] = public_accidents
    catalog["version"] = version
    return filled


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("source", nargs="?")
    parser.add_argument("--out")
    parser.add_argument("--today", required=True)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--catalog")
    parser.add_argument("--version")
    args = parser.parse_args(argv)
    datetime.strptime(args.today, "%Y-%m-%d")
    if args.apply:
        out = Path(args.out)
        payload = json.loads((out / "cards.json").read_text())
        catalog_path = Path(args.catalog)
        catalog = json.loads(catalog_path.read_text())
        apply_cards(catalog, payload, args.today, args.version)
        catalog_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
        return 0
    text = Path(args.source).read_text()
    result = convert_text(text, args.today)
    write_out(result, args.out)
    print(report_text(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
