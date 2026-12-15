#!/usr/bin/env python3
"""Build the seven new sites from the one shared base in site-base/.

Each site is site-base/ with its own name stamped into index.html, written to
sites/<folder>/ (not committed). Every output folder is self-contained and is
what the deploy workflow uploads to that domain's FTP web root.

  python3 sites/build.py            # build all sites
  python3 sites/build.py quietearth # build one site
"""
import html
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, "site-base")
OUT = os.path.join(ROOT, "sites")
TOKENS = ("{{SITE_TITLE}}", "{{SITE_DOMAIN}}", "{{SITE_TITLE_UPPER}}", "{{SITE_DOMAIN_UPPER}}")


def build(site):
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


def main(argv):
    with open(os.path.join(OUT, "sites.json"), encoding="utf-8") as fh:
        sites = json.load(fh)
    if argv:
        sites = [s for s in sites if s["folder"] in argv or s["domain"] in argv]
        if not sites:
            raise SystemExit("unknown site: " + " ".join(argv))
    for site in sites:
        build(site)


if __name__ == "__main__":
    main(sys.argv[1:])
