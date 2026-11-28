"""Claim a section, then validate, commit, and push one item at a time."""

from __future__ import annotations

import json
import os
import re
import shlex
import signal
import subprocess
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

from . import claims as claims_mod
from . import progress as progress_mod
from .gitrepo import GitRepo, author_identity
from .issues import mirror_issue
from .prompt import build_prompt
from .safety import SafetyError, scrub
from .sections import CATALOG_PATH, CLAIMS_PATH, PROGRESS_PATH, utc_now
from .state import load_config, load_state, read_control, save_state, write_control
from .validate import validate_claims_file, validate_file, validate_index_file

HOLD_MESSAGE = (
    "Holding this section. If there is no heartbeat for 2 hours, "
    "the other worker may take it and finish the remaining items."
)


class Control:
    """Pause, release, and an optional run deadline.

    A deadline of None runs until Pause. When the deadline passes, pause is set
    so the claim is held and the window can close. The computer is not powered off.
    """

    def __init__(self) -> None:
        self.pause = False
        self.release = False
        self.deadline: float | None = None
        self.expired = False
        self._expiry_noted = False

    def arm(self, seconds: int) -> None:
        self.expired = False
        self._expiry_noted = False
        if seconds <= 0:
            self.deadline = None
            return
        self.deadline = time.monotonic() + seconds

    def remaining(self) -> float | None:
        if self.deadline is None:
            return None
        return self.deadline - time.monotonic()

    def timed_out(self) -> bool:
        if self.deadline is not None and time.monotonic() >= self.deadline:
            self.expired = True
            self.pause = True
        return self.expired

    def poll(self, repo: Path, log: Log | None = None) -> None:
        action = read_control(repo)
        if action == "pause":
            self.pause = True
        elif action == "release":
            self.release = True
        if not self.timed_out() or self._expiry_noted:
            return
        self._expiry_noted = True
        write_control(repo, "pause")
        if log is not None:
            log("Time is up. Stopping new work and holding the claim.")


def parse_duration(text: str | None) -> int:
    """Return seconds. 0 means no limit.

    Accepts 2h30m, 2h, 45m, 2:30, and '2 hours and 30 minutes'.
    """
    if text is None:
        return 0
    raw = " ".join(text.strip().lower().split())
    if raw in {"", "0", "0h", "0m", "0h0m", "0:00", "0:0"}:
        return 0
    clock = re.fullmatch(r"(\d+):(\d{1,2})", raw)
    if clock:
        hours = int(clock.group(1))
        minutes = int(clock.group(2))
        if minutes > 59:
            raise ValueError("Minutes must be 0–59 in H:MM. Example: 2h30m or 2:30.")
        return (hours * 60 + minutes) * 60
    cleaned = raw.replace("and", " ")
    cleaned = re.sub(r"hours?", "h", cleaned)
    cleaned = re.sub(r"minutes?", "m", cleaned)
    cleaned = re.sub(r"mins?", "m", cleaned)
    cleaned = " ".join(cleaned.split())
    match = re.fullmatch(r"(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?", cleaned)
    if not match or (match.group(1) is None and match.group(2) is None):
        raise ValueError("Use a duration like 2h30m, 2:30, or 45m. 0 means no limit.")
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    return hours * 3600 + minutes * 60


def format_duration(seconds: int) -> str:
    seconds = max(0, int(seconds))
    hours, rem = divmod(seconds, 3600)
    minutes, _secs = divmod(rem, 60)
    parts: list[str] = []
    if hours:
        parts.append(f"{hours} hour" + ("s" if hours != 1 else ""))
    if minutes or not hours:
        parts.append(f"{minutes} minute" + ("s" if minutes != 1 else ""))
    return " ".join(parts)


def format_clock(seconds: float) -> str:
    total = max(0, int(seconds))
    hours, rem = divmod(total, 3600)
    minutes, secs = divmod(rem, 60)
    return f"{hours}:{minutes:02d}:{secs:02d}"


class Log:
    def __init__(self, path: Path, listeners: list | None = None):
        self.path = path
        self.listeners = listeners or []
        self.path.parent.mkdir(parents=True, exist_ok=True)

    def __call__(self, message: str) -> None:
        line = f"{utc_now()} {scrub(message)}"
        with self.path.open("a", encoding="utf-8") as handle:
            handle.write(line + "\n")
        for listener in self.listeners:
            listener(line)


def load_catalog(repo: Path) -> dict:
    return json.loads((repo / CATALOG_PATH).read_text(encoding="utf-8"))


def section_map(catalog: dict) -> dict[str, dict]:
    return {section["id"]: section for section in catalog["sections"]}


def open_repo(repo: Path) -> GitRepo:
    git = GitRepo(repo, ("pending", "pending@example.com"), "pending")
    login = git.require_auth()
    name, email = git.git_identity_config()
    identity = author_identity(login, name, email)
    git.login = login
    git.identity = identity
    git.assert_data_branch()
    return git


def snapshot(repo: Path) -> dict:
    catalog = load_catalog(repo)
    claims = json.loads((repo / CLAIMS_PATH).read_text(encoding="utf-8"))
    progress = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
    state = load_state(repo)
    sections = section_map(catalog)
    current = state.get("section")
    entry = claims["sections"].get(current or "", {})
    done, total = (0, 0)
    nxt = None
    if current and current in sections:
        done, total = progress_mod.count_checked(progress, current)
        for item in sections[current]["items"]:
            if not progress_mod.is_checked(progress, current, item["id"]):
                nxt = item
                break
    return {
        "branch": DATA_BRANCH_NAME(repo),
        "section": current,
        "claim": entry,
        "done": done,
        "total": total,
        "next_item": nxt,
        "state": state,
        "title": sections.get(current, {}).get("title") if current else None,
    }


def DATA_BRANCH_NAME(repo: Path) -> str:
    from .gitrepo import GitRepo as _Git

    probe = _Git(repo, ("x", "x@example.com"), "x")
    try:
        return probe.branch()
    except SafetyError:
        return "unknown"


def next_prompt(repo: Path) -> str | None:
    info = snapshot(repo)
    section_id = info["section"]
    item = info["next_item"]
    if not section_id or not item:
        return None
    section = section_map(load_catalog(repo))[section_id]
    return build_prompt(section, item)


def _mirror(repo: Path, git: GitRepo, section_id: str, log: Log) -> None:
    if not load_config(repo).get("mirror_issues", True):
        return
    entry = git.read_claims()["sections"][section_id]
    mirror_issue(section_id, entry, log)


def _checked_count(repo: Path, section_id: str) -> int:
    text = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
    done, _total = progress_mod.count_checked(text, section_id)
    return done


def claim_section(repo: Path, git: GitRepo, log: Log, prefer: str | None) -> str | None:
    catalog = load_catalog(repo)
    order = [section["id"] for section in catalog["sections"]]
    for _attempt in range(3):
        git.sync()
        now_dt = datetime.now(timezone.utc)
        chosen, reason = claims_mod.pick_section(
            git.read_claims(),
            order,
            git.login,
            now_dt,
            prefer=prefer,
        )
        if chosen is None:
            log("No free section. Every section is done or held.")
            return None
        now = utc_now()
        done = _checked_count(repo, chosen)

        def mutate(claims: dict, section_id: str = chosen, stamp: str = now, items_done: int = done) -> None:
            claims_mod.apply_claim(claims, section_id, git.login, stamp, items_done)

        log(f"Claiming {chosen} ({reason}).")
        kept = git.mutate_claims(mutate, f"chore(claims): claim {chosen} as {git.login}")
        if not kept:
            log("That claim lost a race. Picking again.")
            continue
        remote = git.read_claims()["sections"][chosen]
        if remote.get("claimed_by") != git.login or remote.get("status") != "claimed":
            log(f"{chosen} is no longer ours. Picking again.")
            continue
        _mirror(repo, git, chosen, log)
        save_state(repo, section=chosen, item_id=None, mode="running", updated_at=now)
        return chosen
    log("Stopped after repeated claim races.")
    return None


def _commit_item(repo: Path, git: GitRepo, section: dict, item: dict, log: Log) -> None:
    rel = item.get("file")
    schema = item.get("schema") or section.get("schema")
    if rel and schema:
        errors = validate_file(repo, rel, schema, kind=section["kind"], item=item)
        if errors:
            raise SafetyError("Not committed. " + "; ".join(errors[:4]))
    text = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
    updated = progress_mod.set_checked(text, section["id"], item["id"], True)
    (repo / PROGRESS_PATH).write_text(updated, encoding="utf-8")
    done, total = progress_mod.count_checked(updated, section["id"])

    def mutate(claims: dict) -> None:
        entry = claims["sections"][section["id"]]
        if entry.get("claimed_by") != git.login:
            raise PermissionError("claim lost")
        entry["items_done"] = done
        entry["heartbeat_at"] = utc_now()

    # Item file and progress land with the claim count in one commit.
    claims = git.read_claims()
    try:
        mutate(claims)
    except PermissionError as exc:
        raise SafetyError("The claim was lost before commit. The item file was left in place.") from exc
    git.write_claims(claims)
    errors = validate_claims_file(repo)
    if errors:
        raise SafetyError("CLAIMS.json failed validation. Nothing was committed.")
    paths = [PROGRESS_PATH, CLAIMS_PATH]
    if rel:
        paths.insert(0, rel)
    message = f"data({section['id']}): add {item['id']}"
    if not git.commit_and_push(paths, message):
        raise SafetyError("The item commit could not be pushed. Local work was kept.")
    log(f"Pushed {item['id']} ({done}/{total}).")
    _mirror(repo, git, section["id"], log)


def _finish_section(repo: Path, git: GitRepo, section: dict, log: Log) -> None:
    _write_section_indexes(repo, section)
    for rel in _index_list(section):
        errors = validate_index_file(repo, rel)
        if errors:
            raise SafetyError("Index failed validation. " + "; ".join(errors[:3]))
    now = utc_now()
    total = len(section["items"])

    def mutate(claims: dict) -> None:
        claims_mod.apply_done(claims, section["id"], git.login, now, total)

    paths = [PROGRESS_PATH, CLAIMS_PATH, *_index_list(section)]
    claims = git.read_claims()
    mutate(claims)
    git.write_claims(claims)
    if not git.commit_and_push(paths, f"data({section['id']}): complete section ({total}/{total})"):
        raise SafetyError("Could not push the section completion commit.")
    log(f"Completed {section['id']} ({total}/{total}).")
    _mirror(repo, git, section["id"], log)


def _index_list(section: dict) -> list[str]:
    if section.get("indexes"):
        return list(section["indexes"])
    if section.get("index"):
        return [section["index"]]
    return []


def _write_section_indexes(repo: Path, section: dict) -> None:
    notes = section.get("index_notes") or {}
    for rel in _index_list(section):
        parent = str(Path(rel).parent)
        grouped = []
        for item in section["items"]:
            if not item.get("file"):
                continue
            if str(Path(item["file"]).parent) == parent:
                grouped.append({"id": item["id"], "name": item["name"], "file": Path(item["file"]).name})
        payload = {"schema_version": 1, "section": section["id"], "items": grouped}
        if rel in notes:
            payload["note"] = notes[rel]
        path = repo / rel
        path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _stop_process(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    try:
        os.killpg(proc.pid, signal.SIGTERM)
    except (ProcessLookupError, PermissionError):
        proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            proc.kill()
        proc.wait(timeout=5)


def _run_agent(repo: Path, command: str, section: dict, item: dict, control: Control, log: Log) -> int:
    prompt_path = repo / "tools" / "sim-data-launcher" / ".local" / "prompts" / f"{section['id']}-{item['id']}.md"
    prompt_path.parent.mkdir(parents=True, exist_ok=True)
    prompt_path.write_text(build_prompt(section, item), encoding="utf-8")
    output = str((repo / item["file"]).resolve()) if item.get("file") else ""
    schema = str((repo / (item.get("schema") or section.get("schema") or "")).resolve())
    replacements = {
        "{id}": item["id"],
        "{name}": item["name"],
        "{section}": section["id"],
        "{output}": output,
        "{schema}": schema,
        "{prompt_file}": str(prompt_path),
    }
    text = command
    for key, value in replacements.items():
        text = text.replace(key, value)
    args = shlex.split(text)
    if not args:
        raise SafetyError("agent_command is empty.")
    control.poll(repo, log)
    if control.expired:
        log(f"Stopped the agent for {item['id']} because the timer ended.")
        return 1
    proc = subprocess.Popen(args, cwd=repo, start_new_session=True)
    try:
        while True:
            try:
                return proc.wait(timeout=0.4) or 0
            except subprocess.TimeoutExpired:
                control.poll(repo, log)
                if control.expired:
                    _stop_process(proc)
                    log(f"Stopped the agent for {item['id']} because the timer ended.")
                    return proc.returncode if proc.returncode is not None else 1
    finally:
        if proc.poll() is None and control.expired:
            _stop_process(proc)


def _sleep_until(control: Control, repo: Path, log: Log, seconds: float) -> None:
    end = time.monotonic() + max(0.0, seconds)
    while True:
        control.poll(repo, log)
        if control.pause or control.release or control.expired:
            return
        left = end - time.monotonic()
        if control.deadline is not None:
            left = min(left, control.deadline - time.monotonic())
        if left <= 0:
            return
        time.sleep(min(0.5, left))


def _wait_for_item(repo: Path, git: GitRepo, section: dict, item: dict, control: Control, log: Log) -> bool:
    config = load_config(repo)
    command = (config.get("agent_command") or "").strip()
    attempts = int(config.get("max_agent_attempts") or 2)
    poll = max(1, int(config.get("poll_seconds") or 5))
    if command:
        for attempt in range(1, attempts + 1):
            control.poll(repo, log)
            if control.pause or control.release or control.expired:
                return _file_ready(repo, section, item)
            log(f"Running agent for {item['id']} (attempt {attempt}/{attempts}).")
            code = _run_agent(repo, command, section, item, control, log)
            if control.expired:
                return _file_ready(repo, section, item)
            if code != 0:
                log(f"Agent exited {code} for {item['id']}.")
            if _file_ready(repo, section, item):
                return True
            log(f"{item['id']} is not valid yet.")
        log(f"Stopped on {item['id']}. The claim is still held.")
        control.pause = True
        return False
    log(f"Next item: {item['name']} -> {item.get('file')}")
    log("Coordinator mode. Write that file, or set agent_command in config.json.")
    announced = False
    while True:
        control.poll(repo, log)
        if control.pause or control.release or control.expired:
            return _file_ready(repo, section, item)
        if _file_ready(repo, section, item):
            return True
        if not announced:
            errors = _file_errors(repo, section, item)
            if errors and not errors[0].startswith("file is missing"):
                log(f"{item['id']} is not valid yet: " + "; ".join(errors[:3]))
                announced = True
        if git.claim_lost(section["id"]):
            raise SafetyError(f"Lost the claim on {section['id']}.")
        _sleep_until(control, repo, log, poll)


def _file_errors(repo: Path, section: dict, item: dict) -> list[str]:
    rel = item.get("file")
    schema = item.get("schema") or section.get("schema")
    if not rel or not schema:
        return []
    return validate_file(repo, rel, schema, kind=section["kind"], item=item)


def _is_tracked(repo: Path, rel: str) -> bool:
    result = subprocess.run(
        ["git", "-C", str(repo), "ls-files", "--error-unmatch", "--", rel],
        check=False,
        capture_output=True,
        text=True,
    )
    return result.returncode == 0


def _all_tracked(repo: Path, section: dict) -> bool:
    return all(not item.get("file") or _is_tracked(repo, item["file"]) for item in section["items"])


def _file_ready(repo: Path, section: dict, item: dict) -> bool:
    if not item.get("file"):
        return False
    return not _file_errors(repo, section, item)


def _set_hold(repo: Path, git: GitRepo, section_id: str, log: Log, release: bool) -> None:
    done = _checked_count(repo, section_id)
    now = utc_now()
    if release:
        def mutate(claims: dict) -> None:
            claims_mod.apply_release(claims, section_id, git.login, done)

        message = f"chore(claims): release {section_id}"
        mode = "idle"
        log(f"Released {section_id}. Someone else can claim the remaining items.")
    else:
        def mutate(claims: dict) -> None:
            claims_mod.apply_pause(claims, section_id, git.login, now, done)

        message = f"chore(claims): pause {section_id}"
        mode = "paused"
        log(HOLD_MESSAGE)
    if not git.mutate_claims(mutate, message):
        raise SafetyError("Could not push the hold or release. Local files were kept.")
    save_state(repo, section=None if release else section_id, item_id=None, mode=mode, updated_at=now)
    _mirror(repo, git, section_id, log)


class Heartbeat(threading.Thread):
    def __init__(self, git: GitRepo, repo: Path, section_id: str, minutes: int, log: Log):
        super().__init__(daemon=True)
        self.git = git
        self.repo = repo
        self.section_id = section_id
        self.minutes = max(1, minutes)
        self.log = log
        self.stop_event = threading.Event()
        self.lost = False

    def run(self) -> None:
        while not self.stop_event.wait(self.minutes * 60):
            try:
                now = utc_now()

                def mutate(claims: dict, stamp: str = now) -> None:
                    claims_mod.apply_heartbeat(claims, self.section_id, self.git.login, stamp)

                if not self.git.mutate_claims(mutate, f"chore(claims): heartbeat {self.section_id}"):
                    self.lost = True
                    self.log("Heartbeat lost a push race.")
                    return
                _mirror(self.repo, self.git, self.section_id, self.log)
            except (SafetyError, PermissionError) as exc:
                self.lost = True
                self.log(scrub(str(exc)))
                return


def run_work(repo: Path, log: Log, control: Control, prefer: str | None = None) -> None:
    git = open_repo(repo)
    log(f"GitHub login {git.login}. Branch {git.branch()}.")
    config = load_config(repo)
    section_id = claim_section(repo, git, log, prefer)
    if not section_id:
        save_state(repo, mode="idle", updated_at=utc_now())
        return
    section = section_map(load_catalog(repo))[section_id]
    control.poll(repo, log)
    if control.expired or control.pause or control.release:
        _set_hold(repo, git, section_id, log, release=control.release)
        return
    heart = Heartbeat(git, repo, section_id, int(config.get("heartbeat_minutes") or 5), log)
    heart.start()
    try:
        if section["kind"] == "finalize":
            control.poll(repo, log)
            if control.expired or control.pause or control.release:
                _set_hold(repo, git, section_id, log, release=control.release)
                return
            _run_finalize(repo, git, section, log)
            save_state(repo, section=None, item_id=None, mode="idle", updated_at=utc_now())
            return
        progress = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
        for item in section["items"]:
            control.poll(repo, log)
            if control.expired or control.pause or control.release:
                checked = progress_mod.is_checked(progress, section_id, item["id"])
                ready = _file_ready(repo, section, item)
                tracked = bool(item.get("file")) and _is_tracked(repo, item["file"])
                if checked and ready and tracked:
                    continue
                break
            if heart.lost:
                raise SafetyError("Heartbeat reported the claim was lost.")
            checked = progress_mod.is_checked(progress, section_id, item["id"])
            ready = _file_ready(repo, section, item)
            tracked = bool(item.get("file")) and _is_tracked(repo, item["file"])
            if checked and ready and tracked:
                continue
            if checked and not ready:
                raise SafetyError(f"{item['id']} is checked in PROGRESS.md but the file is missing or invalid.")
            if ready:
                _commit_item(repo, git, section, item, log)
                progress = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
                continue
            save_state(repo, section=section_id, item_id=item["id"], mode="running", updated_at=utc_now())
            prompt_path = repo / "tools" / "sim-data-launcher" / ".local" / "prompts" / "current.md"
            prompt_path.parent.mkdir(parents=True, exist_ok=True)
            prompt_path.write_text(build_prompt(section, item), encoding="utf-8")
            if not _wait_for_item(repo, git, section, item, control, log):
                break
            if _file_ready(repo, section, item):
                _commit_item(repo, git, section, item, log)
                progress = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
            if control.pause or control.release:
                break
        progress = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
        done, total = progress_mod.count_checked(progress, section_id)
        if done == total and _all_tracked(repo, section) and not control.release:
            _finish_section(repo, git, section, log)
            save_state(repo, section=None, item_id=None, mode="idle", updated_at=utc_now())
            return
        _set_hold(repo, git, section_id, log, release=control.release)
    finally:
        heart.stop_event.set()


def _run_finalize(repo: Path, git: GitRepo, section: dict, log: Log) -> None:
    _write_root_indexes(repo, load_catalog(repo))
    report = _build_report(repo, git)
    report_path = repo / "globalstatus" / "data-sim" / "REPORT.md"
    report_path.write_text(report, encoding="utf-8")
    from .safety import forbidden_text

    if forbidden_text(report):
        report_path.unlink(missing_ok=True)
        raise SafetyError("The report was discarded because it failed the content check.")
    text = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
    for item in section["items"]:
        text = progress_mod.set_checked(text, section["id"], item["id"], True)
    (repo / PROGRESS_PATH).write_text(text, encoding="utf-8")
    _finish_section(repo, git, section, log)


def _write_root_indexes(repo: Path, catalog: dict) -> None:
    groups = {
        "disease": "globalstatus/data-sim/diseases/index.json",
        "chemical": "globalstatus/data-sim/chem/index.json",
        "biological": "globalstatus/data-sim/bio/index.json",
        "geo": "globalstatus/data-sim/geo/index.json",
    }
    prefixes = {kind: str(Path(rel).parent) for kind, rel in groups.items()}
    for kind, rel in groups.items():
        items = []
        child_names = []
        for section in catalog["sections"]:
            if section["kind"] != kind:
                continue
            for item in section["items"]:
                if not item.get("file"):
                    continue
                file_rel = str(Path(item["file"]).relative_to(prefixes[kind]))
                child = Path(file_rel).parts[0]
                if child not in child_names:
                    child_names.append(child)
                items.append(
                    {
                        "id": item["id"],
                        "name": item["name"],
                        "file": file_rel,
                        "section": section["id"],
                    }
                )
        payload = {"schema_version": 1, "kind": kind, "sections": child_names, "items": items}
        (repo / rel).write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _build_report(repo: Path, git: GitRepo) -> str:
    catalog = load_catalog(repo)
    lines = [
        "# Simulator data report",
        "",
        "Illustrative simulation, not a prediction.",
        "",
        "This file is a completion inventory for `data/simulators`.",
        "Do not merge this branch into `feat/globalstatus-prod`.",
        "",
        "## Counts",
        "",
    ]
    dates: list[str] = []
    nulls: list[str] = []
    for section in catalog["sections"]:
        if section["kind"] in {"foundation", "finalize"}:
            continue
        lines.append(f"- {section['id']}: {len(section['items'])}/{len(section['items'])} ({section['title']})")
        authors = _authors(repo, section.get("folder") or "globalstatus/data-sim")
        lines.append(f"  - compiled by: {', '.join(authors) if authors else 'unknown'}")
        for item in section["items"]:
            rel = item.get("file")
            if not rel or not rel.endswith(".json"):
                continue
            path = repo / rel
            if not path.is_file():
                nulls.append(f"- {rel}: file missing")
                continue
            payload = json.loads(path.read_text(encoding="utf-8"))
            _collect_dates(payload, dates)
            missing = _null_keys(payload)
            if missing:
                nulls.append(f"- {rel}: " + ", ".join(missing[:12]))
    lines.extend(["", "## Source access dates", ""])
    if dates:
        lines.append(f"- earliest: {min(dates)}")
        lines.append(f"- latest: {max(dates)}")
    else:
        lines.append("- none recorded")
    lines.extend(["", "## Leftover null fields", ""])
    lines.extend(nulls or ["- none"])
    lines.append("")
    return "\n".join(lines)


def _authors(repo: Path, folder: str) -> list[str]:
    result = subprocess.run(
        ["git", "-C", str(repo), "log", "--format=%an", "--", folder],
        check=False,
        capture_output=True,
        text=True,
    )
    seen = []
    for name in result.stdout.splitlines():
        name = name.strip()
        if name and name not in seen:
            seen.append(name)
    return seen


def _collect_dates(node: object, dates: list[str]) -> None:
    if isinstance(node, dict):
        accessed = node.get("accessed")
        if isinstance(accessed, str):
            dates.append(accessed)
        for value in node.values():
            _collect_dates(value, dates)
    elif isinstance(node, list):
        for value in node:
            _collect_dates(value, dates)


def _null_keys(node: object, prefix: str = "") -> list[str]:
    found = []
    if isinstance(node, dict):
        for key, value in node.items():
            path = f"{prefix}.{key}" if prefix else key
            if value is None:
                found.append(path)
            else:
                found.extend(_null_keys(value, path))
    return found


def mark_current_done(repo: Path, log: Log) -> bool:
    """Validate and push the next open item if its file is already valid."""
    git = open_repo(repo)
    info = snapshot(repo)
    section_id = info.get("section")
    item = info.get("next_item")
    if not section_id or not item:
        log("No open item to mark done.")
        return False
    entry = git.read_claims()["sections"].get(section_id) or {}
    if entry.get("claimed_by") != git.login or entry.get("status") not in {"claimed", "paused"}:
        log("You do not hold this section, so the item was not committed.")
        return False
    section = section_map(load_catalog(repo))[section_id]
    errors = _file_errors(repo, section, item)
    if errors:
        log(f"{item['id']} is not valid yet.")
        return False
    _commit_item(repo, git, section, item, log)
    return True


def pause_or_release(repo: Path, log: Log, release: bool) -> None:
    """Used when the worker is not already running."""
    git = open_repo(repo)
    state = load_state(repo)
    claims = git.read_claims()
    section_id = state.get("section")
    held = [
        sid
        for sid, entry in claims["sections"].items()
        if entry.get("claimed_by") == git.login and entry.get("status") in {"claimed", "paused"}
    ]
    if section_id not in held:
        section_id = held[0] if held else None
    if not section_id:
        log("No section is held, so there is nothing to pause or release.")
        return
    git.sync()
    section = section_map(load_catalog(repo))[section_id]
    item_id = state.get("item_id")
    item = next((row for row in section["items"] if row["id"] == item_id), None)
    if item and _file_ready(repo, section, item):
        progress = (repo / PROGRESS_PATH).read_text(encoding="utf-8")
        if not progress_mod.is_checked(progress, section_id, item["id"]):
            _commit_item(repo, git, section, item, log)
    _set_hold(repo, git, section_id, log, release=release)
