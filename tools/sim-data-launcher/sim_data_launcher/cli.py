"""Command line for the simulator data launcher."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .safety import SafetyError
from .state import acquire_lock, log_path, release_lock, worker_running, write_control
from .validate import validate_file
from .worker import (
    Control,
    Log,
    format_duration,
    next_prompt,
    open_repo,
    parse_duration,
    pause_or_release,
    run_work,
    snapshot,
)


def find_repo(start: Path | None = None) -> Path:
    here = start or Path(__file__).resolve()
    for candidate in [here, *here.parents]:
        if (candidate / "globalstatus" / "data-sim" / "catalog.json").is_file() and (candidate / ".git").exists():
            return candidate
    raise SystemExit("Could not find the downtime-checker checkout. Run this inside the clone.")


def _print_status(repo: Path) -> None:
    info = snapshot(repo)
    claim = info.get("claim") or {}
    print(f"branch: {info['branch']}")
    print(f"section: {info.get('section')}")
    print(f"title: {info.get('title')}")
    print(f"progress: {info['done']}/{info['total']}")
    print(f"claim status: {claim.get('status')}")
    print(f"claimed by: {claim.get('claimed_by')}")
    nxt = info.get("next_item")
    if nxt:
        print(f"next: {nxt['id']} — {nxt['name']}")
        print(f"file: {nxt.get('file')}")
    else:
        print("next: none")


def install_shortcuts(repo: Path) -> None:
    launcher = repo / "tools" / "sim-data-launcher" / "sim-data-launcher"
    icon = repo / "tools" / "sim-data-launcher" / "icons" / "sim-data-launcher.png"
    desktop = "\n".join(
        [
            "[Desktop Entry]",
            "Version=1.0",
            "Type=Application",
            "Name=Simulator Data Launcher",
            "Comment=Start, pause, or resume the simulator data compile",
            f"Exec={launcher} gui",
            f"Path={repo}",
            f"Icon={icon}",
            "Terminal=false",
            "Categories=Utility;",
            "StartupNotify=true",
            "",
        ]
    )
    targets = [
        Path.home() / "Desktop" / "Simulator Data Launcher.desktop",
        Path.home() / ".local" / "share" / "applications" / "sim-data-launcher.desktop",
    ]
    if sys.platform.startswith("linux"):
        if icon.is_file():
            theme_icon = Path.home() / ".local/share/icons/hicolor/512x512/apps/sim-data-launcher.png"
            theme_icon.parent.mkdir(parents=True, exist_ok=True)
            theme_icon.write_bytes(icon.read_bytes())
        for target in targets:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(desktop, encoding="utf-8")
            target.chmod(0o755)
            print(f"Installed {target}")
        return
    print("This install command writes the Linux .desktop files.")
    print("On macOS, run shortcuts/sim-data-launcher.command (right-click Open once if Gatekeeper asks).")
    print("On Windows, run shortcuts/sim-data-launcher.bat. It tries py -3, then python.")


def _add_duration(parser: argparse.ArgumentParser) -> None:
    parser.add_argument(
        "--for",
        dest="duration",
        default=None,
        help="Stop after this long, for example 2h30m or 2:30. 0 runs until Pause.",
    )


def _duration_seconds(text: str | None) -> int:
    if not text:
        return 0
    try:
        return parse_duration(text)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="sim-data-launcher")
    parser.add_argument("--repo", type=Path, default=None)
    sub = parser.add_subparsers(dest="cmd", required=True)
    _add_duration(sub.add_parser("gui"))
    _add_duration(sub.add_parser("start"))
    _add_duration(sub.add_parser("resume"))
    sub.add_parser("pause")
    sub.add_parser("release")
    sub.add_parser("status")
    sub.add_parser("prompt")
    sub.add_parser("mark-done")
    sub.add_parser("install")
    check = sub.add_parser("validate")
    check.add_argument("path")
    check.add_argument("--schema", required=True)
    check.add_argument("--kind", default=None)
    args = parser.parse_args(argv)
    repo = (args.repo or find_repo()).resolve()

    if args.cmd == "install":
        install_shortcuts(repo)
        return 0
    if args.cmd == "status":
        _print_status(repo)
        return 0
    if args.cmd == "prompt":
        text = next_prompt(repo)
        if not text:
            print("No claimed section with a remaining item.")
            return 1
        print(text, end="")
        return 0
    if args.cmd == "mark-done":
        from .worker import mark_current_done

        log = Log(log_path(repo))
        try:
            return 0 if mark_current_done(repo, log) else 1
        except SafetyError as exc:
            print(exc)
            return 1
    if args.cmd == "validate":
        errors = validate_file(repo, args.path, args.schema, kind=args.kind)
        if errors:
            for error in errors:
                print(error)
            return 1
        print("valid")
        return 0

    log = Log(log_path(repo))
    if args.cmd == "gui":
        from .gui import launch

        try:
            launch(repo, duration_seconds=_duration_seconds(getattr(args, "duration", None)))
        except SafetyError as exc:
            print(exc)
            return 1
        return 0
    if args.cmd == "pause":
        if worker_running(repo):
            write_control(repo, "pause")
            print("Pause requested. The current item will finish, then the claim is held.")
            return 0
        if not acquire_lock(repo):
            write_control(repo, "pause")
            print("Pause requested.")
            return 0
        try:
            pause_or_release(repo, log, release=False)
        except SafetyError as exc:
            print(exc)
            return 1
        finally:
            release_lock(repo)
        return 0
    if args.cmd == "release":
        if worker_running(repo):
            write_control(repo, "release")
            print("Release requested. The current item will finish, then the section is available.")
            return 0
        if not acquire_lock(repo):
            write_control(repo, "release")
            return 0
        try:
            pause_or_release(repo, log, release=True)
        except SafetyError as exc:
            print(exc)
            return 1
        finally:
            release_lock(repo)
        return 0

    if worker_running(repo) or not acquire_lock(repo):
        print("The launcher is already running.")
        return 1
    try:
        prefer = None
        if args.cmd == "resume":
            prefer = snapshot(repo).get("section")
        control = Control()
        seconds = _duration_seconds(getattr(args, "duration", None))
        control.arm(seconds)
        if seconds:
            print(f"Running for {format_duration(seconds)}, then stopping.")
        try:
            open_repo(repo)
            run_work(repo, log, control, prefer=prefer)
        except SafetyError as exc:
            print(exc)
            return 1
    finally:
        release_lock(repo)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
