"""Branch guards, path allowlist, and public-education content checks."""

from __future__ import annotations

import re

from .sections import CLAIMS_PATH, DATA_BRANCH, PLAN_PATH, PROD_BRANCH

BANNED_PATTERNS = [
    re.compile(pattern, re.IGNORECASE)
    for pattern in (
        r"\bld\s*50\b",
        r"\blc\s*50\b",
        r"\blct\s*50\b",
        r"\bid\s*50\b",
        r"infectious dose",
        r"lethal concentration",
        r"lethal dose",
        r"mg\s*/\s*m\s*[³3]",
        r"µg\s*/\s*kg",
        r"ug\s*/\s*kg",
        r"\d+\s*(mg|ml|µg|ug|mcg)\b",
        r"\d+\s*ppm\b",
        r"\bsynthesis\b",
        r"\bprecursors?\b",
        r"\bculturing\b",
        r"culture medium",
        r"\bweaponi[sz]",
        r"\baerosoli[sz]",
        r"dissemination device",
        r"gain[- ]of[- ]function",
        r"how to make",
        r"how to produce",
        r"source[- ]term",
        r"strain selection",
        r"\bstabilization\b",
        r"\benhancement\b",
        r"\bpfu\b",
        r"\bcfu\b",
    )
]

BANNED_KEYS = {
    "ld50",
    "lc50",
    "lct50",
    "id50",
    "infectious_dose",
    "lethal_concentration",
    "lethal_dose",
    "dose",
    "dosage",
    "synthesis",
    "precursor",
    "precursors",
    "culturing",
    "weaponization",
    "aerosolization",
    "dissemination",
    "source_term",
    "yield",
}

TOKEN_PATTERNS = [
    re.compile(r"ghp_[A-Za-z0-9]+"),
    re.compile(r"github_pat_[A-Za-z0-9_]+"),
    re.compile(r"(?i)(token|password|secret|cookie)\s*[=:]\s*\S+"),
]


class SafetyError(RuntimeError):
    """Raised when an action could touch production or forbidden content."""


def scrub(text: str) -> str:
    cleaned = text
    for pattern in TOKEN_PATTERNS:
        cleaned = pattern.sub("[redacted]", cleaned)
    for pattern in BANNED_PATTERNS:
        cleaned = pattern.sub("[removed]", cleaned)
    if len(cleaned) > 500:
        cleaned = cleaned[:500] + "…"
    return cleaned


def forbidden_text(text: str) -> bool:
    return any(pattern.search(text) for pattern in BANNED_PATTERNS)


def assert_data_branch(branch: str, upstream: str | None) -> None:
    if branch != DATA_BRANCH:
        raise SafetyError(f"Refusing to work on branch {branch}. Checkout {DATA_BRANCH}.")
    if branch == PROD_BRANCH:
        raise SafetyError("Refusing to work on the production branch.")
    if upstream and upstream != f"origin/{DATA_BRANCH}":
        raise SafetyError(f"Refusing upstream {upstream}.")
    if upstream and PROD_BRANCH in upstream:
        raise SafetyError("Refusing an upstream that points at production.")


def path_allowed(path: str) -> bool:
    norm = path.replace("\\", "/").lstrip("./")
    if norm.startswith("globalstatus/data/") and not norm.startswith("globalstatus/data-sim/"):
        return False
    if norm.startswith(".github/") or norm == ".github":
        return False
    if norm.startswith("tools/sim-data-launcher/.local/"):
        return False
    if norm == "tools/sim-data-launcher/config.json":
        return False
    if norm == PLAN_PATH:
        return True
    if norm.startswith("globalstatus/data-sim/"):
        return True
    if norm.startswith("tools/sim-data-launcher/"):
        return True
    return False


def reset_allowed(committed_files: list[str], dirty_tracked: list[str]) -> bool:
    """A hard reset is allowed only to drop a claims-only race, never item files."""
    if dirty_tracked:
        return False
    return set(committed_files) <= {CLAIMS_PATH}
