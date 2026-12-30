#!/usr/bin/env python3
"""Read-only smoke checks for the nine live domains and CMS staging.

CI can call:
  python3 scripts/smoke-live-domains.py
  python3 scripts/smoke-live-domains.py --base https://globalstatus-cms-stage.fly.dev

This script never deploys and never writes to Fly.
"""

from __future__ import annotations

import argparse
import json
import ssl
import sys
import urllib.error
import urllib.request

DOMAINS = [
    "globalstatus.app",
    "noglobe.app",
    "globalbigfootsightings.app",
    "globalbiblehistory.app",
    "globalhistory.app",
    "quietearth.app",
    "sdr-mesh.app",
    "globalsims.app",
    "globalwarhistory.app",
]

CTX = ssl.create_default_context()


def fetch(url: str, timeout: int = 25):
    req = urllib.request.Request(url, headers={"User-Agent": "gs-smoke/1.0"})
    try:
        with urllib.request.urlopen(req, context=CTX, timeout=timeout) as resp:
            return resp.status, dict(resp.headers), resp.read()
    except urllib.error.HTTPError as err:
        return err.code, dict(err.headers), err.read()
    except Exception as err:  # noqa: BLE001
        return 0, {}, str(err).encode()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline-config", action="store_true", help="Only check repo config, do not hit the network")
    parser.add_argument("--live", action="store_true", help="Also probe the currently deployed live domains")
    args = parser.parse_args()
    fails = 0

    def check(name: str, passed: bool, detail: str = "") -> None:
        nonlocal fails
        print(("ok" if passed else "not ok") + f" - {name}" + ("" if passed or not detail else f"\n#   {detail}"))
        if not passed:
            fails += 1

    nginx = open("nginx.gsa.conf", encoding="utf-8").read()
    proxy = open("scripts/gs-cms-proxy.conf", encoding="utf-8").read()
    check("nginx proxies /news", "wiki|news|" in nginx or "|news|" in nginx)
    check("nginx proxies /sitemap.xml", "location = /sitemap.xml" in nginx)
    check("nginx proxies /robots.txt", "location = /robots.txt" in nginx)
    check("nginx proxies /api/gs-search", "location = /api/gs-search" in nginx)
    check("nginx keeps /index.html", "index\\.html" in nginx)
    check("nginx serves /app/ from the map shell", "location = /app/" in nginx)
    check("proxy uses HTTPS CMS origin", "https://globalstatus-cms-stage.fly.dev" in proxy)
    check("proxy does not use .internal:8080", ".internal:8080" not in proxy)

    if args.offline_config or not args.live:
        print(("FAILED " + str(fails)) if fails else "PASSED")
        return 1 if fails else 0

    for domain in DOMAINS:
        status, headers, body = fetch(f"https://{domain}/")
        check(f"{domain}/ landing", status == 200, str(status))
        status, headers, body = fetch(f"https://{domain}/app/")
        check(f"{domain}/app/ map shell", status == 200 and b"cesium" in body.lower(), str(status))
        status, headers, body = fetch(f"https://{domain}/news")
        news_is_map = b"cesium" in body.lower() and b"Global Status App" in body or (status == 200 and b"cesiumContainer" in body)
        check(f"{domain}/news is not the map app", status == 200 and not news_is_map, f"status={status} map={news_is_map}")
        status, headers, body = fetch(f"https://{domain}/wiki")
        check(f"{domain}/wiki", status == 200, str(status))
        status, headers, body = fetch(f"https://{domain}/robots.txt")
        check(f"{domain}/robots.txt", status == 200 and b"Sitemap:" in body, f"status={status}")
        status, headers, body = fetch(f"https://{domain}/sitemap.xml")
        check(f"{domain}/sitemap.xml", status == 200 and b"<urlset" in body, f"status={status}")
        status, headers, body = fetch(f"https://{domain}/api/gs-search?q=chicago")
        check(f"{domain}/api/gs-search", status == 200, f"status={status} body={body[:80]!r}")
        status, headers, body = fetch(f"https://www.{domain}/")
        check(f"www.{domain} redirects", status in (301, 302, 308) and "location" in {k.lower() for k in headers}, f"status={status}")

    status, headers, body = fetch("https://sdr-mesh.app/api/mesh")
    mesh_ok = False
    if status == 200:
        try:
            json.loads(body.decode("utf-8", "replace"))
            mesh_ok = True
        except json.JSONDecodeError:
            mesh_ok = False
    check("sdr-mesh.app/api/mesh JSON", mesh_ok, f"status={status}")

    status, headers, body = fetch("https://globalstatus-cms-stage.fly.dev/healthz.php")
    check("CMS healthz.php", status == 200, str(status))
    status, headers, body = fetch("https://globalstatus-cms-stage.fly.dev/robots.txt")
    check("staging robots.txt stays noindex", status == 200 and b"Disallow: /" in body, body[:120].decode("utf-8", "replace"))

    print(("FAILED " + str(fails)) if fails else "PASSED")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
