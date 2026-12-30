#!/usr/bin/env python3
"""Seed JSON for gs_support: wiki pages and starter help articles.

Wiki sources (read-only):
  - PyrateRadio wiki/ (public, space "pyrateradio"), credited to its repo.
  - App and CMS docs (staff only, space "operations").
Help articles are the starter set below, written for visitors.

Usage (from the repo root):
  python3 cms/scripts/build_support_seed.py [--pyrateradio DIR] [--app-docs DIR]
Writes cms/web/modules/custom/gs_support/seed/{wiki,kb}.json.
Personal inventories (for example radio-wiki/) are never read.
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "cms" / "web" / "modules" / "custom" / "gs_support" / "seed"
SECRETISH = re.compile(r"(api[_-]?key|token|secret|password)\s*[=:]\s*['\"]?[A-Za-z0-9_\-]{12,}", re.I)

APP_DOCS = {  # file -> (title, topics)
    "DATA-SOURCES.md": ("Data sources the app polls", ["reference"]),
    "LOAD-AND-FRESHNESS.md": ("Load and freshness budget", ["infrastructure"]),
    "NO-PAID-LICENSES.md": ("No paid licenses policy", ["reference"]),
    "AUTOMATION.md": ("Automation and CI", ["infrastructure"]),
    "GSA-CYCLE.md": ("Global Status Agent cycle", ["infrastructure"]),
    "RUST-ARSENAL.md": ("Rust globe and tools", ["infrastructure"]),
    "CONTRIBUTING-WILL.md": ("Contributing guide (Will's branches)", ["infrastructure"]),
}
CMS_DOCS = {
    "DATA-MODEL.md": ("CMS data model", ["infrastructure"]),
    "APP-API.md": ("App API (/api/v1 export)", ["infrastructure"]),
    "WIRING-INVENTORY.md": ("Wiring inventory: what Drupal manages", ["infrastructure"]),
    "FLY-DEPLOY.md": ("Deploying the CMS on Fly", ["infrastructure"]),
    "ADMIN-THEME.md": ("Admin theme", ["infrastructure"]),
}

KB = [
    ("getting-started", "what-is-global-status", "What is Global Status?", 0,
     "Global Status is a live globe of what is happening in the world right now: aircraft, power and internet "
     "outages, weather, disasters, space weather and more, each from a public data source.\n\n"
     "- Open the layer picker and switch layers on or off.\n- Tap a point for its details and source.\n"
     "- Every layer credits its source; see **Credits** in the menu."),
    ("getting-started", "turn-layers-on", "How do I turn layers on and off?", 1,
     "Open the **Layers** panel, pick a group (for example *Power and internet*), then tick the layers you want. "
     "Your choices stay on this device. Some layers only show when you zoom in, so the globe stays fast."),
    ("layers-and-data", "how-fresh-is-the-data", "How fresh is the data?", 0,
     "Live layers refresh every 5 to 15 minutes, and some (like wildfire perimeters) every few hours. "
     "We never poll a source faster than its owner allows. Each point shows when it was last updated."),
    ("layers-and-data", "report-a-data-problem", "A layer looks wrong. How do I report it?", 1,
     "Use **Contact support** and name the layer, the place and what looked wrong. "
     "Most problems come from the upstream source; we will check it and tell you what we find."),
    ("simulators", "are-simulators-real", "Are the simulators real predictions?", 0,
     "No. Simulators are rough, educational models built from public formulas. They are not forecasts or safety advice. "
     "For real emergencies, follow your local authorities."),
    ("account-and-billing", "plans-and-billing", "Plans and billing", 0,
     "Global Status is free to use. Paid plans for extra layers and tools are being prepared; "
     "until they launch, nobody is charged. Locked layers show a short preview."),
    ("privacy", "privacy-basics", "What do you collect about me?", 0,
     "The globe does not need an account. We do not store your IP address with support requests or forms. "
     "If you contact support we keep your name and email only to answer you, and wipe them a year after the request closes."),
    ("troubleshooting", "globe-is-slow-or-blank", "The globe is slow or blank", 0,
     "- Reload the page.\n- Turn off a few heavy layers (pins and aircraft).\n- Try another browser with WebGL on.\n"
     "If it still fails, contact support with your browser and device."),
]


def title_of(md, fallback):
    m = re.search(r"^#\s+(.+)$", md, re.M)
    return m.group(1).strip() if m else fallback


def strip_h1(md):
    return re.sub(r"\A\s*#\s+.+\n+", "", md, count=1).strip() + "\n"


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pyrateradio", default="/workspace/overnight-cms/src/PyrateRadio")
    ap.add_argument("--app-docs", default=str(ROOT.parent / "app-wt" / "docs"))
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    wiki = []
    pr = Path(a.pyrateradio)
    sha = subprocess.run(["git", "-C", str(pr), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip() or "main"
    order = ["Home.md", "P2P-FTA.md", "Bands.md", "Gulf-Caribbean.md", "QuietEarth.md"]
    for i, name in enumerate(order):
        f = pr / "wiki" / name
        if not f.is_file():
            continue
        md = f.read_text()
        # Links between wiki files point at their pages here.
        md = re.sub(r"\]\((?:\./)?(?:wiki/)?([A-Za-z0-9_-]+)\.md\)", lambda m: "](/wiki/pyrateradio-%s)" % slug(m.group(1)), md)
        wiki.append({"id": "pyrateradio-" + slug(f.stem), "label": title_of(md, f.stem.replace("-", " ")),
                     "body": strip_h1(md) + "\n---\nFrom the [PyrateRadio wiki](https://github.com/lquessenberry/PyrateRadio) by Lee Quessenberry.\n",
                     "space": "pyrateradio", "audience": "public", "weight": i, "tags_ref": [{"id": "radio"}],
                     "source": "https://github.com/lquessenberry/PyrateRadio/blob/%s/wiki/%s" % (sha, name)})
    for base, docs, ref in ((Path(a.app_docs), APP_DOCS, "stage/globalstatus/docs"),
                            (ROOT / "cms" / "docs", CMS_DOCS, "stage/cms/cms/docs")):
        for i, (name, (label, tags)) in enumerate(docs.items()):
            f = base / name
            if not f.is_file():
                continue
            md = f.read_text()
            if SECRETISH.search(md):
                raise SystemExit("refusing %s: looks like it contains a secret" % f)
            wiki.append({"id": "ops-" + slug(f.stem), "label": label, "body": strip_h1(md), "space": "operations",
                         "audience": "staff", "weight": i, "tags_ref": [{"id": t} for t in tags],
                         "source": "https://github.com/lquessenberry/downtime-checker/blob/%s/%s" % (ref, name)})
    kb = [{"id": k, "label": t, "body": b + "\n", "category": c, "audience": "public", "weight": w, "tags_ref": []}
          for c, k, t, w, b in KB]
    (OUT / "wiki.json").write_text(json.dumps({"items": wiki}, indent=1, ensure_ascii=False) + "\n")
    (OUT / "kb.json").write_text(json.dumps({"items": kb}, indent=1, ensure_ascii=False) + "\n")
    print("wiki %d, kb %d" % (len(wiki), len(kb)))


if __name__ == "__main__":
    main()
