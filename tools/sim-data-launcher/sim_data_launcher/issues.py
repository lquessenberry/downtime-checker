"""Optional GitHub issue mirror. CLAIMS.json stays authoritative."""

from __future__ import annotations

import json
import subprocess

from .gitrepo import gh_repo_args
from .safety import scrub


def mirror_issue(section_id: str, entry: dict, log) -> None:
    title = f"sim-data: {section_id}"
    body = "\n".join(
        [
            f"Section: {section_id}",
            f"Status: {entry.get('status')}",
            f"Claimed by: {entry.get('claimed_by')}",
            f"Heartbeat: {entry.get('heartbeat_at')}",
            f"Items: {entry.get('items_done')}/{entry.get('items_total')}",
            "",
            "CLAIMS.json on data/simulators is the source of truth.",
        ]
    )
    try:
        listed = subprocess.run(
            ["gh", "issue", "list", *gh_repo_args(), "--state", "all", "--limit", "50", "--search", f"{title} in:title", "--json", "number,title"],
            check=False,
            capture_output=True,
            text=True,
        )
        if listed.returncode != 0:
            log("Issue mirror skipped.")
            return
        issues = json.loads(listed.stdout or "[]")
        number = next((item["number"] for item in issues if item.get("title") == title), None)
        if number is None:
            created = subprocess.run(
                ["gh", "issue", "create", *gh_repo_args(), "--title", title, "--body", body],
                check=False,
                capture_output=True,
                text=True,
            )
            if created.returncode != 0:
                log("Issue mirror skipped.")
                return
            log(f"Opened tracking issue for {section_id}.")
            number = _number_from_url(created.stdout)
        else:
            edited = subprocess.run(
                ["gh", "issue", "edit", str(number), *gh_repo_args(), "--body", body],
                check=False,
                capture_output=True,
                text=True,
            )
            if edited.returncode != 0:
                log("Issue mirror update skipped.")
                return
        if number is not None and entry.get("status"):
            subprocess.run(
                ["gh", "issue", "edit", str(number), *gh_repo_args(), "--add-label", entry["status"]],
                check=False,
                capture_output=True,
                text=True,
            )
    except (OSError, json.JSONDecodeError) as exc:
        log(f"Issue mirror skipped: {scrub(str(exc))}")


def _number_from_url(text: str) -> int | None:
    token = text.strip().rstrip("/").split("/")[-1]
    return int(token) if token.isdigit() else None
