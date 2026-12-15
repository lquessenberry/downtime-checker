#!/usr/bin/env python3
"""Build the domain sites as copies of the Global Status app (GS-189).

globalstatus/ is the staging area and is only READ here. Each site is a copy of
globalstatus/ with:
  * its own name stamped in (title, brand, picker kicker, manifest),
  * the Global Status loading splash removed (like noglobe.app and the base sites),
  * only the layers listed for that site in sites/site-layers.json kept
    (sites/overlay/site-layers.js removes the others at load),
  * its own never-reused ?v= cache string from sites/sites.json.
Output goes to sites/<folder>/ (not committed) and is what the deploy uploads.

  python3 sites/build.py            # build all sites
  python3 sites/build.py quietearth # build one site
"""
import html
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "globalstatus")
BASE = os.path.join(ROOT, "site-base")
TOKENS = ("{{SITE_TITLE}}", "{{SITE_DOMAIN}}", "{{SITE_TITLE_UPPER}}", "{{SITE_DOMAIN_UPPER}}")
OUT = os.path.join(ROOT, "sites")
OVERLAY = OUT

# Not copied: the loading splash media and its service worker, local dev router, notes.
TICKER_SITES = {"quietearth"}
# globalbigfootsightings: no PARANORMAL category, the BIGFOOT SIGHTINGS row sits directly
# in the LAYERS list, and it is ON when the site opens (Will, Dec 15 2026).
FLAT_SITES = {"globalbigfootsightings"}
DEFAULT_ON = {"globalbigfootsightings": ["BIGFOOT SIGHTINGS"]}
SKIP_TOP = {"media_splash", "sw.js", "dev-router.php", "README.md", "SNAPSHOT.md"}


def ignore(dirpath, names):
    rel = os.path.relpath(dirpath, SRC)
    skip = set()
    if rel == ".":
        skip |= {n for n in names if n in SKIP_TOP}
    if rel == "media":
        skip |= {n for n in names if n.startswith("globalstatus-")}
    if rel == "data":
        skip |= {n for n in names if n.endswith(".lock") or n == "gdelt"}
    return skip


def cut(page, start, end, what):
    a = page.find(start)
    if a < 0:
        raise SystemExit("missing %s start" % what)
    b = page.find(end, a)
    if b < 0:
        raise SystemExit("missing %s end" % what)
    return page[:a] + page[b:]


def replace_once(page, old, new, what):
    if page.count(old) != 1:
        raise SystemExit("expected one %s, found %d" % (what, page.count(old)))
    return page.replace(old, new)


def build_index(site, groups):
    with open(os.path.join(SRC, "index.html"), encoding="utf-8") as fh:
        page = fh.read()
    title = html.escape(site["title"])
    domain = html.escape(site["domain"])
    v = site["v"]

    # Loading splash: head scripts, then the splash markup before the header.
    a = page.find("  <script>\n    // SPLASH_MODE picks")
    if a < 0:
        raise SystemExit("splash head script not found")
    b = page.find("</script>", a) + len("</script>\n")
    page = page[:a] + page[b:]
    a = page.find("  <script>\n    // After the viewport meta")
    if a >= 0:
        b = page.find("</script>", a) + len("</script>\n")
        page = page[:a] + page[b:]
    a = page.find('  <div id="boot-splash"')
    b = page.find('  <header class="hud-top">')
    if a < 0 or b < 0 or a > b:
        raise SystemExit("splash markup not found")
    page = page[:a] + page[b:]

    page = replace_once(page, "<title>Global Status App</title>", "<title>%s</title>" % title, "title")
    page = replace_once(page, '<meta name="apple-mobile-web-app-title" content="Global Status" />',
                        '<meta name="apple-mobile-web-app-title" content="%s" />' % title, "app title")
    page = replace_once(page, '<span class="brand-line">Global Status</span><span class="brand-app">App</span>',
                        '<span class="brand-line">%s</span>' % title, "brand")
    page = replace_once(page, '<p class="tag">CESIUM GLOBE // POWER OUTAGES · SCANNERS · JAMMED GPS SIGNALS · ADS-B · CONFLICT TRACKER</p>',
                        '<p class="tag">CESIUM // 3D GLOBE</p>', "tag")
    page = replace_once(page, '<p class="welcome-kicker">GLOBAL STATUS · FIRST LAUNCH</p>',
                        '<p class="welcome-kicker">%s · %s</p>' % (title.upper(), domain.upper()), "kicker")
    page = page.replace('  <link rel="manifest" href="/manifest.webmanifest" />\n', '')

    # The Flat Earth category is not on these sites.
    page = page.replace('<details class="layer-group" id="group-flat-earth" data-layer-group="flat-earth" hidden>',
                        '<details class="layer-group" id="group-flat-earth" data-layer-group="flat-earth" hidden data-site-drop="1">')

    # Site cache string on every ?v= except cesium.css (pinned by a test).
    def rev(m):
        return m.group(0) if m.group(1) == 'href="/cesium.css' else '%s?v=%s"' % (m.group(1), v)
    page = re.sub(r'((?:href|src)="/[^"]+\.(?:js|css))\?v=[^"]+"', rev, page)

    cfg = json.dumps({"groups": groups, "ticker": site["folder"] in TICKER_SITES,
                           "flat": site["folder"] in FLAT_SITES, "defaultOn": DEFAULT_ON.get(site["folder"], [])}, ensure_ascii=False)
    inject = ('  <script>window.SITE_LAYERS = %s;</script>\n'
              '  <script src="/site-layers.js?v=%s"></script>\n'
              '  <link rel="stylesheet" href="/site-domain.css?v=%s" />\n' % (cfg, v, v))
    page = replace_once(page, "</body>", inject + "</body>", "body end")
    if '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />' not in page:
        raise SystemExit("viewport meta missing")
    if "<div id=\"boot-splash\"" in page:
        raise SystemExit("splash still present")
    return page


def build_base(site):
    dest = os.path.join(OUT, site["folder"])
    if os.path.isdir(dest):
        shutil.rmtree(dest)
    shutil.copytree(BASE, dest)
    index = os.path.join(dest, "index.html")
    with open(index, encoding="utf-8") as fh:
        page = fh.read()
    values = {
        "{{SITE_TITLE}}": html.escape(site["title"]),
        "{{SITE_DOMAIN}}": html.escape(site["domain"]),
        "{{SITE_TITLE_UPPER}}": html.escape(site["title"].upper()),
        "{{SITE_DOMAIN_UPPER}}": html.escape(site["domain"].upper()),
    }
    for token, value in values.items():
        page = page.replace(token, value)
    left = [t for t in TOKENS if t in page]
    if left:
        raise SystemExit("unreplaced tokens in %s: %s" % (index, left))
    with open(index, "w", encoding="utf-8") as fh:
        fh.write(page)
    print("built", os.path.relpath(dest, ROOT), "for", site["domain"])



def build_layers(site, layers):
    folder = site["folder"]
    dest = os.path.join(OUT, folder)
    if os.path.isdir(dest):
        shutil.rmtree(dest)
    shutil.copytree(SRC, dest, ignore=ignore)
    groups = {}
    for row in layers[folder]:
        groups.setdefault(row["group"], []).append(row["name"])
    with open(os.path.join(dest, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(build_index(site, groups))
    for name in ("site-layers.js", "site-domain.css"):
        shutil.copyfile(os.path.join(OVERLAY, "site-filter.js" if name == "site-layers.js" else name), os.path.join(dest, name))
    manifest = {
        "name": site["title"], "short_name": site["title"], "start_url": "/", "scope": "/",
        "display": "standalone", "background_color": "#070b10", "theme_color": "#070b10",
        "icons": [
            {"src": "/icon-192.png?v=20261126h", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "/icon-512.png?v=20261126h", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        ],
    }
    with open(os.path.join(dest, "manifest.webmanifest"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
    n = sum(len(v) for v in groups.values())
    print("built", os.path.relpath(dest, ROOT), "for", site["domain"], "-", n, "layers in", len(groups), "categories")


def main(argv):
    with open(os.path.join(OUT, "sites.json"), encoding="utf-8") as fh:
        sites = json.load(fh)
    with open(os.path.join(OUT, "site-layers.json"), encoding="utf-8") as fh:
        layers = json.load(fh)
    if argv:
        sites = [s for s in sites if s["folder"] in argv or s["domain"] in argv]
        if not sites:
            raise SystemExit("unknown site: " + " ".join(argv))
    for site in sites:
        if site["folder"] in layers:
            build_layers(site, layers)
        else:
            build_base(site)


if __name__ == "__main__":
    main(sys.argv[1:])
