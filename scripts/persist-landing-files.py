#!/usr/bin/env python3
"""Print Fly machine file mounts for landing and methodology pages.

Live gsapp machines currently inject brand-home.html and methodology from
machine config. Updating only the container filesystem is not durable.

This script does not call Fly. CI or Lee can use the printed --file-local
arguments on the next approved machine update.

  python3 scripts/persist-landing-files.py globalstatus.app
"""

from __future__ import annotations

import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "deploy" / "gsapp-landings"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("domain")
    args = parser.parse_args()
    base = ROOT / args.domain
    home = base / "brand-home.html"
    meth = base / "methodology" / "index.html"
    if not home.is_file() or not meth.is_file():
        raise SystemExit(f"missing landing files for {args.domain}")
    print(f"# Persist these files in Fly machine config or bake them into the image.")
    print(f"--file-local /usr/share/nginx/html/brand-home.html={home}")
    print(f"--file-local /usr/share/nginx/html/methodology/index.html={meth}")
    print("# Also keep nginx default.conf and drupal proxy includes in machine config or the image.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
