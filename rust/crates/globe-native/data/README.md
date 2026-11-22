# Natural Earth 1:110m coastlines

`ne_110m_coastline.bin` is a compact packing of the [Natural Earth](https://www.naturalearthdata.com/)
1:110m physical coastline shapefile (`ne_110m_coastline`).

Natural Earth data is in the public domain. Credit: Made with Natural Earth.
Free vector and raster map data @ naturalearthdata.com.

Rebuild from a downloaded shapefile:

```bash
python3 rust/scripts/pack-coastline.py path/to/ne_110m_coastline.shp \
    rust/crates/globe-native/data/ne_110m_coastline.bin
```

Format (`GSCL010`, little-endian):

- 8-byte magic `GSCL010\0`
- `u32` ring count
- for each ring: `u32` point count, then that many `f32` longitude, `f32` latitude pairs (degrees, WGS 84)
