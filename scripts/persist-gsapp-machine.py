#!/usr/bin/env python3
"""Persist live gsapp landing, methodology, and nginx machine files.

Dry-run by default. Does not deploy unless --apply and GS_ALLOW_FLY_UPDATE=1.
Preserves every existing machine file that this script is not replacing.

  python3 scripts/persist-gsapp-machine.py globalstatus.app
  python3 scripts/persist-gsapp-machine.py --all
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
LANDINGS = REPO / "deploy" / "gsapp-landings"
GSAPP = REPO / "deploy" / "gsapp"

APPS = {
    "globalstatus.app": "gsapp-globalstatus",
    "noglobe.app": "gsapp-noglobe",
    "globalbigfootsightings.app": "gsapp-bigfoot",
    "globalbiblehistory.app": "gsapp-bible",
    "globalhistory.app": "gsapp-history",
    "quietearth.app": "gsapp-quietearth",
    "sdr-mesh.app": "gsapp-sdrmesh",
    "globalsims.app": "gsapp-sims",
    "globalwarhistory.app": "gsapp-war",
}

REPLACE = {
    "/usr/share/nginx/html/brand-home.html": "brand-home.html",
    "/usr/share/nginx/html/methodology/index.html": "methodology/index.html",
    "/etc/nginx/conf.d/default.conf": None,
    "/etc/nginx/drupal-proxy.inc": None,
    "/etc/nginx/drupal-proxy-private.inc": None,
}


def planned_files(domain: str) -> dict[str, Path]:
    base = LANDINGS / domain
    files = {
        "/usr/share/nginx/html/brand-home.html": base / "brand-home.html",
        "/usr/share/nginx/html/methodology/index.html": base / "methodology" / "index.html",
        "/etc/nginx/conf.d/default.conf": GSAPP / "default.conf",
        "/etc/nginx/drupal-proxy.inc": GSAPP / "drupal-proxy.inc",
        "/etc/nginx/drupal-proxy-private.inc": GSAPP / "drupal-proxy-private.inc",
    }
    missing = [str(path) for path in files.values() if not path.is_file()]
    if missing:
        raise SystemExit("missing files: " + ", ".join(missing))
    return files


def flyctl() -> str | None:
    return shutil.which("flyctl") or shutil.which("fly")


def current_machine_files(app: str) -> list[dict]:
    binary = flyctl()
    if not binary:
        return []
    raw = subprocess.check_output([binary, "machine", "list", "-a", app, "--json"], text=True)
    machines = json.loads(raw)
    if not machines:
        return []
    config = machines[0].get("config") or {}
    return list(config.get("files") or [])


def merge_files(existing: list[dict], planned: dict[str, Path]) -> list[dict]:
    kept = [item for item in existing if item.get("guest_path") not in planned]
    for guest, local in planned.items():
        kept.append({"guest_path": guest, "local_path": str(local)})
    return kept


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("domain", nargs="?")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    domains = list(APPS) if args.all else [args.domain]
    if not domains or domains == [None]:
        raise SystemExit("pass a domain or --all")

    apply = args.apply and os.environ.get("GS_ALLOW_FLY_UPDATE") == "1"
    if args.apply and not apply:
        print("Refusing to update Fly machines. Re-run with GS_ALLOW_FLY_UPDATE=1 after Lee approves.")
        return 2

    for domain in domains:
        if domain not in APPS:
            raise SystemExit(f"unknown domain {domain}")
        app = APPS[domain]
        planned = planned_files(domain)
        existing = current_machine_files(app)
        merged = merge_files(existing, planned)
        print(f"# {domain} -> {app}")
        print(f"# existing machine files: {len(existing)}; after merge: {len(merged)}")
        for guest, local in planned.items():
            print(f"--file-local {guest}={local}")
        preserved = [item.get("guest_path") for item in existing if item.get("guest_path") not in planned]
        if preserved:
            print("# preserved machine files:")
            for path in preserved:
                print(f"#   {path}")
        if apply:
            binary = flyctl()
            if not binary:
                raise SystemExit("flyctl is required to apply")
            machines = json.loads(subprocess.check_output([binary, "machine", "list", "-a", app, "--json"], text=True))
            if not machines:
                raise SystemExit(f"no machines for {app}")
            machine_id = machines[0]["id"]
            cmd = [binary, "machine", "update", machine_id, "-a", app, "--yes"]
            for guest, local in planned.items():
                cmd.extend(["--file-local", f"{guest}={local}"])
            print("running", " ".join(cmd))
            subprocess.check_call(cmd)
        else:
            print("# dry-run only; no Fly machine was changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
