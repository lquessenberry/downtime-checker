#!/usr/bin/env python3
"""Lightweight health and funnel checks. Read-only HTTP. Does not deploy.

  python3 scripts/health-funnel-check.py
  python3 scripts/health-funnel-check.py --base https://globalstatus-cms-stage.fly.dev
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request

DOMAINS = [
    "globalstatus.app",
    "noglobe.app",
    "quietearth.app",
    "sdr-mesh.app",
    "globalsims.app",
    "globalhistory.app",
    "globalbiblehistory.app",
    "globalwarhistory.app",
    "globalbigfootsightings.app",
]
PATHS = ["/", "/wiki", "/news", "/pricing", "/sitemap.xml", "/robots.txt", "/l/for-ems-responder", "/donate"]
UA = "GlobalStatusHealthCheck/1.0"


def fetch(url: str) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=25) as res:
            body = res.read(400).decode("utf-8", "replace")
            return res.status, body
    except urllib.error.HTTPError as e:
        body = e.read(200).decode("utf-8", "replace")
        return e.code, body
    except Exception as e:
        return 0, str(e)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    rows = []
    fails = 0
    targets = [args.base.rstrip("/")] if args.base else [f"https://{d}" for d in DOMAINS]
    paths = PATHS if not args.base else PATHS + ["/explore", "/healthz.php"]
    for base in targets:
        for path in paths:
            code, body = fetch(base + path)
            ok = code in (200, 301, 302, 404) if path == "/explore" else code == 200
            if path == "/explore" and code == 404:
                ok = True
            if not ok:
                fails += 1
            rows.append({"url": base + path, "status": code, "ok": ok, "snippet": body[:80]})
            print(("ok" if ok else "not ok") + f" {base}{path} -> {code}")
    if args.json:
        print(json.dumps(rows, indent=2))
    print(f"FAILED {fails}" if fails else f"PASSED {len(rows)}")
    return 1 if fails else 0


if __name__ == "__main__":
    raise SystemExit(main())
