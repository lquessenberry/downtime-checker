#!/usr/bin/env python3
"""Build small FOSS sample tile packs (PMTiles v3) for the Global Status engine.

Sources (all FOSS / open; attribution is written into each pack's metadata):
  imagery  NASA GIBS BlueMarble_NextGeneration, Web Mercator, z0-3   (NASA, no copyright)
  night    NASA GIBS VIIRS_CityLights_2012, Web Mercator, z0-3      (NASA, no copyright)
  terrain  Copernicus DEM GLO-90 1x1 degree tile -> Terrarium PNG    (Copernicus licence, attribution)
  vectors  Protomaps daily OSM basemap, extracted for the same bbox  (ODbL, attribution)

Polite by design: one request at a time with a pause; a few hundred requests total.

  python3 build_sample_packs.py OUT_DIR [--pmtiles /path/to/pmtiles-cli]
"""
import argparse, io, json, math, os, random, subprocess, sys, time, urllib.request

import numpy as np
from PIL import Image
import tifffile
from pmtiles.tile import Compression, TileType, zxy_to_tileid
from pmtiles.writer import write

UA = {"User-Agent": "GlobalStatus-tiles-sample/0.1 (+https://globalstatus.app)"}
GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{layer}/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.{ext}"
# Ozarks sample box (1 x 1 degree): Copernicus tile N36 W094.
BBOX = (-94.0, 36.0, -93.0, 37.0)
COP = "https://copernicus-dem-90m.s3.amazonaws.com/{n}/{n}.tif"
COP_NAME = "Copernicus_DSM_COG_30_N36_00_W094_00_DEM"


def get(url, pause=0.15):
    time.sleep(pause)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def e7(v):
    return int(round(v * 1e7))


def finalize(w, tile_type, comp, zmin, zmax, bounds, meta):
    w.finalize(
        {
            "tile_type": tile_type, "tile_compression": comp, "min_zoom": zmin, "max_zoom": zmax,
            "min_lon_e7": e7(bounds[0]), "min_lat_e7": e7(bounds[1]), "max_lon_e7": e7(bounds[2]), "max_lat_e7": e7(bounds[3]),
            "center_zoom": zmin, "center_lon_e7": e7((bounds[0] + bounds[2]) / 2), "center_lat_e7": e7((bounds[1] + bounds[3]) / 2),
        },
        meta,
    )


def gibs_pack(out, layer, ext, zmax, attribution):
    tiles = []
    for z in range(zmax + 1):
        for x in range(2 ** z):
            for y in range(2 ** z):
                tiles.append((zxy_to_tileid(z, x, y), z, x, y))
    tiles.sort()
    sizes = {}
    with write(out) as w:
        for tid, z, x, y in tiles:
            data = get(GIBS.format(layer=layer, z=z, x=x, y=y, ext=ext))
            sizes.setdefault(z, []).append(len(data))
            w.write_tile(tid, data)
        finalize(w, TileType.JPEG, Compression.NONE, 0, zmax, (-180, -85.0511, 180, 85.0511),
                 {"name": layer, "attribution": attribution, "license": "NASA imagery: no copyright; credit NASA EOSDIS GIBS",
                  "source": "https://gibs.earthdata.nasa.gov/"})
    return {z: (len(v), sum(v)) for z, v in sizes.items()}


def lonlat_to_tile(lon, lat, z):
    n = 2 ** z
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return min(max(x, 0), n - 1), min(max(y, 0), n - 1)


def tile_pixel_lonlat(z, x, y, size=256):
    n = 2 ** z
    px = (np.arange(size) + 0.5) / size
    lon = (x + px) / n * 360 - 180
    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + px) / n))))
    return np.meshgrid(lon, lat)


def terrain_pack(out, zmin, zmax, step_m=1.0):
    """step_m rounds heights (GLO-90 is metre-accurate at best); 0 keeps full float precision."""
    raw = get(COP.format(n=COP_NAME), pause=0)
    dem = tifffile.imread(io.BytesIO(raw)).astype(np.float32)  # rows north->south, cols west->east
    h, wd = dem.shape
    west, south, east, north = BBOX
    tiles = []
    for z in range(zmin, zmax + 1):
        x0, y0 = lonlat_to_tile(west, north, z)
        x1, y1 = lonlat_to_tile(east - 1e-9, south + 1e-9, z)
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                tiles.append((zxy_to_tileid(z, x, y), z, x, y))
    tiles.sort()
    sizes = {}
    with write(out) as w:
        for tid, z, x, y in tiles:
            lon, lat = tile_pixel_lonlat(z, x, y)
            inside = (lon >= west) & (lon < east) & (lat > south) & (lat <= north)
            col = np.clip(((lon - west) / (east - west) * wd).astype(int), 0, wd - 1)
            row = np.clip(((north - lat) / (north - south) * h).astype(int), 0, h - 1)
            elev = np.where(inside, dem[row, col], 0.0)
            if step_m > 0:
                elev = np.round(elev / step_m) * step_m
            v = elev + 32768.0
            rgb = np.stack([np.floor(v / 256), np.floor(v) % 256, np.floor((v - np.floor(v)) * 256)], axis=-1).astype(np.uint8)
            buf = io.BytesIO()
            Image.fromarray(rgb, "RGB").save(buf, "PNG", optimize=True)
            data = buf.getvalue()
            sizes.setdefault(z, []).append(len(data))
            w.write_tile(tid, data)
        finalize(w, TileType.PNG, Compression.NONE, zmin, zmax, BBOX,
                 {"name": "terrain-terrarium", "encoding": "terrarium", "height_step_m": step_m,
                  "attribution": "Copernicus DEM GLO-90: (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved",
                  "license": "Copernicus DEM licence (free, commercial use allowed with attribution)",
                  "source": "https://registry.opendata.aws/copernicus-dem/"})
    return {"dem_tif_bytes": len(raw), "dem_shape": [h, wd], "elev_min_m": float(dem.min()), "elev_max_m": float(dem.max()),
            "tiles": {z: (len(v), sum(v)) for z, v in sizes.items()}}


def vector_pack(out, cli, maxzoom):
    builds = json.loads(get("https://build-metadata.protomaps.dev/builds.json", pause=0))
    src = "https://build.protomaps.com/" + builds[-1]["key"]
    bbox = ",".join(str(v) for v in BBOX)
    subprocess.run([cli, "extract", src, out, f"--bbox={bbox}", f"--maxzoom={maxzoom}"], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return {"source": src, "planet_bytes": builds[-1]["size"], "protomaps_version": builds[-1]["version"]}


def sample_z8_imagery(n):
    """Random global z8 Blue Marble tiles, for estimating a full z0-8 pack (not stored)."""
    rnd = random.Random(42)
    sizes = []
    for _ in range(n):
        x, y = rnd.randrange(256), rnd.randrange(256)
        sizes.append(len(get(GIBS.format(layer="BlueMarble_NextGeneration", z=8, x=x, y=y, ext="jpeg"))))
    return sizes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--pmtiles", default="pmtiles")
    ap.add_argument("--z8-sample", type=int, default=40)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    rep = {}
    rep["bluemarble"] = gibs_pack(f"{a.out}/bluemarble-z0-3.pmtiles", "BlueMarble_NextGeneration", "jpeg", 3, "NASA Blue Marble: Next Generation, NASA EOSDIS GIBS")
    rep["citylights"] = gibs_pack(f"{a.out}/citylights-z0-3.pmtiles", "VIIRS_CityLights_2012", "jpg", 3, "NASA VIIRS City Lights 2012, NASA EOSDIS GIBS")
    rep["terrain"] = terrain_pack(f"{a.out}/terrain-ozarks-z6-11.pmtiles", 6, 11)
    rep["vectors"] = vector_pack(f"{a.out}/osm-ozarks-z0-12.pmtiles", a.pmtiles, 12)
    rep["z8_sample_bytes"] = sample_z8_imagery(a.z8_sample)
    for f in sorted(os.listdir(a.out)):
        if f.endswith(".pmtiles"):
            rep.setdefault("files", {})[f] = os.path.getsize(f"{a.out}/{f}")
    json.dump(rep, open(f"{a.out}/report.json", "w"), indent=1)
    print(json.dumps(rep["files"], indent=1))


if __name__ == "__main__":
    main()
