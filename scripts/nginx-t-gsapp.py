#!/usr/bin/env python3
"""Run nginx -t against each rebuilt live gsapp config."""
from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
GSAPP = REPO / "deploy" / "gsapp"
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


def parse_nginx_conf(app: str) -> str:
    text = (GSAPP / "live-baselines" / app / "runtime.txt").read_text()
    start = text.index("=====FILE /etc/nginx/nginx.conf\n") + len("=====FILE /etc/nginx/nginx.conf\n")
    end = text.index("=====FILE /etc/nginx/conf.d/default.conf")
    return text[start:end]


def main() -> int:
    nginx = shutil.which("nginx")
    if not nginx:
        print("nginx is required", file=sys.stderr)
        return 2
    failed = 0
    for app in APPS:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "conf.d").mkdir()
            (root / "logs").mkdir()
            nginx_conf = parse_nginx_conf(app)
            nginx_conf = nginx_conf.replace("user  nginx;\n", "")
            nginx_conf = nginx_conf.replace("pid        /run/nginx.pid;", f"pid {root}/nginx.pid;")
            nginx_conf = nginx_conf.replace("/var/log/nginx/error.log", str(root / "logs" / "error.log"))
            nginx_conf = nginx_conf.replace("/var/log/nginx/access.log", str(root / "logs" / "access.log"))
            nginx_conf = nginx_conf.replace("include /etc/nginx/conf.d/*.conf;", f"include {root}/conf.d/*.conf;")
            nginx_conf = nginx_conf.replace(
                "http {",
                "http {\n"
                f"    client_body_temp_path {root}/body;\n"
                f"    proxy_temp_path {root}/proxy;\n"
                f"    fastcgi_temp_path {root}/fastcgi;\n"
                f"    uwsgi_temp_path {root}/uwsgi;\n"
                f"    scgi_temp_path {root}/scgi;",
            )
            nginx_conf = nginx_conf.replace("include       /etc/nginx/mime.types;", "include /etc/nginx/mime.types;")
            default = (GSAPP / app / "default.conf").read_text().replace(
                "/etc/nginx/drupal-proxy.inc",
                str(root / "drupal-proxy.inc"),
            ).replace("include fastcgi_params;", "include /etc/nginx/fastcgi_params;")
            (root / "nginx.conf").write_text(nginx_conf)
            (root / "conf.d" / "default.conf").write_text(default)
            (root / "drupal-proxy.inc").write_text((GSAPP / app / "drupal-proxy.inc").read_text())
            proc = subprocess.run(
                [nginx, "-t", "-c", str(root / "nginx.conf"), "-p", str(root)],
                text=True,
                capture_output=True,
            )
            if proc.returncode == 0:
                print(f"ok {app}")
            else:
                failed += 1
                print(f"not ok {app}")
                sys.stderr.write(proc.stdout + proc.stderr)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
