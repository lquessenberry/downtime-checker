"""Validate catalog files against the local JSON Schemas and safety rules."""

from __future__ import annotations

import json
import re
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlparse

import jsonschema
from jsonschema.validators import Draft202012Validator
from referencing import Registry
from referencing.jsonschema import DRAFT202012

from .safety import BANNED_KEYS, forbidden_text
from .sections import CDC_EXTRA_NOTE

DISCLAIMER = "Illustrative simulation, not a prediction."
DISEASE_RINGS = {"deaths", "severe", "symptomatic", "exposed", "watch", "recovered"}
CHEMICAL_RINGS = {"lethal", "severe", "mild", "irritant"}
BLOCKED_HOSTS = {"example.com", "example.org", "localhost"}
PERCENT_UNITS = {"percent", "%", "percentage"}
FRACTION_UNITS = {"fraction", "proportion"}


class ValidationError(Exception):
    def __init__(self, errors: list[str]):
        super().__init__("; ".join(errors[:3]))
        self.errors = errors


def schema_dir(repo: Path) -> Path:
    return repo / "globalstatus" / "data-sim" / "schemas"


def load_registry(repo: Path) -> Registry:
    resources = []
    for path in schema_dir(repo).glob("*.json"):
        contents = json.loads(path.read_text(encoding="utf-8"))
        resource = DRAFT202012.create_resource(contents)
        resources.append((path.name, resource))
        if "$id" in contents:
            resources.append((contents["$id"], resource))
    return Registry().with_resources(resources)


def check_schemas(repo: Path) -> list[str]:
    errors = []
    for path in sorted(schema_dir(repo).glob("*.json")):
        try:
            Draft202012Validator.check_schema(json.loads(path.read_text(encoding="utf-8")))
        except jsonschema.SchemaError as exc:
            errors.append(f"{path.name}: {exc.message}")
    return errors


def _walk_forbidden(node: object, path: str, errors: list[str]) -> None:
    if isinstance(node, dict):
        for key, value in node.items():
            if key.lower() in BANNED_KEYS:
                errors.append(f"{path}.{key}: forbidden field")
            _walk_forbidden(value, f"{path}.{key}", errors)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            _walk_forbidden(value, f"{path}[{index}]", errors)
    elif isinstance(node, str) and forbidden_text(node):
        errors.append(f"{path}: forbidden content")


def _check_ranges(node: object, path: str, errors: list[str]) -> None:
    if isinstance(node, dict):
        if {"low", "high"} <= set(node):
            low, high = node.get("low"), node.get("high")
            typical = node.get("typical")
            if isinstance(low, (int, float)) and isinstance(high, (int, float)) and low > high:
                errors.append(f"{path}: low is greater than high")
            if isinstance(typical, (int, float)):
                if isinstance(low, (int, float)) and typical < low:
                    errors.append(f"{path}: typical is below low")
                if isinstance(high, (int, float)) and typical > high:
                    errors.append(f"{path}: typical is above high")
            unit = node.get("unit")
            values = [value for value in (low, high, typical) if isinstance(value, (int, float))]
            if unit in PERCENT_UNITS and any(value < 0 or value > 100 for value in values):
                errors.append(f"{path}: percent is outside 0–100")
            if unit in FRACTION_UNITS and any(value < 0 or value > 1 for value in values):
                errors.append(f"{path}: fraction is outside 0–1")
        for key, value in node.items():
            _check_ranges(value, f"{path}.{key}", errors)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            _check_ranges(value, f"{path}[{index}]", errors)


def _check_sources(node: object, path: str, errors: list[str], today: date) -> None:
    if isinstance(node, dict):
        url = node.get("url")
        if isinstance(url, str):
            parsed = urlparse(url)
            if parsed.scheme != "https" or parsed.hostname in BLOCKED_HOSTS:
                errors.append(f"{path}.url: need a public https URL")
            if parsed.username or parsed.password:
                errors.append(f"{path}.url: credentials are not allowed")
        accessed = node.get("accessed")
        if isinstance(accessed, str):
            try:
                stamp = datetime.strptime(accessed, "%Y-%m-%d").date()
            except ValueError:
                errors.append(f"{path}.accessed: invalid date")
            else:
                if stamp.year < 1990 or stamp > today:
                    errors.append(f"{path}.accessed: date is out of range")
        for key, value in node.items():
            _check_sources(value, f"{path}.{key}", errors, today)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            _check_sources(value, f"{path}[{index}]", errors, today)


def _schema_errors(instance: object, schema_name: str, registry: Registry) -> list[str]:
    schema = registry[schema_name].contents
    validator = Draft202012Validator(schema, registry=registry)
    found = []
    for error in sorted(validator.iter_errors(instance), key=lambda item: list(item.path)):
        where = "/".join(str(part) for part in error.path) or "(root)"
        found.append(f"{where}: {error.message}")
    return found


def validate_data(
    instance: object,
    schema_name: str,
    repo: Path,
    *,
    kind: str | None = None,
    item: dict | None = None,
    rel_path: str | None = None,
) -> list[str]:
    registry = load_registry(repo)
    errors = _schema_errors(instance, schema_name, registry)
    _walk_forbidden(instance, "$", errors)
    _check_ranges(instance, "$", errors)
    _check_sources(instance, "$", errors, date.today())
    if not isinstance(instance, dict):
        return errors
    if instance.get("disclaimer") not in {None, DISCLAIMER} and "disclaimer" in instance:
        errors.append("disclaimer must be the standard illustrative sentence")
    if kind in {"disease", "biological", "chemical"} and rel_path:
        stem = Path(rel_path).stem
        if instance.get("id") != stem:
            errors.append("id does not match the file name")
        parent = Path(rel_path).parent.name
        if kind == "chemical" and instance.get("class") != parent:
            errors.append("class does not match the folder")
        if kind in {"disease", "biological"} and instance.get("category") != parent:
            errors.append("category does not match the folder")
        route = instance.get("route")
        if isinstance(route, dict) and route.get("primary") != instance.get("category"):
            errors.append("route.primary must match category")
    if kind in {"disease", "biological"}:
        for index, stage in enumerate(instance.get("symptom_stages") or []):
            ring = stage.get("ring")
            if ring not in DISEASE_RINGS:
                errors.append(f"symptom_stages[{index}].ring is not a disease ring")
            if not isinstance(stage.get("infectious"), bool):
                errors.append(f"symptom_stages[{index}].infectious must be true or false")
            _dated_stage_needs_source(stage, f"symptom_stages[{index}]", errors)
    if kind == "chemical":
        for index, stage in enumerate(instance.get("stage_effects") or []):
            if stage.get("ring") not in CHEMICAL_RINGS:
                errors.append(f"stage_effects[{index}].ring is not an exposure zone")
            _dated_stage_needs_source(stage, f"stage_effects[{index}]", errors)
    if kind == "biological" and item:
        letter = {"category-a": "A", "category-b": "B", "category-c": "C"}.get(instance.get("category"))
        if letter and instance.get("cdc_category") != letter:
            errors.append("cdc_category does not match the folder")
        note = instance.get("cdc_category_note")
        if item.get("needs_cdc_category_note"):
            if note != CDC_EXTRA_NOTE:
                errors.append("cdc_category_note must be the standard emerging-agent sentence")
        elif note not in {None, ""}:
            errors.append("cdc_category_note is only for extra Category C rows")
    reviewed = instance.get("last_reviewed")
    if isinstance(reviewed, str):
        try:
            stamp = datetime.strptime(reviewed, "%Y-%m-%d").date()
        except ValueError:
            errors.append("last_reviewed is not a date")
        else:
            if stamp > date.today():
                errors.append("last_reviewed is in the future")
    return errors


def _dated_stage_needs_source(stage: dict, path: str, errors: list[str]) -> None:
    has_day = isinstance(stage.get("day_start"), (int, float)) or isinstance(stage.get("day_end"), (int, float))
    sources = stage.get("sources") or []
    if has_day and not sources:
        errors.append(f"{path}: a day number needs a source")


def validate_file(repo: Path, rel_path: str, schema_name: str, *, kind: str | None = None, item: dict | None = None) -> list[str]:
    path = repo / rel_path
    if not path.is_file():
        return ["file is missing"]
    try:
        instance = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"invalid JSON: {exc.msg}"]
    return validate_data(instance, schema_name, repo, kind=kind, item=item, rel_path=rel_path)


def validate_index_file(repo: Path, rel_path: str) -> list[str]:
    return validate_file(repo, rel_path, "index.schema.json")


def validate_claims_file(repo: Path) -> list[str]:
    return validate_file(repo, "globalstatus/data-sim/CLAIMS.json", "claims.schema.json")
