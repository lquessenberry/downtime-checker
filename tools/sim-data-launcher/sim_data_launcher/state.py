"""Local launcher state. This directory is gitignored."""

from __future__ import annotations

import json
import os
from pathlib import Path


def local_dir(repo: Path) -> Path:
    path = repo / "tools" / "sim-data-launcher" / ".local"
    path.mkdir(parents=True, exist_ok=True)
    return path


def state_path(repo: Path) -> Path:
    return local_dir(repo) / "state.json"


def load_state(repo: Path) -> dict:
    path = state_path(repo)
    if not path.is_file():
        return {"section": None, "item_id": None, "mode": "idle", "updated_at": None}
    return json.loads(path.read_text(encoding="utf-8"))


def save_state(repo: Path, **fields: object) -> dict:
    state = load_state(repo)
    state.update(fields)
    path = state_path(repo)
    path.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    return state


def control_path(repo: Path) -> Path:
    return local_dir(repo) / "control.json"


def write_control(repo: Path, action: str) -> None:
    path = control_path(repo)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"action": action}) + "\n", encoding="utf-8")


def read_control(repo: Path) -> str | None:
    path = control_path(repo)
    if not path.is_file():
        return None
    try:
        action = json.loads(path.read_text(encoding="utf-8")).get("action")
    except json.JSONDecodeError:
        action = None
    path.unlink(missing_ok=True)
    return action


def log_path(repo: Path) -> Path:
    return local_dir(repo) / "launcher.log"


def config_path(repo: Path) -> Path:
    return repo / "tools" / "sim-data-launcher" / "config.json"


def load_config(repo: Path) -> dict:
    defaults = {
        "agent_command": "",
        "poll_seconds": 5,
        "heartbeat_minutes": 5,
        "max_agent_attempts": 2,
        "mirror_issues": True,
    }
    path = config_path(repo)
    if not path.is_file():
        return defaults
    loaded = json.loads(path.read_text(encoding="utf-8"))
    defaults.update(loaded)
    return defaults


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False
    return True


def acquire_lock(repo: Path) -> bool:
    path = local_dir(repo) / "launcher.pid"
    if path.exists():
        try:
            pid = int(path.read_text(encoding="utf-8").strip())
        except ValueError:
            pid = -1
        if pid_alive(pid) and pid != os.getpid():
            return False
    path.write_text(str(os.getpid()), encoding="utf-8")
    return True


def release_lock(repo: Path) -> None:
    path = local_dir(repo) / "launcher.pid"
    if path.exists() and path.read_text(encoding="utf-8").strip() == str(os.getpid()):
        path.unlink()


def worker_running(repo: Path) -> bool:
    path = local_dir(repo) / "launcher.pid"
    if not path.exists():
        return False
    try:
        pid = int(path.read_text(encoding="utf-8").strip())
    except ValueError:
        return False
    return pid_alive(pid) and pid != os.getpid()
