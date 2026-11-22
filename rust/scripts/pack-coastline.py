#!/usr/bin/env python3
"""Pack a Natural Earth coastline shapefile into the compact GSCL010 binary
used by downtime-globe-native.

Usage:
  rust/scripts/pack-coastline.py path/to/ne_110m_coastline.shp \\
      rust/crates/globe-native/data/ne_110m_coastline.bin
"""
import struct
import sys
from pathlib import Path


def read_polylines(shp_path: Path):
    data = shp_path.read_bytes()
    shape_type = struct.unpack("<i", data[32:36])[0]
    if shape_type != 3:
        raise SystemExit(f"expected shapefile type 3 (polyline), got {shape_type}")
    rings = []
    off = 100
    while off + 8 <= len(data):
        rec_num, rec_len = struct.unpack(">ii", data[off : off + 8])
        off += 8
        nbytes = rec_len * 2
        rec = data[off : off + nbytes]
        off += nbytes
        if len(rec) < 44:
            continue
        st = struct.unpack("<i", rec[0:4])[0]
        if st != 3:
            continue
        nparts, npts = struct.unpack("<ii", rec[36:44])
        parts = list(struct.unpack(f"<{nparts}i", rec[44 : 44 + 4 * nparts])) + [npts]
        pts_off = 44 + 4 * nparts
        pts = [struct.unpack_from("<2d", rec, pts_off + 16 * i) for i in range(npts)]
        for a, b in zip(parts, parts[1:]):
            if b - a >= 2:
                rings.append(pts[a:b])
    return rings


def pack(rings) -> bytes:
    out = bytearray(b"GSCL010\0")
    out += struct.pack("<I", len(rings))
    for ring in rings:
        out += struct.pack("<I", len(ring))
        for x, y in ring:
            out += struct.pack("<ff", float(x), float(y))
    return bytes(out)


def main():
    if len(sys.argv) != 3:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    src, dest = Path(sys.argv[1]), Path(sys.argv[2])
    rings = read_polylines(src)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(pack(rings))
    print(f"wrote {dest} ({dest.stat().st_size} bytes, {len(rings)} rings, {sum(len(r) for r in rings)} points)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
