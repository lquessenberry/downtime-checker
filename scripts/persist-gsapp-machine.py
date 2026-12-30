#!/usr/bin/env python3
"""Persist live gsapp landing, methodology, and nginx machine files.

Dry-run by default. Does not deploy unless --apply and GS_ALLOW_FLY_UPDATE=1.
Preserves every existing machine file, including landing media and visuals.
Fails if the current machine config cannot be read.

  python3 scripts/persist-gsapp-machine.py globalstatus.app
  python3 scripts/persist-gsapp-machine.py --all
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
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

LANDING_FILES = {
    "/usr/share/nginx/html/brand-home.html": "brand-home.html",
    "/usr/share/nginx/html/methodology/index.html": "methodology/index.html",
}
NGINX_FILES = {
    "/etc/nginx/conf.d/default.conf": "default.conf",
    "/etc/nginx/drupal-proxy.inc": "drupal-proxy.inc",
}


class MachineReadError(SystemExit):
    pass


def flyctl() -> str:
    binary = shutil.which("flyctl") or shutil.which("fly")
    if not binary:
        raise MachineReadError("flyctl is required to read the current machine")
    return binary


def planned_files(domain: str, existing_paths: set[str]) -> dict[str, Path]:
    app = APPS[domain]
    base = LANDINGS / domain
    files = {
        "/usr/share/nginx/html/brand-home.html": base / "brand-home.html",
        "/usr/share/nginx/html/methodology/index.html": base / "methodology" / "index.html",
    }
    # Volume apps keep nginx in the image. Only replace nginx machine files
    # that the live machine already injects.
    if "/etc/nginx/conf.d/default.conf" in existing_paths:
        files["/etc/nginx/conf.d/default.conf"] = GSAPP / app / "default.conf"
        files["/etc/nginx/drupal-proxy.inc"] = GSAPP / app / "drupal-proxy.inc"
    missing = [str(path) for path in files.values() if not path.is_file()]
    if missing:
        raise SystemExit("missing files: " + ", ".join(missing))
    return files


def current_machine(app: str) -> dict:
    binary = flyctl()
    try:
        raw = subprocess.check_output(
            [binary, "machine", "list", "-a", app, "--json"],
            text=True,
            stderr=subprocess.PIPE,
        )
    except (subprocess.CalledProcessError, FileNotFoundError, OSError) as exc:
        raise MachineReadError(f"could not read machines for {app}: {exc}") from exc
    try:
        machines = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise MachineReadError(f"machine list for {app} was not JSON") from exc
    if not machines:
        raise MachineReadError(f"no machines for {app}")
    machine = machines[0]
    config = machine.get("config")
    if not isinstance(config, dict):
        raise MachineReadError(f"machine {machine.get('id')} for {app} has no config")
    files = config.get("files")
    if files is None:
        raise MachineReadError(f"machine {machine.get('id')} for {app} has no files list")
    if not isinstance(files, list):
        raise MachineReadError(f"machine {machine.get('id')} for {app} files list is invalid")
    return machine


def guest_paths(files: list[dict]) -> list[str]:
    paths = []
    for item in files:
        path = item.get("guest_path")
        if not path:
            raise MachineReadError("machine file is missing guest_path")
        paths.append(path)
    return paths


def materialize_existing(files: list[dict], planned: dict[str, Path], tmp: Path) -> dict[str, Path]:
    local: dict[str, Path] = {}
    for item in files:
        guest = item["guest_path"]
        if guest in planned:
            local[guest] = planned[guest]
            continue
        raw = item.get("raw_value")
        if not raw:
            raise MachineReadError(
                f"cannot preserve {guest}: machine file has no raw_value to re-upload"
            )
        dest = tmp / guest.lstrip("/").replace("/", "__")
        dest.write_bytes(base64.b64decode(raw))
        local[guest] = dest
    for guest, path in planned.items():
        local[guest] = path
    return local


def verify_preserved(before: list[str], after: list[str]) -> None:
    missing = [path for path in before if path not in after]
    if missing:
        raise SystemExit("machine files lost after update: " + ", ".join(missing))


def update_machine(app: str, machine_id: str, files: dict[str, Path]) -> None:
    binary = flyctl()
    cmd = [binary, "machine", "update", machine_id, "-a", app, "--yes"]
    for guest, local in files.items():
        cmd.extend(["--file-local", f"{guest}={local}"])
    print("running machine update with", len(files), "files")
    subprocess.check_call(cmd)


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
        machine = current_machine(app)
        existing = list(machine["config"]["files"])
        existing_paths = guest_paths(existing)
        planned = planned_files(domain, set(existing_paths))
        print(f"# {domain} -> {app} machine {machine.get('id')}")
        print(f"# existing machine files: {len(existing_paths)}")
        for guest, local in planned.items():
            print(f"--file-local {guest}={local}")
        preserved = [path for path in existing_paths if path not in planned]
        print(f"# preserved machine files: {len(preserved)}")
        for path in preserved:
            print(f"#   {path}")
        if apply:
            with tempfile.TemporaryDirectory() as tmp:
                merged = materialize_existing(existing, planned, Path(tmp))
                update_machine(app, machine["id"], merged)
            after = guest_paths(current_machine(app)["config"]["files"])
            verify_preserved(existing_paths, after)
            print(f"# verified {len(after)} machine files after update")
        else:
            print("# dry-run only; no Fly machine was changed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
