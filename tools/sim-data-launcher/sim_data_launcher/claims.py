"""Pure claim transitions. GitHub writes live in gitrepo.py."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

FINALIZE_SECTION = "99-finalize"
FOUNDATION_SECTION = "00-foundation"


def parse_stamp(value: str | None) -> datetime | None:
    if not value:
        return None
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def is_stale(entry: dict, now: datetime, minutes: int) -> bool:
    if entry.get("status") not in {"claimed", "paused"}:
        return False
    stamp = parse_stamp(entry.get("heartbeat_at")) or parse_stamp(entry.get("claimed_at"))
    if stamp is None:
        return True
    return now - stamp >= timedelta(minutes=minutes)


def others_unfinished(claims: dict, skip: set[str]) -> bool:
    for section_id, entry in claims["sections"].items():
        if section_id in skip:
            continue
        if entry.get("status") != "done":
            return True
    return False


def pick_section(
    claims: dict,
    order: list[str],
    login: str,
    now: datetime,
    prefer: str | None = None,
) -> tuple[str | None, str]:
    """Choose a section for this worker.

    A fresh section we already hold wins. Otherwise reclaim `prefer` if it is
    free or stale. Otherwise take the next free or stale section. Finalize
    waits until every other section is done.
    """
    minutes = int(claims.get("stale_after_minutes") or 120)
    held = [
        section_id
        for section_id in order
        if (entry := claims["sections"].get(section_id))
        and entry.get("status") in {"claimed", "paused"}
        and entry.get("claimed_by") == login
        and not is_stale(entry, now, minutes)
    ]
    if held:
        return held[0], "held"

    if prefer and prefer in claims["sections"]:
        entry = claims["sections"][prefer]
        if entry.get("status") != "done" and (
            entry.get("status") == "available"
            or is_stale(entry, now, minutes)
            or entry.get("claimed_by") in {None, login}
        ):
            return prefer, "prefer"

    skip_finalize = others_unfinished(claims, {FOUNDATION_SECTION, FINALIZE_SECTION})
    for section_id in order:
        if section_id == FOUNDATION_SECTION:
            continue
        if section_id == FINALIZE_SECTION and skip_finalize:
            continue
        entry = claims["sections"][section_id]
        if entry.get("status") == "done":
            continue
        if entry.get("status") in {"claimed", "paused"} and not is_stale(entry, now, minutes):
            continue
        return section_id, "claim"
    return None, "none"


def _touch(entry: dict, now: str, login: str) -> None:
    entry["claimed_by"] = login
    entry["claimed_at"] = entry.get("claimed_at") or now
    entry["heartbeat_at"] = now


def apply_claim(claims: dict, section_id: str, login: str, now: str, items_done: int) -> None:
    entry = claims["sections"][section_id]
    entry["status"] = "claimed"
    entry["paused_at"] = None
    entry["done_at"] = None
    entry["items_done"] = items_done
    _touch(entry, now, login)
    if entry["claimed_at"] is None:
        entry["claimed_at"] = now


def apply_heartbeat(claims: dict, section_id: str, login: str, now: str) -> None:
    entry = claims["sections"][section_id]
    if entry.get("claimed_by") != login or entry.get("status") not in {"claimed", "paused"}:
        raise PermissionError(f"{login} does not hold {section_id}")
    entry["heartbeat_at"] = now


def apply_pause(claims: dict, section_id: str, login: str, now: str, items_done: int) -> None:
    entry = claims["sections"][section_id]
    if entry.get("claimed_by") != login:
        raise PermissionError(f"{login} does not hold {section_id}")
    entry["status"] = "paused"
    entry["paused_at"] = now
    entry["heartbeat_at"] = now
    entry["items_done"] = items_done


def apply_release(claims: dict, section_id: str, login: str, items_done: int) -> None:
    entry = claims["sections"][section_id]
    if entry.get("claimed_by") not in {None, login}:
        raise PermissionError(f"{login} does not hold {section_id}")
    entry["status"] = "available"
    entry["claimed_by"] = None
    entry["claimed_at"] = None
    entry["heartbeat_at"] = None
    entry["paused_at"] = None
    entry["done_at"] = None
    entry["items_done"] = items_done


def apply_done(claims: dict, section_id: str, login: str, now: str, items_done: int) -> None:
    entry = claims["sections"][section_id]
    entry["status"] = "done"
    entry["claimed_by"] = login
    entry["done_at"] = now
    entry["heartbeat_at"] = now
    entry["paused_at"] = None
    entry["items_done"] = items_done
    entry["claimed_at"] = entry.get("claimed_at") or now
