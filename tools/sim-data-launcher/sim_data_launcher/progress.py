"""Read and update the checked boxes in PROGRESS.md."""

from __future__ import annotations

import re

HEADER = re.compile(r"^## ([A-Za-z0-9-]+) \((\d+)/(\d+)\)\s*$")
BOX = re.compile(r"^- \[([ x])\] ([a-z0-9-]+) — .+$")


class ProgressError(RuntimeError):
    pass


def parse(text: str) -> dict[str, dict[str, bool]]:
    sections: dict[str, dict[str, bool]] = {}
    current: str | None = None
    for line in text.splitlines():
        header = HEADER.match(line)
        if header:
            current = header.group(1)
            sections[current] = {}
            continue
        box = BOX.match(line)
        if box and current:
            sections[current][box.group(2)] = box.group(1) == "x"
    if not sections:
        raise ProgressError("PROGRESS.md has no sections")
    return sections


def is_checked(text: str, section_id: str, item_id: str) -> bool:
    sections = parse(text)
    if section_id not in sections or item_id not in sections[section_id]:
        raise ProgressError(f"{section_id}/{item_id} is not in PROGRESS.md")
    return sections[section_id][item_id]


def set_checked(text: str, section_id: str, item_id: str, checked: bool) -> str:
    lines = text.splitlines()
    current: str | None = None
    found = False
    mark = "x" if checked else " "
    section_start: int | None = None
    for index, line in enumerate(lines):
        header = HEADER.match(line)
        if header:
            if current == section_id and section_start is not None:
                _rewrite_count(lines, section_start, section_id)
            current = header.group(1)
            section_start = index
            continue
        if current != section_id:
            continue
        box = BOX.match(line)
        if box and box.group(2) == item_id:
            lines[index] = re.sub(r"^\- \[[ x]\]", f"- [{mark}]", line, count=1)
            found = True
    if current == section_id and section_start is not None:
        _rewrite_count(lines, section_start, section_id)
    if not found:
        raise ProgressError(f"{section_id}/{item_id} is not in PROGRESS.md")
    body = "\n".join(lines)
    if text.endswith("\n"):
        body += "\n"
    return body


def _rewrite_count(lines: list[str], header_index: int, section_id: str) -> None:
    done = 0
    total = 0
    for line in lines[header_index + 1 :]:
        if line.startswith("## "):
            break
        box = BOX.match(line)
        if box:
            total += 1
            if box.group(1) == "x":
                done += 1
    lines[header_index] = f"## {section_id} ({done}/{total})"


def count_checked(text: str, section_id: str) -> tuple[int, int]:
    sections = parse(text)
    items = sections.get(section_id)
    if items is None:
        raise ProgressError(section_id)
    done = sum(1 for value in items.values() if value)
    return done, len(items)
