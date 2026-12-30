#!/usr/bin/env python3
"""Compare rebuilt gsapp configs against the saved live baselines."""
from __future__ import annotations

import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
GSAPP = REPO / "deploy" / "gsapp"
BASE = GSAPP / "live-baselines"
APPS = [
    "gsapp-globalstatus",
    "gsapp-noglobe",
    "gsapp-bigfoot",
    "gsapp-bible",
    "gsapp-history",
    "gsapp-quietearth",
    "gsapp-sdrmesh",
    "gsapp-sims",
    "gsapp-war",
]
HTTPS_CMS = {"gsapp-bible", "gsapp-sdrmesh"}
VOLUME_APPS = {"gsapp-globalstatus", "gsapp-noglobe", "gsapp-bigfoot"}

fails = 0
count = 0


def ok(name: str, passed: bool, detail: str = "") -> None:
    global fails, count
    count += 1
    extra = "" if passed or not detail else f"\n#   {detail}"
    print(("ok" if passed else "not ok") + f" {count} - {name}{extra}")
    if not passed:
        fails += 1


def parse_runtime(text: str) -> dict[str, str]:
    files: dict[str, str] = {}
    current = None
    buf: list[str] = []
    for line in text.splitlines(keepends=True):
        if line.startswith("=====FILE "):
            if current is not None:
                files[current] = "".join(buf)
            current = line[len("=====FILE ") :].strip()
            buf = []
            continue
        if line.startswith("=====PHP"):
            if current is not None:
                files[current] = "".join(buf)
            current = None
            buf = []
            continue
        if current is not None:
            buf.append(line)
    if current is not None:
        files[current] = "".join(buf)
    return files


def live_nginx_body(live: str) -> str:
    return live


for app in APPS:
    runtime = parse_runtime((BASE / app / "runtime.txt").read_text())
    summary = json.loads((BASE / app / "machine-summary.json").read_text())
    live_conf = runtime["/etc/nginx/conf.d/default.conf"]
    live_proxy = runtime["/etc/nginx/drupal-proxy.inc"]
    live_entry = runtime["/entrypoint.sh"]
    live_cron = runtime["/etc/crontabs/root"]
    new_conf = (GSAPP / app / "default.conf").read_text()
    new_proxy = (GSAPP / app / "drupal-proxy.inc").read_text()
    new_entry = (GSAPP / app / "entrypoint.sh").read_text()
    new_cron = (GSAPP / app / "crontab").read_text()

    # Baselines predate the Dec 28, 2026 cutover; only the CMS app name changed.
    ok(f"{app} keeps the live CMS upstream", new_proxy == live_proxy.replace("globalstatus-cms-stage", "globalstatus-cms-prod"))
    ok(f"{app} keeps the live entrypoint", new_entry == live_entry)
    ok(f"{app} keeps the live crontab", new_cron == live_cron)
    ok(f"{app} keeps 64m uploads", "client_max_body_size 64m;" in new_conf)
    ok(f"{app} keeps index index.html", "index index.html;" in new_conf)
    ok(f"{app} keeps /api/v1/", "location ^~ /api/v1/" in new_conf)
    ok(f"{app} keeps the PHP handler", "location ~ \\.php$" in new_conf)
    ok(f"{app} keeps static 7-day caching", 'Cache-Control "public, max-age=604800"' in new_conf)
    ok(f"{app} keeps unknown-path fallback to the map", "try_files $uri $uri/ /index.html;" in new_conf)
    ok(f"{app} keeps landing at /", "try_files /brand-home.html =404;" in new_conf)
    ok(f"{app} keeps CMS prefixes", "big_pipe|entity_reference_autocomplete" in new_conf and "|quietearth|" in new_conf)
    ok(f"{app} routes campaign, donate, and funnel cron to Drupal", all(token in new_conf for token in (
        "|explore|articles|terminal|puzzles|donate|ma)",
        "location ^~ /api/funnel/",
    )))
    ok(f"{app} keeps robots/sitemap/llms", all(token in new_conf for token in (
        "location = /robots.txt",
        "location = /sitemap.xml",
        "location = /llms.txt",
        "location = /llms-full.txt",
    )))
    ok(f"{app} adds /news", "location = /news" in new_conf and "location ^~ /news/" in new_conf)
    ok(f"{app} adds /api/gs-search before /api/", new_conf.find("location = /api/gs-search") < new_conf.find("location /api/"))
    ok(f"{app} adds www 301", "return 301 https://$gs_apex_host$request_uri;" in new_conf)
    ok(f"{app} does not add private cache headers", "private, no-store" not in new_conf and "drupal-proxy-private" not in new_conf)
    stripped = new_conf.split("\n# Additive www redirect.", 1)[0]
    stripped = stripped.replace(
        "    location = /news {\n        include /etc/nginx/drupal-proxy.inc;\n    }\n\n    location ^~ /news/ {\n        include /etc/nginx/drupal-proxy.inc;\n    }\n\n",
        "",
        1,
    )
    stripped = stripped.replace(
        "    location = /api/gs-search {\n        include /etc/nginx/drupal-proxy.inc;\n    }\n\n    location ^~ /api/gs-search/ {\n        include /etc/nginx/drupal-proxy.inc;\n    }\n\n",
        "",
        1,
    )
    stripped = stripped.replace(
        "    location ^~ /api/funnel/ {\n        include /etc/nginx/drupal-proxy.inc;\n    }\n\n",
        "",
        1,
    )
    stripped = stripped.replace("|about|quietearth|explore|articles|terminal|puzzles|donate|ma)(/|$)", "|about|quietearth)(/|$)", 1)
    ok(f"{app} live body is preserved", stripped.strip() == live_conf.strip(), "additive routes changed more than campaign, news, search, and funnel cron")
    if app in HTTPS_CMS:
        ok(f"{app} keeps HTTPS CMS upstream", "proxy_pass https://$gs_cms_upstream;" in new_proxy)
    else:
        ok(f"{app} keeps internal CMS upstream", "globalstatus-cms-prod.internal" in new_proxy and "proxy_pass http://$gs_cms_upstream:8080;" in new_proxy)
    if app in VOLUME_APPS:
        ok(f"{app} volume nginx stays image-owned", "/etc/nginx/conf.d/default.conf" not in summary["machine_file_paths"])
        ok(f"{app} keeps background crond", "crond -b" in new_entry)
    else:
        ok(f"{app} injects nginx machine files", "/etc/nginx/conf.d/default.conf" in summary["machine_file_paths"])

ok("globalstatus crontab keeps aircraft and grid jobs", "poll-runner.php aircraft" in (GSAPP / "gsapp-globalstatus" / "crontab").read_text() and "poll-runner.php grid" in (GSAPP / "gsapp-globalstatus" / "crontab").read_text())
ok("noglobe crontab keeps the daily board backup", "board.php backup" in (GSAPP / "gsapp-noglobe" / "crontab").read_text())
ok("bigfoot crontab keeps the daily board backup", "board.php backup" in (GSAPP / "gsapp-bigfoot" / "crontab").read_text())
docker = (GSAPP / "Dockerfile.sdrmesh").read_text()
ok("sdrmesh Dockerfile starts from the pinned live image", "gsapp-sdrmesh:basemap-aerial-20261226@sha256:fcf370aa4fb8ff05decaacc6bbbd3170959bb22ab563130adfc0da898099609b" in docker)
ok("sdrmesh Dockerfile does not copy a replacement site", "COPY" not in docker)
ok("sdrmesh Dockerfile adds ctype", "php83-ctype" in docker)

print(f"FAILED {fails} of {count}" if fails else f"PASSED {count}")
sys.exit(1 if fails else 0)
