#!/usr/bin/env python3
"""Build the static CRIME category data files served by Global Status.

Outputs (committed, small, pre-processed):
  globalstatus/layers-data/crime/us-crime.json        FBI CDE estimated crimes by state
  globalstatus/layers-data/crime/homicide.json        UNODC intentional homicide rates
  globalstatus/layers-data/crime/organized-crime.json GI-TOC Global Organized Crime Index 2025
  globalstatus/layers-data/crime/piracy.json          NGA ASAM anti-shipping incidents

Raw downloads are read from --src (never committed). Usage:
  python3 scripts/crime/build_crime_layers.py --src /workspace/crime-src
"""
import argparse, csv, datetime, glob, gzip, json, os, re
import openpyxl

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "globalstatus", "layers-data", "crime")

ISO = {
 "Afghanistan": "AFG", "Albania": "ALB", "Algeria": "DZA", "Andorra": "AND", "Angola": "AGO",
 "Antigua and Barbuda": "ATG", "Argentina": "ARG", "Armenia": "ARM", "Australia": "AUS", "Austria": "AUT",
 "Azerbaijan": "AZE", "Bahamas": "BHS", "Bahrain": "BHR", "Bangladesh": "BGD", "Barbados": "BRB",
 "Belarus": "BLR", "Belgium": "BEL", "Belize": "BLZ", "Benin": "BEN", "Bhutan": "BTN",
 "Bolivia": "BOL", "Bolivia (Plurinational State of)": "BOL", "Bosnia and Herzegovina": "BIH",
 "Botswana": "BWA", "Brazil": "BRA", "Brunei": "BRN", "Brunei Darussalam": "BRN", "Bulgaria": "BGR",
 "Burkina Faso": "BFA", "Burundi": "BDI", "Cabo Verde": "CPV", "Cambodia": "KHM", "Cameroon": "CMR",
 "Canada": "CAN", "Central African Republic": "CAF", "Chad": "TCD", "Chile": "CHL", "China": "CHN",
 "Colombia": "COL", "Comoros": "COM", "Congo, Dem. Rep.": "COD", "Congo, Rep.": "COG",
 "Costa Rica": "CRI", "Croatia": "HRV", "Cuba": "CUB", "Cyprus": "CYP", "Czech Republic": "CZE",
 "Czechia": "CZE", "Côte d'Ivoire": "CIV", "Denmark": "DNK", "Djibouti": "DJI", "Dominica": "DMA",
 "Dominican Republic": "DOM", "Ecuador": "ECU", "Egypt": "EGY", "El Salvador": "SLV",
 "Equatorial Guinea": "GNQ", "Eritrea": "ERI", "Estonia": "EST", "eSwatini": "SWZ", "Eswatini": "SWZ",
 "Ethiopia": "ETH", "Fiji": "FJI", "Finland": "FIN", "France": "FRA", "Gabon": "GAB", "Gambia": "GMB",
 "Georgia": "GEO", "Germany": "DEU", "Ghana": "GHA", "Greece": "GRC", "Grenada": "GRD",
 "Guatemala": "GTM", "Guinea": "GIN", "Guinea-Bissau": "GNB", "Guyana": "GUY", "Haiti": "HTI",
 "Honduras": "HND", "Hungary": "HUN", "Iceland": "ISL", "India": "IND", "Indonesia": "IDN",
 "Iran": "IRN", "Iran (Islamic Republic of)": "IRN", "Iraq": "IRQ", "Ireland": "IRL", "Israel": "ISR",
 "Italy": "ITA", "Jamaica": "JAM", "Japan": "JPN", "Jordan": "JOR", "Kazakhstan": "KAZ", "Kenya": "KEN",
 "Kiribati": "KIR", "Korea, DPR": "PRK", "Korea, Rep.": "KOR", "Republic of Korea": "KOR",
 "Kosovo under UNSCR 1244": "KOS", "Kuwait": "KWT", "Kyrgyzstan": "KGZ", "Laos": "LAO", "Latvia": "LVA",
 "Lebanon": "LBN", "Lesotho": "LSO", "Liberia": "LBR", "Libya": "LBY", "Liechtenstein": "LIE",
 "Lithuania": "LTU", "Luxembourg": "LUX", "Madagascar": "MDG", "Malawi": "MWI", "Malaysia": "MYS",
 "Maldives": "MDV", "Mali": "MLI", "Malta": "MLT", "Marshall Islands": "MHL", "Mauritania": "MRT",
 "Mauritius": "MUS", "Mexico": "MEX", "Micronesia (Federated States of)": "FSM", "Moldova": "MDA",
 "Republic of Moldova": "MDA", "Monaco": "MCO", "Mongolia": "MNG", "Montenegro": "MNE", "Morocco": "MAR",
 "Mozambique": "MOZ", "Myanmar": "MMR", "Namibia": "NAM", "Nauru": "NRU", "Nepal": "NPL",
 "Netherlands": "NLD", "Netherlands (Kingdom of the)": "NLD", "New Zealand": "NZL", "Nicaragua": "NIC",
 "Niger": "NER", "Nigeria": "NGA", "North Macedonia": "MKD", "Norway": "NOR", "Oman": "OMN",
 "Pakistan": "PAK", "Palau": "PLW", "Panama": "PAN", "Papua New Guinea": "PNG", "Paraguay": "PRY",
 "Peru": "PER", "Philippines": "PHL", "Poland": "POL", "Portugal": "PRT", "Qatar": "QAT",
 "Romania": "ROU", "Russia": "RUS", "Russian Federation": "RUS", "Rwanda": "RWA",
 "Saint Kitts and Nevis": "KNA", "St. Kitts and Nevis": "KNA", "Saint Lucia": "LCA", "St. Lucia": "LCA",
 "Saint Vincent and the Grenadines": "VCT", "St. Vincent and the Grenadines": "VCT", "Samoa": "WSM",
 "San Marino": "SMR", "Sao Tome and Principe": "STP", "Saudi Arabia": "SAU", "Senegal": "SEN",
 "Serbia": "SRB", "Seychelles": "SYC", "Sierra Leone": "SLE", "Singapore": "SGP", "Slovakia": "SVK",
 "Slovenia": "SVN", "Solomon Islands": "SLB", "Somalia": "SOM", "South Africa": "ZAF",
 "South Sudan": "SDS", "Spain": "ESP", "Sri Lanka": "LKA", "Sudan": "SDN", "Suriname": "SUR",
 "Sweden": "SWE", "Switzerland": "CHE", "Syria": "SYR", "Syrian Arab Republic": "SYR",
 "Tajikistan": "TJK", "Tanzania": "TZA", "United Republic of Tanzania": "TZA", "Thailand": "THA",
 "Timor-Leste": "TLS", "Togo": "TGO", "Tonga": "TON", "Trinidad and Tobago": "TTO", "Tunisia": "TUN",
 "Turkey": "TUR", "Türkiye": "TUR", "Turkmenistan": "TKM", "Tuvalu": "TUV", "Uganda": "UGA",
 "Ukraine": "UKR", "United Arab Emirates": "ARE", "United Kingdom": "GBR",
 "United Kingdom (England and Wales)": "GBR", "United States": "USA",
 "United States of America": "USA", "Uruguay": "URY", "Uzbekistan": "UZB", "Vanuatu": "VUT",
 "Venezuela": "VEN", "Venezuela (Bolivarian Republic of)": "VEN", "Vietnam": "VNM", "Viet Nam": "VNM",
 "Yemen": "YEM", "Zambia": "ZMB", "Zimbabwe": "ZWE",
}

DISPLAY = {"COD": "DR Congo", "COG": "Congo", "KOR": "South Korea", "PRK": "North Korea", "KOS": "Kosovo",
           "MDA": "Moldova", "TZA": "Tanzania", "BOL": "Bolivia", "VEN": "Venezuela", "IRN": "Iran",
           "RUS": "Russia", "SYR": "Syria", "VNM": "Vietnam", "LAO": "Laos", "BRN": "Brunei",
           "FSM": "Micronesia", "GBR": "United Kingdom", "USA": "United States", "TUR": "Turkey",
           "CIV": "Côte d'Ivoire"}


def _gz_write(path, raw):
    with gzip.GzipFile(path, "wb", compresslevel=9, mtime=0) as f:
        f.write(raw)
    print(f"{os.path.basename(path)}: {len(raw)/1024:.1f} KB raw, {os.path.getsize(path)/1024:.1f} KB gz")


def write_gz(name, obj):
    _gz_write(os.path.join(OUT, name), json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def write(name, obj):
    path = os.path.join(OUT, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    raw = os.path.getsize(path)
    gz = len(gzip.compress(open(path, "rb").read(), 9))
    print(f"{name}: {raw/1024:.1f} KB, gzip {gz/1024:.1f} KB")


def r1(x, n=1):
    return None if x is None else round(float(x), n)


def build_us(src):
    wb = openpyxl.load_workbook(os.path.join(src, "fbi_est.xlsx"), read_only=True, data_only=True)
    rows = list(wb.worksheets[0].iter_rows(values_only=True))
    hdr = list(rows[0])
    ix = {h: i for i, h in enumerate(hdr)}
    year = max(r[0] for r in rows[1:] if isinstance(r[0], int))
    states, national = {}, None
    notes = {}
    for r in rows[1:]:
        if r[0] != year:
            continue
        rec = {k: r[ix[k]] for k in ("population", "violent_crime", "homicide", "rape_revised", "robbery",
                                     "aggravated_assault", "property_crime", "burglary", "larceny",
                                     "motor_vehicle_theft")}
        if r[ix["state_abbr"]] is None:
            national = rec
            continue
        ab = r[ix["state_abbr"]]
        name = re.sub(r"\d+$", "", str(r[ix["state_name"]])).strip()
        rec["name"] = name
        if r[ix["caveats"]]:
            notes[ab] = str(r[ix["caveats"]]).strip()
        states[ab] = rec
    write("us-crime.json", {
        "year": year,
        "source": "FBI Crime Data Explorer, estimated crimes (Summary Reporting System), public domain",
        "national": national, "states": states, "notes": notes,
    })
    print("  states", len(states), "year", year, "notes", notes)


def build_homicide(src):
    rows = list(csv.reader(open(os.path.join(src, "unodc_hom.csv"), encoding="utf-8-sig")))
    hdr = rows[0]
    years = hdr[6:]
    out, skipped = {}, []
    for r in rows[1:]:
        name = r[0].strip()
        iso = ISO.get(name)
        if not iso:
            skipped.append(name)
            continue
        latest = None
        for i in range(len(hdr) - 1, 5, -1):
            v = r[i].strip()
            if v:
                latest = (int(hdr[i]), float(v))
                break
        if not latest:
            continue
        out[iso] = {"name": DISPLAY.get(iso, name), "rate": r1(latest[1], 2), "year": latest[0]}
    write("homicide.json", {
        "source": "UNODC, victims of intentional homicide, rate per 100,000 population",
        "countries": out,
    })
    from collections import Counter
    print("  countries", len(out), "years", sorted(Counter(v["year"] for v in out.values()).items()), "skipped", skipped)


def build_oc(src):
    wb = openpyxl.load_workbook(os.path.join(src, "global_oc_index.xlsx"), read_only=True, data_only=True)
    rows = list(wb["2025_dataset"].iter_rows(values_only=True))
    hdr = [str(h).strip().replace(",", "") for h in rows[0]]
    ix = {h: i for i, h in enumerate(hdr)}
    markets = ["Human trafficking", "Human smuggling", "Extortion and protection racketeering", "Arms trafficking",
               "Trade in counterfeit goods", "Illicit trade in excisable goods", "Flora crimes", "Fauna crimes",
               "Non-renewable resource crimes", "Heroin trade", "Cocaine trade", "Cannabis trade",
               "Synthetic drug trade", "Cyber-dependent crimes", "Financial crimes"]
    actors = ["Mafia-style groups", "Criminal networks", "State-embedded actors", "Foreign actors", "Private sector actors"]
    out, skipped = {}, []
    for r in rows[1:]:
        if not r[ix["Country"]]:
            continue
        name = str(r[ix["Country"]]).strip()
        iso = ISO.get(name)
        if not iso:
            skipped.append(name)
            continue
        m = sorted(((mk, r[ix[mk]]) for mk in markets if isinstance(r[ix[mk]], (int, float))), key=lambda x: -x[1])[:3]
        a = sorted(((ak, r[ix[ak]]) for ak in actors if isinstance(r[ix[ak]], (int, float))), key=lambda x: -x[1])[:2]
        out[iso] = {
            "name": DISPLAY.get(iso, name),
            "criminality": r1(r[ix["Criminality avg."]]), "markets": r1(r[ix["Criminal markets avg."]]),
            "actors": r1(r[ix["Criminal actors avg."]]), "resilience": r1(r[ix["Resilience avg."]]),
            "topMarkets": [[k, r1(v)] for k, v in m], "topActors": [[k, r1(v)] for k, v in a],
        }
    vals = sorted(v["criminality"] for v in out.values())
    rank = {}
    for iso, v in out.items():
        v["rank"] = 1 + sum(1 for x in vals if x > v["criminality"])
    write("organized-crime.json", {
        "year": 2025, "count": len(out),
        "source": "Global Organized Crime Index 2025, Global Initiative Against Transnational Organized Crime (GI-TOC)",
        "countries": out,
    })
    print("  countries", len(out), "skipped", skipped)


TYPES = {9: "Attempted boarding", 7: "Hijacking", 4: "Kidnapping", 10: "Mothership activity",
         2: "Naval engagement", 6: "Other", 1: "Pirate assault", 3: "Suspicious approach", 5: "Unknown"}
VICTIMS = {1: "Anchored ship", 2: "Barge", 3: "Cargo ship", 4: "Fishing vessel", 5: "Merchant vessel",
           6: "Offshore vessel", 7: "Passenger ship", 8: "Sailing vessel", 9: "Tanker", 10: "Tugboat",
           11: "Vessel", 12: "Unknown", 13: "Other"}


def clean(s, n=300):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    if len(s) > n:
        cut = s[:n].rsplit(" ", 1)[0]
        s = cut + "…"
    return s


def build_piracy(src):
    feats = []
    for f in sorted(glob.glob(os.path.join(src, "asam_*.geojson"))):
        feats += json.load(open(f)).get("features", [])
    items = []
    for f in feats:
        g = f.get("geometry")
        p = f["properties"]
        if not g or p.get("dateofocc") is None:
            continue
        lon, lat = g["coordinates"][:2]
        d = datetime.datetime.fromtimestamp(p["dateofocc"] / 1000, datetime.timezone.utc).strftime("%Y-%m-%d")
        vessel = clean(p.get("victim_d"), 80)
        if vessel.isupper():
            vessel = vessel.title()
        items.append([round(lat, 3), round(lon, 3), d, TYPES.get(p.get("hostilitytype_l"), "Unknown"),
                      VICTIMS.get(p.get("victim_l"), ""), vessel,
                      clean(p.get("description"), 360), p.get("reference") or ""])
    items.sort(key=lambda x: x[2])
    # Two files: the pin file (small) draws the map; descriptions load in the background
    # and are only needed when a card opens. Rows line up by index.
    types = sorted({x[3] for x in items})
    vessels = sorted({x[4] for x in items})
    pins = [[x[0], x[1], x[2], types.index(x[3]), vessels.index(x[4]), x[5], x[7]] for x in items]
    write_gz("piracy.json.gz", {
        "source": "NGA Anti-Shipping Activity Messages (ASAM) archive, public domain",
        "through": "2024-06-30", "first": items[0][2], "last": items[-1][2],
        "fields": ["lat", "lon", "date", "type", "vesselType", "vessel", "reference"],
        "types": types, "vesselTypes": vessels,
        "items": pins,
    })
    write_gz("piracy-details.json.gz", [x[6] for x in items])
    print("  incidents", len(items), items[0][2], items[-1][2])


def build_small_shapes(src):
    """Outlines for the small countries missing from geo/countries.geojson (Natural Earth 50m, public domain)."""
    from shapely.geometry import shape, mapping
    have = {f["properties"]["iso"] for f in json.load(open(os.path.join(ROOT, "globalstatus", "geo", "countries.geojson")))["features"]}
    want = set()
    for n in ("organized-crime.json", "homicide.json"):
        want |= set(json.load(open(os.path.join(OUT, n)))["countries"])
    missing = sorted(want - have)
    ne = json.load(open(os.path.join(src, "ne50.geojson")))
    idx = {}
    for f in ne["features"]:
        p = f["properties"]
        for k in ("ISO_A3", "ADM0_A3", "ISO_A3_EH"):
            v = p.get(k)
            if v and v != "-99":
                idx.setdefault(v, f)
    out, none = {}, []
    for iso in missing:
        f = idx.get(iso)
        if not f:
            none.append(iso)
            continue
        g = shape(f["geometry"]).simplify(0.02, preserve_topology=True)
        m = mapping(g)
        polys = m["coordinates"] if m["type"] == "MultiPolygon" else [m["coordinates"]]
        rings = []
        for poly in polys:
            for ring in poly[:1]:  # outer rings only
                rings.append([[round(x, 3), round(y, 3)] for x, y in ring])
        c = g.representative_point()
        out[iso] = {"c": [round(c.x, 3), round(c.y, 3)], "rings": rings}
    write("small-countries.json", {"source": "Natural Earth 1:50m admin 0 (public domain), simplified", "countries": out})
    print("  small", len(out), "none", none)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="/workspace/crime-src")
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    build_us(a.src)
    build_homicide(a.src)
    build_oc(a.src)
    build_piracy(a.src)
    build_small_shapes(a.src)
