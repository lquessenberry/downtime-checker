#!/usr/bin/env python3
"""Seed JSON for gs_wiring: everything the app runs on that is not yet in Drupal.

Reads the app (read-only) and Lee's own sources, writes gs_wiring/seed/*.json:
endpoints, jobs, streams, playlists, basemaps, feature flags, UI strings, grid
targets, resources (textweb), feeds, licenses and topics.

Run from the repo root:  python3 cms/scripts/build_wiring_seed.py
Inputs (never written to):
  globalstatus/** and the grid-scanner lists (*.txt) in this checkout;
  poll-cache.php from origin/stage/globalstatus when it is not in this checkout;
  $TEXTWEB (default /workspace/textweb) for Lee's textweb catalog (skipped if absent).
"""
import json
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GS = ROOT / "globalstatus"
OUT = ROOT / "cms" / "web" / "modules" / "custom" / "gs_wiring" / "seed"
CORE_SEED = ROOT / "cms" / "web" / "modules" / "custom" / "gs_core" / "seed"
TEXTWEB = Path(os.environ.get("TEXTWEB", "/workspace/textweb"))


def read(rel):
    p = ROOT / rel
    if p.exists():
        return p.read_text(encoding="utf-8")
    for ref in ("origin/stage/globalstatus", "origin/feat/frankenphp-live-poller"):
        r = subprocess.run(["git", "-C", str(ROOT), "show", "%s:%s" % (ref, rel)], capture_output=True, text=True)
        if r.returncode == 0:
            return r.stdout
    return ""


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s).lower()).strip("-")[:120] or "x"


def write(name, items):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_text(json.dumps({"items": items}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(items)


core_sources = {s["id"]: s for s in json.loads((CORE_SEED / "sources.json").read_text())["items"]}
core_providers = {p["id"]: p for p in json.loads((CORE_SEED / "providers.json").read_text())["items"]}
prov_by_label = {p["label"].lower(): p["id"] for p in core_providers.values()}


def provider(*labels):
    for l in labels:
        if l and l.lower() in prov_by_label:
            return prov_by_label[l.lower()]
    return ""


# ---------------------------------------------------------------- jobs
cache_php = read("globalstatus/poll-cache.php")
ttl_block = re.search(r"function gsa_source_base_ttl.*?array\((.*?)\);", cache_php, re.S)
ttls = re.findall(r"'([a-z0-9-]+)'\s*=>\s*(\d+)", ttl_block.group(1)) if ttl_block else []
MIN_15 = {"mil", "jamming"}
# Lee, 30 Nov 2026: aircraft every 3 min, adsb.lol at most 480 requests a UTC day.
MIN_3 = {"aircraft"}
CADENCE = {"aircraft": 180}
BUDGET = {"aircraft": 480, "mil": 500}
jobs = []
for name, ttl in ttls:
    src = "poll-" + name if "poll-" + name in core_sources else ""
    jobs.append({"id": "poll-" + name, "label": "Poller: " + name, "kind": "poller", "runs_on": "stage_poller",
                 "cadence": CADENCE.get(name, int(ttl)), "min_cadence": 900 if name in MIN_15 else (180 if name in MIN_3 else 300),
                 "budget": BUDGET.get(name), "schedule": "", "snapshot": "data/%s.json" % name,
                 "source": src, "enabled": True,
                 "notes": ("Every 3 min (Lee, 30 Nov 2026); the poller caps adsb.lol at 480 requests per UTC day (GSA_ADSB_DAILY_BUDGET). " if name in MIN_3 else "") + "Base TTL from gsa_source_base_ttl() in globalstatus/poll-cache.php" + ("." if name in MIN_3 else " (poller branch).")})
jobs.append({"id": "poll-runner", "label": "Poll runner (cron tick)", "kind": "runner", "runs_on": "prod_cron",
             "cadence": 300, "min_cadence": 300, "budget": None, "schedule": "*/5 * * * *", "snapshot": "",
             "source": "", "enabled": True,
             "notes": "globalstatus/poll-runner.php: runs every due poller job; FrankenPHP worker on staging, cron on GoDaddy."})
for wf in sorted((ROOT / ".github" / "workflows").glob("*.yml")):
    text = wf.read_text(encoding="utf-8")
    for cron in re.findall(r'cron:\s*"([^"]+)"', text):
        jobs.append({"id": "gha-%s-%s" % (wf.stem, slug(cron)), "label": "GitHub Actions: %s (%s)" % (wf.stem, cron),
                     "kind": "github_action", "runs_on": "github", "cadence": None, "min_cadence": 300,
                     "budget": None, "schedule": cron, "snapshot": "", "source": "", "enabled": True,
                     "notes": "Read-only record of .github/workflows/%s. Change the schedule in the workflow file (needs a token with workflow scope)." % wf.name})
for jid, label, sched, notes in [
        ("cms-cron", "CMS cron (analytics purge, CRM retention)", "", "Drupal cron: purges analytics older than 400 days and CRM records past retention."),
        ("cms-export", "CMS static export (gs:export)", "on save, debounced 30 s", "Writes /api/v1 hashed files; also drush gs:export."),
        ("cms-backup", "CMS backup (gs-backup)", "first boot of a new image", "sqlite3 .backup to /data/backups, keeps 7.")]:
    jobs.append({"id": jid, "label": label, "kind": "cms", "runs_on": "cms", "cadence": None, "min_cadence": 300,
                 "budget": None, "schedule": sched, "snapshot": "", "source": "", "enabled": True, "notes": notes})

# ---------------------------------------------------------------- endpoints
router = read("globalstatus/router.php")
paths = sorted(set(re.findall(r"'(/api/[a-zA-Z0-9_./-]+)'", router)))
job_names = {n for n, _ in ttls}
ALIAS = {"internet-outages": "ioda", "internet-probes": "ripe", "faa-tfr": "tfr", "flight-delays": "delays",
         "air-quality": "airquality"}
endpoints = []
for p in paths:
    name = p[len("/api/"):].rstrip("/")
    base = name.replace(".json", "")
    job = ALIAS.get(base, base)
    if base in ("community/ingest",):
        kind, method = "write", "POST"
    elif base in ("scan", "stop", "scan-state"):
        kind, method = "control", "GET"
    elif base in ("manifest", "poll-status"):
        kind, method = "status", "GET"
    elif base.startswith("live-cams"):
        kind, method = "proxy", "GET"
    elif job in job_names:
        kind, method = "snapshot", "GET"
    else:
        kind, method = "static", "GET"
    endpoints.append({"id": "api-" + slug(name), "label": p, "path": p, "method": method, "kind": kind,
                      "job": ("poll-" + job) if job in job_names else "", "public": kind != "write",
                      "cache": 60 if kind in ("snapshot", "status") else (3600 if kind == "static" else 0),
                      "notes": "Route in globalstatus/router.php."})
for p, kind, notes in [("/api/v1/app-config.json", "cms_export", "CMS: entry point of the static export (60 s cache)."),
                       ("/api/v1/manifest.json", "cms_export", "CMS: file list with xxh128 hashes."),
                       ("/jsonapi", "cms_api", "CMS: read-only JSON:API (GS bundles only).")]:
    endpoints.append({"id": "cms-" + slug(p), "label": p, "path": p, "method": "GET", "kind": kind, "job": "",
                      "public": True, "cache": 60, "notes": notes})

# ---------------------------------------------------------------- streams + playlists
streams = []
st = json.loads(read("globalstatus/api/streams.json") or "{}")
for s in st.get("points", []):
    if s.get("lat") is None:
        continue
    streams.append({"id": "openmhz-" + slug(s["id"]), "label": s["name"][:250], "kind": "scanner_system",
                    "url": s.get("url") or "https://openmhz.com/system/" + s["id"],
                    "wkt": "POINT (%s %s)" % (s["lon"], s["lat"]),
                    "place": ", ".join(x for x in (s.get("city") or s.get("county"), s.get("state")) if x)[:250],
                    "bands": [], "provider": provider("OpenMHz", "openmhz.com"),
                    "notes": (s.get("description") or "")[:500]})
ws = json.loads(read("globalstatus/api/websdr.json") or "{}")
for s in ws.get("stations", []):
    if s.get("lat") is None:
        continue
    streams.append({"id": "websdr-" + slug(s["url"]), "label": s["name"][:250], "kind": "websdr", "url": s["url"],
                    "wkt": "POINT (%s %s)" % (s["lon"], s["lat"]), "place": (s.get("qth") or "")[:250],
                    "bands": [b[:250] for b in s.get("bands", [])][:20], "provider": provider("websdr.org", "WebSDR"),
                    "notes": ""})
playlists = []
am = json.loads(read("globalstatus/api/amfm.json") or "{}")
seen = set()
for pl in am.get("places", []):
    pid = "amfm-" + slug("%s-%s" % (pl.get("city"), pl.get("country")))
    if pid in seen:
        pid += "-%d" % len(seen)
    seen.add(pid)
    playlists.append({"id": pid, "label": "%s, %s" % (pl.get("city"), pl.get("country")), "kind": "am_fm",
                      "wkt": "POINT (%s %s)" % (pl["lon"], pl["lat"]), "country": pl.get("country") or "",
                      "stations": ["%s | %s" % (x.get("name", "")[:200], x.get("band") or "?") for x in pl.get("stations", [])][:200]})

# ---------------------------------------------------------------- basemaps
cesium = read("globalstatus/cesium.js")
consts = dict(re.findall(r'const ([A-Z_]+) = "([^"]+)";', cesium))
block = re.search(r"const BASEMAPS = \{(.*?)\n\};", cesium, re.S)
basemaps = []
LIC = {"osm": "odbl-1-0", "streets": "esri-terms", "satellite": "esri-terms", "sentinel": "cc-by-nc-sa-4-0",
       "marble": "nasa-open-data", "night": "nasa-open-data", "natural": "public-domain", "plain": ""}
if block:
    entries = re.findall(r"\n  ([a-z]+): \{(.*?)(?:\n  \}|\s\})", block.group(1), re.S)
    for i, (key, body) in enumerate(entries):
        kind = re.search(r'kind: "([a-z]+)"', body).group(1)
        url = re.search(r'url: [`"]([^`"]+)[`"]', body)
        url = url.group(1) if url else ""
        for c, v in consts.items():
            url = url.replace("${%s}" % c, v)
        credit = re.search(r'credit: ([A-Z_]+|"[^"]*")', body)
        credit = (consts.get(credit.group(1), credit.group(1)).strip('"')) if credit else ""
        lvl = re.search(r"maximumLevel: (\d+)", body)
        basemaps.append({"id": "basemap-" + key, "key": key, "label": key.capitalize(), "kind": kind, "url": url,
                         "credit": credit, "max_level": int(lvl.group(1)) if lvl else None, "license": LIC.get(key, ""),
                         "default": key == "streets", "weight": i,
                         "notes": "EOX Sentinel-2 cloudless is CC BY-NC-SA: not for paid tiers or ads." if key == "sentinel" else ""})
basemaps.append({"id": "basemap-terrain", "key": "terrain", "label": "Terrain (Esri World Elevation 3D)", "kind": "arcgis",
                 "url": consts.get("TERRAIN_URL", ""), "credit": consts.get("ESRI_CREDIT", "Esri"), "max_level": None,
                 "license": "esri-terms", "default": True, "weight": 99, "notes": "Terrain provider, not an imagery choice."})

# ---------------------------------------------------------------- feature flags
flags = [
    ("cms-catalogs", "App reads catalogs from the CMS export", True, "stage_only", "gs-cms-loader on stage/globalstatus; ?cms=0 turns it off per visit."),
    ("gating-enforced", "Freemium gating enforced", False, "app", "When on, layers above the visitor's plan show a lock. Export: gating.enforced."),
    ("simulator-trial", "Simulators: one free try + preview video", False, "app", "Uses each simulator's Free trial runs."),
    ("ads", "Show ads (first tier)", False, "app", "Off until the basemap/source licenses allow commercial use (EOX, HealthMap)."),
    ("live-world-news", "LIVE WORLD NEWS category", False, "app", "14 per-language layers seeded; feeds pending verification."),
    ("top10-near-you", "GPS 'top 10 near you'", False, "app", "Global search + nearby list."),
    ("first-party-analytics", "First-party analytics beacon", False, "app", "Hashed session, country only, 400-day purge."),
    ("community-feed", "Community feed uploads", True, "app", "Opt-in contributor uploads (aircraft, ships, mesh, radio)."),
    ("probe-mode", "Poller probe mode (GSA_PROBE_MODE)", False, "poller", "Env var read by router.php; diagnostics only."),
    ("sdr-dev", "SDR developer mode (localStorage gs_sdr_dev)", False, "app", "Per-browser developer switch for the SDR popup."),
    ("inbound-form", "CMS inbound contact form", True, "cms", "Public /contact-us form creating CRM leads (no emails sent)."),
    ("payments-live", "Live payments", False, "cms", "Stays off: manual/test gateway only until Lee signs up a provider."),
]
flag_items = [{"id": "flag-" + k, "label": l, "enabled": e, "scope": sc, "notes": n} for k, l, e, sc, n in flags]

# ---------------------------------------------------------------- UI strings
welcome = read("globalstatus/welcome.js")
ui = []
for m in re.finditer(r'\{ id: "([a-z0-9-]+)", group: "[^"]+",[^}]*?title: "([^"]+)", sub: "([^"]+)"', welcome):
    tid, title, sub = m.groups()
    ui.append({"id": "welcome.tile.%s.title" % tid, "label": "Welcome tile title: " + tid, "text": title, "context": "welcome.js", "max": 40})
    ui.append({"id": "welcome.tile.%s.sub" % tid, "label": "Welcome tile subtitle: " + tid, "text": sub, "context": "welcome.js", "max": 120})
# Multi-line presets (simulators, explore manually): id ... title ... sub.
for m in re.finditer(r'id: "([a-z0-9-]+)",\s*(?:group: "[^"]+",\s*)?(?:featured: true,\s*)?title: "([^"]+)",\s*sub: "([^"]+)"', welcome):
    tid, title, sub = m.groups()
    ui.append({"id": "welcome.tile.%s.title" % tid, "label": "Welcome tile title: " + tid, "text": title, "context": "welcome.js", "max": 40})
    ui.append({"id": "welcome.tile.%s.sub" % tid, "label": "Welcome tile subtitle: " + tid, "text": sub, "context": "welcome.js", "max": 120})
# Simulator rows inside the SIMULATORS tile.
for m in re.finditer(r'\{ key: "([a-z0-9-]+)",(?: hz: "[^"]+",)? name: "([^"]+)", sub: "([^"]+)"', welcome):
    key, name, sub = m.groups()
    ui.append({"id": "welcome.sim.%s.title" % key, "label": "Welcome simulator row: " + key, "text": name, "context": "welcome.js", "max": 60})
    ui.append({"id": "welcome.sim.%s.sub" % key, "label": "Welcome simulator row subtitle: " + key, "text": sub, "context": "welcome.js", "max": 120})
# GRID TESTER row (bundled text, or the fallback inside cmsText(...)).
g = re.search(r'cmsText\("welcome\.grid\.title", "([^"]+)"\)[\s\S]*?cmsText\("welcome\.grid\.sub", "([^"]+)"\)', welcome) or \
    re.search(r'<strong>(GRID TESTER)</strong><em>([^<]+)</em>', welcome)
if g:
    ui.append({"id": "welcome.grid.title", "label": "Welcome row title: grid tester", "text": g.group(1), "context": "welcome.js", "max": 40})
    ui.append({"id": "welcome.grid.sub", "label": "Welcome row subtitle: grid tester", "text": g.group(2).replace("&amp;", "&"), "context": "welcome.js", "max": 120})
for c, v in consts.items():
    if "CREDIT" in c:
        ui.append({"id": "credit." + slug(c), "label": "Credit: " + c, "text": v, "context": "cesium.js", "max": 200})
for b in basemaps:
    if b["credit"]:
        ui.append({"id": "credit.basemap.%s" % b["key"], "label": "Basemap credit: " + b["key"], "text": b["credit"], "context": "cesium.js BASEMAPS", "max": 200})
idx = read("globalstatus/index.html")
t = re.search(r"<title>([^<]+)</title>", idx)
if t:
    ui.append({"id": "site.title", "label": "Page title", "text": t.group(1).strip(), "context": "index.html", "max": 70})
d = re.search(r'<meta name="description" content="([^"]+)"', idx)
if d:
    ui.append({"id": "site.description", "label": "Meta description", "text": d.group(1).strip(), "context": "index.html", "max": 160})
seen_ui = set()
ui = [u for u in ui if not (u["id"] in seen_ui or seen_ui.add(u["id"]))]

# ---------------------------------------------------------------- grid targets
grid = []
DOMAIN = re.compile(r"^(https?://)?([a-z0-9-]+\.)+[a-z]{2,}(/\S*)?$", re.I)
for f in sorted(ROOT.glob("*.txt")):
    if f.name in ("INSTALL.txt",):
        continue
    cat = f.stem
    lines = f.read_text(encoding="utf-8", errors="replace").splitlines()
    section = ""
    for i, line in enumerate(lines):
        raw = line.strip()
        if not raw or raw.startswith("#"):
            continue
        m = re.fullmatch(r"=+\s*(.*?)\s*=+", raw)
        if m and m.group(1):
            section = m.group(1).title()
            continue
        if re.fullmatch(r"=+", raw):
            # A title line boxed by ==== lines above and below is a section header.
            if i >= 2 and re.fullmatch(r"=+", lines[i - 2].strip() or "x") and lines[i - 1].strip():
                section = lines[i - 1].strip().title()
            continue
        if "|" in raw:
            parts = [p.strip() for p in raw.split("|")]
        elif re.search(r":\s+https?://", raw):
            parts = [p.strip() for p in raw.split(":", 1)]
        else:
            continue
        dom_i = next((j for j, p in enumerate(parts) if DOMAIN.match(p)), None)
        if dom_i is None:
            continue
        domain = re.sub(r"^https?://", "", parts[dom_i]).split("/")[0].lower()
        names = [p for j, p in enumerate(parts[:dom_i]) if p]
        label = (names[1] if len(names) > 1 and len(names[1]) > len(names[0]) else (names[0] if names else domain))
        kind = names[0] if len(names) > 1 else ""
        country = section or (parts[dom_i + 1] if len(parts) > dom_i + 1 and not re.match(r"^[0-9.]+$", parts[dom_i + 1]) else "")
        grid.append({"id": "grid-%s-%s" % (cat, slug(domain)), "label": label[:250], "domain": domain[:250],
                     "country": country[:120], "category": cat, "kind": kind[:120]})
seen_g = set()
grid = [g for g in grid if not (g["id"] in seen_g or seen_g.add(g["id"]))]

# ---------------------------------------------------------------- Lee's textweb resources + feeds
resources, feeds = [], []
cat_file = TEXTWEB / "data" / "catalog-250.json"
if cat_file.exists():
    cat = json.loads(cat_file.read_text())
    for sec in cat.get("sections", []):
        for r in sec.get("resources", []):
            tags = r.get("tags", [])
            item = {"id": "textweb-" + slug(r["name"]), "label": r["name"][:250], "url": r.get("url", ""),
                    "tier": r.get("tier"), "section": sec.get("name", "")[:250], "tags": tags,
                    "notes": "From lquessenberry/textweb data/catalog-250.json v%s." % cat.get("version", "")}
            is_feed = "rss" in tags or re.search(r"(rss|atom|feeds?\.|/feed)", item["url"] or "", re.I)
            (feeds if is_feed else resources).append(item)
sites_file = TEXTWEB / "data" / "sites.json"
if sites_file.exists():
    sites = json.loads(sites_file.read_text()).get("sites", [])
    for s in sites if isinstance(sites, list) else []:
        name = s.get("name") or s.get("title") or s.get("url")
        if not name:
            continue
        resources.append({"id": "textweb-site-" + slug(name), "label": str(name)[:250], "url": s.get("url", ""),
                          "tier": s.get("tier"), "section": "textweb sites", "tags": s.get("tags", []) if isinstance(s.get("tags"), list) else [],
                          "notes": "From lquessenberry/textweb data/sites.json."})
seen_r = set()
resources = [r for r in resources if not (r["id"] in seen_r or seen_r.add(r["id"]))]
for r in resources + feeds:
    r["tags_ref"] = [{"id": t} for t in r.get("tags", []) if re.fullmatch(r"[a-z0-9-]{2,40}", t)]
for f in feeds:
    f.update({"format": "atom" if "atom" in (f["url"] or "").lower() else "rss", "language": "en", "verified": False,
              "cadence": 900})

# ---------------------------------------------------------------- licenses + topics
LICENSES = [
    # key, label, commercial, url, aliases (lowercase substrings of free-text license notes)
    ("public-domain", "Public domain / US Government work", True, "https://www.usa.gov/government-works", ["public domain", "us gov", "u.s. gov", "noaa", "usgs", "nasa", "public-domain"]),
    ("nasa-open-data", "NASA open data", True, "https://earthdata.nasa.gov/engage/open-data-services-and-software/data-information-policy", ["nasa open"]),
    ("odbl-1-0", "Open Database License 1.0 (ODbL)", True, "https://opendatacommons.org/licenses/odbl/1-0/", ["odbl", "openstreetmap"]),
    ("cc-by-4-0", "Creative Commons Attribution 4.0", True, "https://creativecommons.org/licenses/by/4.0/", ["cc by 4.0", "cc-by-4.0", "cc by-4.0", "cc by 4"]),
    ("cc-by-sa-4-0", "Creative Commons Attribution-ShareAlike 4.0", True, "https://creativecommons.org/licenses/by-sa/4.0/", ["cc by-sa 4", "cc-by-sa-4", "by-sa 4"]),
    ("cc-by-sa-2-0", "Creative Commons Attribution-ShareAlike 2.0", True, "https://creativecommons.org/licenses/by-sa/2.0/", ["cc by-sa 2.0"]),
    ("cc-by-nc-4-0", "Creative Commons Attribution-NonCommercial 4.0", False, "https://creativecommons.org/licenses/by-nc/4.0/", ["by-nc 4", "cc by-nc 4", "non-commercial", "noncommercial"]),
    ("cc-by-nc-sa-4-0", "Creative Commons Attribution-NonCommercial-ShareAlike 4.0", False, "https://creativecommons.org/licenses/by-nc-sa/4.0/", ["by-nc-sa", "eox"]),
    ("cc0-1-0", "CC0 1.0 (public domain dedication)", True, "https://creativecommons.org/publicdomain/zero/1.0/", ["cc0"]),
    ("ogl-uk-3-0", "Open Government Licence v3.0 (UK)", True, "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", ["open government licence", "ogl"]),
    ("ogl-canada-2-0", "Open Government Licence - Canada", True, "https://open.canada.ca/en/open-government-licence-canada", ["open government licence - canada", "ogl-canada"]),
    ("esri-terms", "Esri terms of use (proprietary)", False, "https://www.esri.com/en-us/legal/terms/full-master-agreement", ["esri", "arcgis online"]),
    ("mapbox-terms", "Mapbox terms (proprietary)", False, "https://www.mapbox.com/legal/tos", ["mapbox"]),
    ("cesium-ion-terms", "Cesium ion terms (proprietary)", False, "https://cesium.com/legal/terms-of-service/", ["cesium ion"]),
    ("gpl-3-0", "GNU GPL 3.0", True, "https://www.gnu.org/licenses/gpl-3.0.html", ["gpl"]),
    ("mit", "MIT License", True, "https://opensource.org/license/mit", ["mit license", "(mit)"]),
    ("attribution-required", "Free use with attribution (commercial use unconfirmed)", False, "", ["attribution required", "attribution requested", "with attribution", "free use with attribution"]),
    ("check-terms", "Terms not yet checked", False, "", ["check terms", "check-terms", "unknown", "healthmap", "confirm the provider's terms", "confirm commercial use", "confirm commercial terms", "terms vary", "licences vary"]),
    ("link-only", "Link only (never fetched or redistributed)", False, "", ["link-only", "link only", "link-out only"]),
    ("manual-export", "Manual export only", False, "", ["manual export", "manual-only"]),
]
lic_items = [{"id": k, "label": l, "commercial": c, "url": u, "aliases": a} for k, l, c, u, a in LICENSES]
TOPICS = ["nuclear", "weather", "radio", "aviation", "maritime", "conflict", "health", "infrastructure", "history",
          "space", "energy", "environment", "news", "emergency", "internet", "power-grid", "firearms", "disasters",
          "transportation", "cameras", "mesh", "sdr", "government", "community"]
textweb_tags = sorted({t for r in resources + feeds for t in r.get("tags", []) if re.fullmatch(r"[a-z0-9-]{2,40}", t)})
topic_items = [{"id": t, "label": t.replace("-", " ").capitalize()} for t in sorted(set(TOPICS) | set(textweb_tags))]

counts = {
    "jobs": write("jobs.json", jobs), "endpoints": write("endpoints.json", endpoints),
    "streams": write("streams.json", streams), "playlists": write("playlists.json", playlists),
    "basemaps": write("basemaps.json", basemaps), "feature_flags": write("feature_flags.json", flag_items),
    "ui_strings": write("ui_strings.json", ui), "grid_targets": write("grid_targets.json", grid),
    "resources": write("resources.json", resources), "feeds": write("feeds.json", feeds),
    "licenses": write("licenses.json", lic_items), "topics": write("topics.json", topic_items),
}
(OUT / "SUMMARY.json").write_text(json.dumps(counts, indent=1) + "\n")
print(json.dumps(counts))
