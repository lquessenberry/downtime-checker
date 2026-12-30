#!/usr/bin/env python3
"""Prove persist-gsapp-machine.py keeps every existing machine file."""
from __future__ import annotations

import base64
import json
import os
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
SCRIPT = REPO / "scripts" / "persist-gsapp-machine.py"

fails = 0
count = 0


def ok(name: str, passed: bool, detail: str = "") -> None:
    global fails, count
    count += 1
    extra = "" if passed or not detail else f"\n#   {detail}"
    print(("ok" if passed else "not ok") + f" {count} - {name}{extra}")
    if not passed:
        fails += 1


def write_fake_flyctl(path: Path, state: Path) -> None:
    path.write_text(
        f"""#!/usr/bin/env python3
import json, sys
from pathlib import Path
STATE = Path({str(state)!r})
args = sys.argv[1:]
data = json.loads(STATE.read_text())
if args[:2] == ["machine", "list"]:
    print(json.dumps(data["machines"]))
    raise SystemExit(0)
if args[:2] == ["machine", "update"]:
    files = []
    i = 0
    while i < len(args):
        if args[i] == "--file-local":
            guest, local = args[i+1].split("=", 1)
            raw = Path(local).read_bytes()
            import base64
            files.append({{"guest_path": guest, "raw_value": base64.b64encode(raw).decode()}})
            i += 2
            continue
        i += 1
    data["machines"][0]["config"]["files"] = files
    data["updated"] = True
    STATE.write_text(json.dumps(data))
    raise SystemExit(0)
raise SystemExit("unexpected flyctl args: " + " ".join(args))
"""
    )
    path.chmod(path.stat().st_mode | stat.S_IEXEC)


def machine_files(include_nginx: bool) -> list[dict]:
    paths = [
        "/usr/share/nginx/html/brand-home.html",
        "/usr/share/nginx/html/methodology/index.html",
        "/usr/share/nginx/html/landing-media/hero-app.webp",
        "/usr/share/nginx/html/visuals/hero-sdr-mesh.jpg",
    ]
    if include_nginx:
        paths.extend(["/etc/nginx/conf.d/default.conf", "/etc/nginx/drupal-proxy.inc"])
    files = []
    for guest in paths:
        files.append({
            "guest_path": guest,
            "raw_value": base64.b64encode(f"live:{guest}".encode()).decode(),
        })
    return files


def run(args: list[str], env: dict[str, str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run([sys.executable, str(SCRIPT), *args], text=True, capture_output=True, env=env)


with tempfile.TemporaryDirectory() as tmp:
    tmp_path = Path(tmp)
    bindir = tmp_path / "bin"
    bindir.mkdir()
    state = tmp_path / "state.json"
    write_fake_flyctl(bindir / "flyctl", state)
    env = os.environ.copy()
    env["PATH"] = f"{bindir}:{env.get('PATH', '')}"

    missing = run(["sdr-mesh.app"], {**env, "PATH": "/usr/bin"})
    ok("dry-run fails when flyctl cannot read the machine", missing.returncode != 0)

    state.write_text(json.dumps({
        "machines": [{
            "id": "abc123",
            "config": {"files": machine_files(True)},
        }]
    }))
    dry = run(["sdr-mesh.app"], env)
    ok("dry-run reads the current machine", dry.returncode == 0, dry.stderr)
    ok("dry-run lists preserved landing media", "landing-media/hero-app.webp" in dry.stdout)
    ok("dry-run lists preserved visuals", "visuals/hero-sdr-mesh.jpg" in dry.stdout)
    ok("dry-run does not change the machine", json.loads(state.read_text()).get("updated") is not True)

    refused = run(["sdr-mesh.app", "--apply"], env)
    ok("apply without GS_ALLOW_FLY_UPDATE is refused", refused.returncode == 2)

    applied = run(["sdr-mesh.app", "--apply"], {**env, "GS_ALLOW_FLY_UPDATE": "1"})
    after = json.loads(state.read_text())["machines"][0]["config"]["files"]
    after_paths = [item["guest_path"] for item in after]
    ok("apply succeeds with the allow flag", applied.returncode == 0, applied.stderr + applied.stdout)
    ok("apply keeps landing media", "/usr/share/nginx/html/landing-media/hero-app.webp" in after_paths)
    ok("apply keeps visuals", "/usr/share/nginx/html/visuals/hero-sdr-mesh.jpg" in after_paths)
    ok("apply still has nginx machine files", "/etc/nginx/conf.d/default.conf" in after_paths)

print(f"FAILED {fails} of {count}" if fails else f"PASSED {count}")
sys.exit(1 if fails else 0)
