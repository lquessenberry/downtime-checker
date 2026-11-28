"""Git and GitHub operations limited to the data branch."""

from __future__ import annotations

import json
import os
import subprocess
import threading
from pathlib import Path

from .safety import SafetyError, path_allowed, reset_allowed, scrub
from .validate import validate_claims_file
from .sections import (
    CLAIMS_PATH,
    DATA_BRANCH,
    GH_REPO,
    PROD_BRANCH,
    WILL_EMAIL,
    WILL_LOGIN,
    WILL_NAME,
)


class CommandResult:
    def __init__(self, returncode: int, stdout: str, stderr: str):
        self.returncode = returncode
        self.stdout = stdout
        self.stderr = stderr

    @property
    def ok(self) -> bool:
        return self.returncode == 0


def author_identity(login: str, git_name: str | None, git_email: str | None) -> tuple[str, str]:
    if login == WILL_LOGIN:
        return WILL_NAME, WILL_EMAIL
    if not git_name or not git_email:
        raise SafetyError(
            "Set git user.name and user.email in this clone. "
            "Lee uses Lee's name, not Will's."
        )
    if git_email == WILL_EMAIL or git_name == WILL_NAME:
        raise SafetyError("Refusing to author as Will for a different GitHub login.")
    return git_name, git_email


class GitRepo:
    def __init__(self, root: Path, identity: tuple[str, str], login: str):
        self.root = Path(root)
        self.identity = identity
        self.login = login
        self._lock = threading.Lock()
        self._prod_sha = self._read_prod_sha()

    def _env(self) -> dict[str, str]:
        env = os.environ.copy()
        env["GIT_TERMINAL_PROMPT"] = "0"
        env["GH_PROMPT_DISABLED"] = "1"
        env["GIT_PAGER"] = "cat"
        return env

    def _git(self, *args: str, identity: bool = False) -> CommandResult:
        if args and args[0] == "push":
            if any(flag in args for flag in ("--force", "-f", "--force-with-lease", "--mirror")):
                raise SafetyError("Force push is refused.")
            if "HEAD:data/simulators" not in args:
                raise SafetyError("Refusing a push that is not HEAD:data/simulators.")
        command = ["git", "-c", "commit.gpgsign=false"]
        if identity:
            command.extend(
                [
                    "-c",
                    f"user.name={self.identity[0]}",
                    "-c",
                    f"user.email={self.identity[1]}",
                ]
            )
        command.extend(["-C", str(self.root), *args])
        completed = subprocess.run(
            command,
            check=False,
            capture_output=True,
            text=True,
            env=self._env(),
        )
        return CommandResult(
            completed.returncode,
            scrub(completed.stdout),
            scrub(completed.stderr),
        )

    def branch(self) -> str:
        result = self._git("symbolic-ref", "--short", "HEAD")
        if not result.ok:
            raise SafetyError(result.stderr.strip() or "cannot read the branch")
        return result.stdout.strip()

    def upstream(self) -> str | None:
        result = self._git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}")
        if result.ok:
            return result.stdout.strip()
        # A single-branch clone can track data/simulators before @{u} resolves.
        if self.branch() != DATA_BRANCH:
            return None
        remote = self._git("config", "--get", f"branch.{DATA_BRANCH}.remote")
        merge = self._git("config", "--get", f"branch.{DATA_BRANCH}.merge")
        if not remote.ok or not merge.ok:
            return None
        merge_ref = merge.stdout.strip()
        remote_name = remote.stdout.strip()
        if merge_ref == f"refs/heads/{PROD_BRANCH}":
            return f"{remote_name}/{PROD_BRANCH}"
        if merge_ref == f"refs/heads/{DATA_BRANCH}":
            return f"{remote_name}/{DATA_BRANCH}"
        return None

    def assert_data_branch(self) -> None:
        from .safety import assert_data_branch

        assert_data_branch(self.branch(), self.upstream())
        if self.branch() == PROD_BRANCH:
            raise SafetyError("Checked out the production branch.")

    def _read_prod_sha(self) -> str | None:
        result = self._git("rev-parse", "--verify", PROD_BRANCH)
        if not result.ok:
            return None
        return result.stdout.strip()

    def assert_prod_unmoved(self) -> None:
        current = self._read_prod_sha()
        if self._prod_sha is not None and current != self._prod_sha:
            raise SafetyError("The local production branch moved. Stopping.")

    def require_auth(self) -> str:
        status = subprocess.run(
            ["gh", "auth", "status"],
            check=False,
            capture_output=True,
            text=True,
            env=self._env(),
        )
        if status.returncode != 0:
            raise SafetyError("gh auth status failed. Run gh auth login. Do not paste a token into a file.")
        user = subprocess.run(
            ["gh", "api", "user", "--jq", ".login"],
            check=False,
            capture_output=True,
            text=True,
            env=self._env(),
        )
        if user.returncode != 0 or not user.stdout.strip():
            raise SafetyError("Could not read the GitHub login.")
        return user.stdout.strip()

    def git_identity_config(self) -> tuple[str | None, str | None]:
        name = self._git("config", "--get", "user.name")
        email = self._git("config", "--get", "user.email")
        return (
            name.stdout.strip() or None,
            email.stdout.strip() or None,
        )

    def read_claims(self) -> dict:
        path = self.root / CLAIMS_PATH
        return json.loads(path.read_text(encoding="utf-8"))

    def write_claims(self, claims: dict) -> None:
        path = self.root / CLAIMS_PATH
        path.write_text(json.dumps(claims, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    def dirty_tracked(self) -> list[str]:
        result = self._git("status", "--porcelain")
        dirty = []
        for line in result.stdout.splitlines():
            if not line.strip():
                continue
            path = line[3:]
            if " -> " in path:
                path = path.split(" -> ", 1)[1]
            if line.startswith("??"):
                continue
            dirty.append(path.strip())
        return dirty

    def _fetch_data_branch(self) -> CommandResult:
        # Explicit refspec so a single-branch clone still updates origin/data/simulators
        # and never fetches the production branch.
        return self._git(
            "fetch",
            "origin",
            f"+refs/heads/{DATA_BRANCH}:refs/remotes/origin/{DATA_BRANCH}",
        )

    def sync(self) -> None:
        with self._lock:
            self._sync_unlocked()

    def _ensure_data_refspec(self) -> None:
        spec = f"+refs/heads/{DATA_BRANCH}:refs/remotes/origin/{DATA_BRANCH}"
        current = self._git("config", "--local", "--get-all", "remote.origin.fetch")
        if spec in current.stdout.splitlines():
            return
        added = self._git("config", "--local", "--add", "remote.origin.fetch", spec)
        if not added.ok:
            raise SafetyError(added.stderr.strip() or "could not store the data branch fetch refspec")

    def _sync_unlocked(self) -> None:
        self.assert_data_branch()
        self._ensure_data_refspec()
        fetched = self._fetch_data_branch()
        if not fetched.ok and "couldn't find remote ref" not in fetched.stderr:
            raise SafetyError(fetched.stderr.strip() or "git fetch failed")
        remote = self._git("rev-parse", "--verify", f"origin/{DATA_BRANCH}")
        if not remote.ok:
            return
        dirty = self.dirty_tracked()
        if dirty:
            raise SafetyError("Commit or stash tracked edits before sync: " + ", ".join(dirty[:8]))
        rebase = self._git("rebase", f"origin/{DATA_BRANCH}")
        if not rebase.ok:
            if self._git("rev-parse", "-q", "--verify", "REBASE_HEAD").ok:
                self._git("rebase", "--abort")
            raise SafetyError("Rebase failed and was aborted. Local commits were kept.")

    def commit_paths(self, paths: list[str], message: str) -> bool:
        with self._lock:
            return self._commit_unlocked(paths, message)

    def _commit_unlocked(self, paths: list[str], message: str) -> bool:
        self.assert_data_branch()
        if not paths:
            raise SafetyError("Refusing an empty commit.")
        for path in paths:
            if not path_allowed(path):
                raise SafetyError(f"Refusing to commit {path}")
        add = self._git("add", "--", *paths)
        if not add.ok:
            raise SafetyError(add.stderr.strip() or "git add failed")
        staged = [
            line.strip()
            for line in self._git("diff", "--cached", "--name-only").stdout.splitlines()
            if line.strip()
        ]
        for name in staged:
            if not path_allowed(name):
                self._git("restore", "--staged", "--", name)
                raise SafetyError(f"Refusing to commit {name}")
        if not staged:
            return False
        committed = self._git("commit", "-m", message, identity=True)
        if not committed.ok:
            raise SafetyError(committed.stderr.strip() or "git commit failed")
        return True

    def push(self) -> bool:
        with self._lock:
            return self._push_unlocked()

    def commit_and_push(self, paths: list[str], message: str) -> bool:
        with self._lock:
            committed = self._commit_unlocked(paths, message)
            if not committed:
                return True
            if self._push_unlocked():
                return True
            return self._recover_unlocked()

    def mutate_claims(self, mutator, message: str) -> bool:
        with self._lock:
            claims = self.read_claims()
            mutator(claims)
            self.write_claims(claims)
            errors = validate_claims_file(self.root)
            if errors:
                self._git("checkout", "--", CLAIMS_PATH)
                raise SafetyError("CLAIMS.json failed validation. The edit was not committed.")
            committed = self._commit_unlocked([CLAIMS_PATH], message)
            if not committed:
                return True
            if self._push_unlocked():
                return True
            return self._recover_unlocked()

    def _push_unlocked(self) -> bool:
        self.assert_data_branch()
        pushed = self._git("push", "-u", "origin", "HEAD:data/simulators")
        self.assert_prod_unmoved()
        if not pushed.ok:
            return False
        local = self._git("rev-parse", "HEAD").stdout.strip()
        remote = subprocess.run(
            ["git", "-C", str(self.root), "ls-remote", "origin", f"refs/heads/{DATA_BRANCH}"],
            check=False,
            capture_output=True,
            text=True,
            env=self._env(),
        )
        token = remote.stdout.split()
        if remote.returncode != 0 or not token or token[0] != local:
            raise SafetyError("origin/data/simulators does not match HEAD after push. Stopping.")
        upstream = self.upstream()
        if upstream != f"origin/{DATA_BRANCH}":
            raise SafetyError(f"Upstream is {upstream}, not origin/{DATA_BRANCH}.")
        return True

    def unpushed_files(self) -> list[str]:
        remote = self._git("rev-parse", "--verify", f"origin/{DATA_BRANCH}")
        if not remote.ok:
            listed = self._git("log", "--name-only", "--pretty=format:")
            return [line.strip() for line in listed.stdout.splitlines() if line.strip()]
        result = self._git("diff", "--name-only", f"origin/{DATA_BRANCH}...HEAD")
        if not result.ok:
            return [CLAIMS_PATH, "UNVERIFIED"]
        return [line.strip() for line in result.stdout.splitlines() if line.strip()]

    def recover_failed_push(self) -> bool:
        """Rebase and push. Reset only when the unpushed commit is claims-only."""
        with self._lock:
            return self._recover_unlocked()

    def _recover_unlocked(self) -> bool:
        self.assert_data_branch()
        self._fetch_data_branch()
        remote = self._git("rev-parse", "--verify", f"origin/{DATA_BRANCH}")
        if not remote.ok:
            raise SafetyError("Push failed and origin/data/simulators does not exist yet.")
        rebase = self._git("rebase", f"origin/{DATA_BRANCH}")
        if not rebase.ok:
            if self._git("rev-parse", "-q", "--verify", "REBASE_HEAD").ok:
                self._git("rebase", "--abort")
            if reset_allowed(self.unpushed_files(), self.dirty_tracked()):
                reset = self._git("reset", "--hard", f"origin/{DATA_BRANCH}")
                if not reset.ok:
                    raise SafetyError("Could not return to origin/data/simulators.")
                return False
            raise SafetyError(
                "Push raced and rebase failed. The local commit was kept. "
                "No files were deleted."
            )
        return self._push_unlocked()

    def claim_lost(self, section_id: str) -> bool:
        claims = self.read_claims()
        entry = claims["sections"].get(section_id) or {}
        return entry.get("claimed_by") != self.login or entry.get("status") not in {"claimed", "paused"}


def gh_repo_args() -> list[str]:
    return ["-R", GH_REPO]
