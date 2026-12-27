#!/usr/bin/env python3
"""Scan reusable project assets and write a batched DAM catalog.

The catalog is the ingest format for `drush gs:dam-import`. A later audit can
drop additional catalog files in the same format; import is idempotent by
SHA-256 and source path.

Does not copy files. Does not download remote demo videos.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

FORMAT = "gs-dam-catalog-v1"
BATCH_SIZE_DEFAULT = 80

SKIP_DIR_NAMES = {
    ".git",
    "node_modules",
    "vendor",
    "core",
    "contrib",
    "__pycache__",
    ".astro",
    "dist",
}
MEDIA_EXTS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
    ".avif",
    ".gif",
    ".svg",
    ".ico",
    ".mp4",
    ".webm",
    ".mov",
    ".mp3",
    ".ogg",
    ".wav",
    ".m4a",
    ".woff",
    ".woff2",
    ".ttf",
    ".otf",
    ".eot",
    ".pdf",
}
KIND_BY_EXT = {
    ".png": "image",
    ".jpg": "image",
    ".jpeg": "image",
    ".webp": "image",
    ".avif": "image",
    ".gif": "image",
    ".svg": "icon",
    ".ico": "icon",
    ".mp4": "video",
    ".webm": "video",
    ".mov": "video",
    ".mp3": "audio",
    ".ogg": "audio",
    ".wav": "audio",
    ".m4a": "audio",
    ".woff": "font",
    ".woff2": "font",
    ".ttf": "font",
    ".otf": "font",
    ".eot": "font",
    ".pdf": "document",
}
DOMAINS = [
    "globalstatus.app",
    "noglobe.app",
    "quietearth.app",
    "sdr-mesh.app",
    "globalsims.app",
    "globalhistory.app",
    "globalbiblehistory.app",
    "globalwarhistory.app",
    "globalbigfootsightings.app",
]
LANDING_DOMAIN = {
    "global-status": "globalstatus.app",
    "live-map": "globalstatus.app",
    "nuclear": "quietearth.app",
    "hazards": "globalstatus.app",
    "outages": "globalstatus.app",
    "skies": "globalstatus.app",
    "infrastructure": "globalstatus.app",
    "space": "globalstatus.app",
}
FORBIDDEN_PUBLIC = re.compile(
    r"nukemap|nuke.?formula|calculator|osint|alpr.?plate|license.?plate",
    re.I,
)


def repo_root() -> Path:
    return Path(__file__).resolve().parents[2]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def mime_for(path: Path) -> str:
    guessed, _ = mimetypes.guess_type(str(path))
    if guessed:
        return guessed
    ext = path.suffix.lower()
    return {
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon",
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
    }.get(ext, "application/octet-stream")


def image_size(path: Path) -> tuple[int | None, int | None]:
    if path.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"}:
        return None, None
    try:
        from PIL import Image

        with Image.open(path) as im:
            return int(im.width), int(im.height)
    except Exception:
        return None, None


_BEAUTY_META: dict[str, dict] | None = None


def beauty_meta(rel: str) -> dict:
    global _BEAUTY_META
    if _BEAUTY_META is None:
        _BEAUTY_META = {}
        path = repo_root() / "cms/web/modules/custom/gs_dam/assets/beauty/manifest.json"
        if path.is_file():
            payload = json.loads(path.read_text(encoding="utf-8"))
            for asset in payload.get("assets") or []:
                file = str(asset.get("file") or "")
                stem = Path(file).stem
                _BEAUTY_META[stem] = asset
                _BEAUTY_META[Path(file).name] = asset
    stem = Path(rel).stem
    return _BEAUTY_META.get(stem) or _BEAUTY_META.get(Path(rel).name) or {}


def classify(rel: str, name: str) -> dict:
    lower = rel.lower().replace("\\", "/")
    tags: list[str] = []
    domains: list[str] = []
    section = "other"
    feature = ""
    visibility = "public"
    credit = "Global Status"
    source = "repo"
    license_name = "Project asset; credit the named creator"
    usage: list[dict] = []
    alt = Path(name).stem.replace("-", " ").replace("_", " ")
    memorial = False
    county_only = False

    if lower.startswith("cms/docs/walkthrough/"):
        section = "admin-walkthrough"
        visibility = "staff"
        tags += ["screenshot", "walkthrough", "admin"]
        credit = "Global Status CMS walkthrough capture"
        usage.append({"where": "cms/docs/walkthrough", "role": "documentation"})
        if "pyrateradio" in lower:
            tags.append("pyrateradio")
            visibility = "public"
            section = "wiki"
        if any(x in lower for x in ("user-", "crm", "billing", "mail", "ticket")):
            visibility = "staff"
            tags.append("private-admin")
    elif "/gs_dam/assets/will/" in lower:
        section = "people"
        source = "will-assets-2026-12"
        domains = ["globalbiblehistory.app"]
        tags += ["will-casey", "bible-history"]
        if "/bible-pictures/" in lower:
            credit = "Illustration by Will Casey for Global Bible History."
            license_name = "Will Casey illustration for Global Bible History; confirm terms before use outside the apps"
            tags += ["bible-picture", "illustration"]
            feature = Path(name).stem
        else:
            credit = "Artwork by Will Casey for the Bible Migrations timeline (Global Bible History)."
            license_name = "License review required before external marketing use"
            visibility = "staff"
            tags += ["migration-emblem", "license-review"]
            feature = Path(name).stem
            section = "bible-migrations"
    elif "/gs_dam/assets/beauty/" in lower:
        section = "landing"
        tags += ["beauty-shot", "new-capture"]
        source = "beauty-shots-2026-12"
        license_name = "Project asset; credit the named creator"
        meta = beauty_meta(rel)
        if meta:
            alt = str(meta.get("alt") or alt)
            credit = str(meta.get("credits") or credit)
            section = str(meta.get("section") or section)
            feature = str(meta.get("feature") or Path(name).stem)
            tags += [str(t) for t in (meta.get("tags") or [])]
            if meta.get("domain"):
                domains.append(str(meta["domain"]))
            if meta.get("kind") == "composed":
                tags.append("composed-section")
            if "will casey" in credit.lower() or "will-casey" in " ".join(tags):
                tags.append("will-casey")
        if "section-people-bible" in lower:
            credit = "Illustration by Will Casey for Global Bible History."
            tags += ["will-casey", "people", "bible-history"]
            domains = ["globalbiblehistory.app"]
            section = "people"
    elif "/gs_marketing/assets/landing/" in lower:
        section = "landing"
        tags += ["beauty-shot", "landing", "baked-view"]
        credit = "Baked from the live Global Status apps (Will Casey layers and data)"
        source = "cms-landing-bake"
        license_name = "Project asset"
        stem = Path(name).stem
        slug = stem.split("-")[0]
        for key, domain in LANDING_DOMAIN.items():
            if stem.startswith(key) or key in stem:
                domains.append(domain)
                feature = stem
                usage.append({"where": f"/l/{key}", "role": "hero-or-beat"})
                break
        if any(x in lower for x in ("hiroshima", "nagasaki")):
            memorial = True
            tags += ["memorial", "hiroshima-nagasaki"]
            section = "simulation"
            domains = ["quietearth.app", "globalwarhistory.app"]
        if "nuclear" in lower or "trinity" in lower:
            section = "simulation"
            tags.append("simulation")
            domains = list(dict.fromkeys(domains + ["quietearth.app", "globalsims.app"]))
        if any(x in lower for x in ("globe", "radar", "outages", "hazards", "skies", "space")):
            tags.append("interactive-map")
    elif lower.startswith("globalstatus/media/nuclear/"):
        section = "simulation"
        memorial = "hiroshima" in lower or "nagasaki" in lower
        tags += ["historical-photo", "simulation"]
        if memorial:
            tags.append("memorial")
        credit = "Historical photograph; memorial presentation only"
        domains = ["quietearth.app", "globalwarhistory.app", "globalsims.app"]
        usage.append({"where": "globalstatus nuclear history media", "role": "illustration"})
    elif lower.startswith("globalstatus/media/"):
        section = "app-media"
        tags += ["app", "beauty-shot"]
        credit = "Will Casey / Global Status app media"
        domains = ["globalstatus.app"]
        usage.append({"where": "globalstatus.app", "role": "app-media"})
        if "loading" in lower or "end-v4" in lower:
            tags.append("motion-poster")
    elif lower.startswith("globalstatus/icons/") or lower.endswith("favicon.svg") or "favicon" in name:
        section = "icon"
        tags += ["icon", "brand"]
        credit = "Global Status asset kit"
        license_name = "MIT OR Apache-2.0 for the Global Status asset kit"
        visibility = "public"
    elif lower.startswith("globalstatus/sounds/"):
        section = "simulation"
        tags += ["audio", "simulation"]
        credit = "Will Casey / Global Status simulators"
        domains = ["globalsims.app", "globalstatus.app", "quietearth.app"]
        visibility = "public"
    elif lower.startswith("globalstatus/sims/"):
        section = "simulation"
        tags += ["simulation", "will-casey"]
        credit = "Will Casey"
        domains = ["globalsims.app"]
        if name.endswith((".json",)):
            visibility = "staff"
    elif lower.startswith("globalstatus/images/"):
        section = "simulation"
        tags += ["simulation"]
        credit = "Will Casey / Global Status"
        domains = ["globalsims.app", "quietearth.app"]
    elif "/themes/custom/gs_admin/" in lower:
        section = "admin-ui"
        visibility = "staff"
        tags += ["admin", "icon"]
        credit = "Global Status admin theme"
    elif "/themes/custom/gs_brand_" in lower:
        section = "brand"
        tags += ["icon", "brand"]
        for d in DOMAINS:
            token = d.split(".")[0].replace("-", "")
            if token in lower.replace("-", "").replace("_", ""):
                domains.append(d)
        credit = "Global Status brand theme"
    elif lower.startswith("icons/") or lower.startswith("globalstatus/icons"):
        section = "icon"
        tags.append("icon")
        credit = "Will Casey / Global Status map icons"
        domains = ["globalstatus.app"]
    else:
        tags.append("project-asset")

    if "alpr" in lower or "surveillance" in lower:
        county_only = True
        tags.append("county-only")
        visibility = "staff" if "walkthrough" in lower else visibility

    if FORBIDDEN_PUBLIC.search(rel) or FORBIDDEN_PUBLIC.search(name):
        visibility = "restricted"
        tags.append("restricted-copy")

    if not domains:
        domains = ["globalstatus.app"]

    kind_ext = Path(name).suffix.lower()
    kind = KIND_BY_EXT.get(kind_ext, "file")
    if kind == "icon" and kind_ext in {".png", ".jpg", ".webp"} and "icon" in lower:
        kind = "icon"

    return {
        "kind": kind,
        "domains": domains,
        "section": section,
        "feature": feature,
        "tags": sorted(set(tags)),
        "alt": alt[:240],
        "credit": credit,
        "source": source,
        "license": license_name,
        "visibility": visibility,
        "usage": usage,
        "memorial": memorial,
        "county_only": county_only,
        "focal": {"x": 50, "y": 45},
    }


def iter_files(root: Path):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIR_NAMES]
        rel_dir = os.path.relpath(dirpath, root)
        if rel_dir.startswith("cms/web/core") or rel_dir.startswith("cms/web/modules/contrib"):
            dirnames[:] = []
            continue
        if "/vendor/" in f"/{rel_dir}/" or rel_dir.endswith("/vendor"):
            dirnames[:] = []
            continue
        for fn in filenames:
            ext = Path(fn).suffix.lower()
            if ext not in MEDIA_EXTS:
                continue
            path = Path(dirpath) / fn
            rel = str(path.relative_to(root)).replace("\\", "/")
            if "/vendor/" in f"/{rel}/":
                continue
            yield path, rel


def remote_demo_assets() -> list[dict]:
    assets = []
    for domain in DOMAINS:
        url = f"https://globalstatus.app/data/landing-media/{domain}/demo.mp4"
        digest = hashlib.sha256(url.encode("utf-8")).hexdigest()
        assets.append(
            {
                "id": f"url:{digest}",
                "path": "",
                "remote_url": url,
                "kind": "video",
                "mime": "video/mp4",
                "bytes": 0,
                "sha256": digest,
                "checksum_kind": "url",
                "width": None,
                "height": None,
                "domains": [domain],
                "section": "landing",
                "feature": "demo",
                "tags": ["demo-video", "interactive", domain.split(".")[0]],
                "alt": f"{domain} demo video",
                "credit": "Will Casey / Global Status app demo capture",
                "source": "fly-volume:gsapp-globalstatus:/data/landing-media",
                "license": "Project asset",
                "visibility": "public",
                "usage": [{"where": f"https://{domain}/", "role": "demo-video"}],
                "memorial": False,
                "county_only": False,
                "focal": {"x": 50, "y": 50},
                "storage": "remote-reference",
            }
        )
    return assets


def brand_hero_assets() -> list[dict]:
    assets = []
    for domain in DOMAINS:
        slug = domain.split(".")[0]
        url = f"https://{domain}/visuals/hero-{slug}.jpg"
        digest = hashlib.sha256(url.encode("utf-8")).hexdigest()
        assets.append(
            {
                "id": f"url:{digest}",
                "path": "",
                "remote_url": url,
                "kind": "image",
                "mime": "image/jpeg",
                "bytes": 0,
                "sha256": digest,
                "checksum_kind": "url",
                "width": None,
                "height": None,
                "domains": [domain],
                "section": "landing",
                "feature": "hero",
                "tags": ["hero", "beauty-shot", "brand-hero"],
                "alt": f"{domain} homepage hero",
                "credit": f"{domain} live homepage hero plate",
                "source": "live-brand-homepage",
                "license": "Project asset",
                "visibility": "public",
                "usage": [{"where": f"https://{domain}/", "role": "hero"}],
                "memorial": False,
                "county_only": False,
                "focal": {"x": 50, "y": 40},
                "storage": "remote-reference",
            }
        )
    return assets


def build_asset(root: Path, path: Path, rel: str) -> dict:
    meta = classify(rel, path.name)
    digest = sha256_file(path)
    w, h = image_size(path)
    return {
        "id": f"sha256:{digest}",
        "path": rel,
        "remote_url": "",
        "kind": meta["kind"],
        "mime": mime_for(path),
        "bytes": path.stat().st_size,
        "sha256": digest,
        "checksum_kind": "sha256",
        "width": w,
        "height": h,
        "domains": meta["domains"],
        "section": meta["section"],
        "feature": meta["feature"],
        "tags": meta["tags"],
        "alt": meta["alt"],
        "credit": meta["credit"],
        "source": meta["source"],
        "license": meta["license"],
        "visibility": meta["visibility"],
        "usage": meta["usage"],
        "memorial": meta["memorial"],
        "county_only": meta["county_only"],
        "focal": meta["focal"],
        "storage": "reference",
    }


def write_batches(assets: list[dict], out_dir: Path, batch_size: int) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("batch-*.json"):
        old.unlink()
    batches = []
    total = max(1, (len(assets) + batch_size - 1) // batch_size) if assets else 0
    for i in range(0, len(assets), batch_size):
        chunk = assets[i : i + batch_size]
        index = (i // batch_size) + 1
        payload = {
            "format": FORMAT,
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "batch": {"index": index, "size": len(chunk), "total_batches": total, "total_assets": len(assets)},
            "assets": chunk,
        }
        name = f"batch-{index:03d}.json"
        (out_dir / name).write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        batches.append(name)
    manifest = {
        "format": FORMAT,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total_assets": len(assets),
        "batch_size": batch_size,
        "batches": batches,
        "roots": [
            "cms/docs/walkthrough/shots",
            "cms/web/modules/custom/gs_marketing/assets/landing",
            "cms/web/modules/custom/gs_dam/assets/beauty",
            "cms/web/modules/custom/gs_dam/assets/will",
            "cms/web/themes/custom",
            "globalstatus/media",
            "globalstatus/icons",
            "globalstatus/images",
            "globalstatus/sounds",
            "globalstatus/sims",
            "icons",
        ],
        "notes": [
            "Files are referenced in place; import must not duplicate large originals.",
            "Remote demo videos stay on the gsapp-globalstatus volume.",
            "Staff and restricted assets must never be publicly cached or indexed.",
        ],
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    summary = summarize(assets)
    (out_dir / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    return manifest


def summarize(assets: list[dict]) -> dict:
    by_kind: dict[str, int] = {}
    by_vis: dict[str, int] = {}
    by_section: dict[str, int] = {}
    bytes_total = 0
    for a in assets:
        by_kind[a["kind"]] = by_kind.get(a["kind"], 0) + 1
        by_vis[a["visibility"]] = by_vis.get(a["visibility"], 0) + 1
        by_section[a["section"]] = by_section.get(a["section"], 0) + 1
        bytes_total += int(a.get("bytes") or 0)
    return {
        "total_assets": len(assets),
        "bytes_referenced": bytes_total,
        "by_kind": dict(sorted(by_kind.items())),
        "by_visibility": dict(sorted(by_vis.items())),
        "by_section": dict(sorted(by_section.items())),
    }


def scan(root: Path) -> list[dict]:
    assets = []
    seen_hash: dict[str, str] = {}
    for path, rel in iter_files(root):
        asset = build_asset(root, path, rel)
        digest = asset["sha256"]
        if digest in seen_hash:
            asset["duplicate_of"] = seen_hash[digest]
            asset["tags"] = sorted(set(asset["tags"] + ["duplicate-bytes"]))
        else:
            seen_hash[digest] = rel
        assets.append(asset)
    assets.extend(remote_demo_assets())
    assets.extend(brand_hero_assets())
    assets.sort(key=lambda a: (a["section"], a.get("path") or a.get("remote_url") or ""))
    return assets


def main() -> int:
    parser = argparse.ArgumentParser(description="Build a batched DAM catalog of project assets.")
    parser.add_argument("--root", default=str(repo_root()))
    parser.add_argument("--out", default="")
    parser.add_argument("--batch-size", type=int, default=BATCH_SIZE_DEFAULT)
    args = parser.parse_args()
    root = Path(args.root).resolve()
    out = Path(args.out) if args.out else root / "cms" / "data" / "dam-catalog"
    assets = scan(root)
    manifest = write_batches(assets, out, max(1, args.batch_size))
    print(json.dumps({"out": str(out), **manifest, "summary": summarize(assets)}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
