#!/usr/bin/env python3
"""Build a global NASA GIBS imagery pack (Web Mercator JPEG) for range-read streaming.

  python3 build_imagery_pack.py OUT.pmtiles --layer BlueMarble_NextGeneration --ext jpeg --zmax 7

Tiles are cached under --cache so a rerun resumes. Polite by default: 4 workers,
each pausing between requests (about 10 requests a second in total), with retries.
NASA GIBS imagery has no copyright; credit NASA EOSDIS GIBS.
"""
import argparse, concurrent.futures as cf, os, sys, time, urllib.request

from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import write

UA = {"User-Agent": "GlobalStatus-tiles/0.2 (+https://globalstatus.app)"}
GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{layer}/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.{ext}"


def fetch(url, path, pause):
    if os.path.exists(path):
        return os.path.getsize(path)
    for attempt in range(5):
        try:
            time.sleep(pause)
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                data = r.read()
            tmp = path + ".part"
            open(tmp, "wb").write(data)
            os.replace(tmp, path)
            return len(data)
        except Exception as e:  # noqa: BLE001
            if attempt == 4:
                raise
            time.sleep(2 ** attempt)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--layer", default="BlueMarble_NextGeneration")
    ap.add_argument("--ext", default="jpeg")
    ap.add_argument("--zmax", type=int, default=7)
    ap.add_argument("--cache", default="/workspace/tiles-pipeline/cache")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--pause", type=float, default=0.3)
    ap.add_argument("--attribution", default="NASA Blue Marble: Next Generation, NASA EOSDIS GIBS")
    a = ap.parse_args()
    cache = os.path.join(a.cache, a.layer)
    jobs = []
    for z in range(a.zmax + 1):
        os.makedirs(os.path.join(cache, str(z)), exist_ok=True)
        for x in range(2 ** z):
            for y in range(2 ** z):
                jobs.append((z, x, y, os.path.join(cache, str(z), f"{x}_{y}.{a.ext}")))
    t0 = time.time(); done = 0; total_bytes = 0
    with cf.ThreadPoolExecutor(a.workers) as ex:
        futs = {ex.submit(fetch, GIBS.format(layer=a.layer, z=z, x=x, y=y, ext=a.ext), p, a.pause): (z, x, y) for z, x, y, p in jobs}
        for f in cf.as_completed(futs):
            total_bytes += f.result(); done += 1
            if done % 1000 == 0:
                print(f"{done}/{len(jobs)} tiles, {total_bytes/1e6:.1f} MB, {time.time()-t0:.0f} s", flush=True)
    order = sorted((zxy_to_tileid(z, x, y), p) for z, x, y, p in jobs)
    with write(a.out) as w:
        for tid, p in order:
            w.write_tile(tid, open(p, "rb").read())
        e7 = lambda v: int(round(v * 1e7))
        w.finalize(
            {"tile_type": TileType.JPEG, "tile_compression": Compression.NONE, "min_zoom": 0, "max_zoom": a.zmax,
             "min_lon_e7": e7(-180), "min_lat_e7": e7(-85.0511), "max_lon_e7": e7(180), "max_lat_e7": e7(85.0511),
             "center_zoom": 0, "center_lon_e7": 0, "center_lat_e7": 0},
            {"name": a.layer, "attribution": a.attribution,
             "license": "NASA imagery: no copyright; credit NASA EOSDIS GIBS", "source": "https://gibs.earthdata.nasa.gov/"},
        )
    print(f"wrote {a.out}: {len(jobs)} tiles, {os.path.getsize(a.out)} bytes, {time.time()-t0:.0f} s")


if __name__ == "__main__":
    main()
