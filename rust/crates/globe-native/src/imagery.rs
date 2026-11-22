//! Imagery from a PMTiles pack, mosaicked into one Web Mercator texture.
//!
//! First step toward `gs-imagery`: one zoom level of a global raster pack
//! (z3 = 8 x 8 tiles = 2048 px, inside WebGL2's 2048 px texture limit) is
//! decoded and stitched; the shader maps latitude to Mercator y.

use crate::pmtiles::{Archive, TileType};

pub struct Mosaic {
    pub width: u32,
    pub height: u32,
    pub rgba: Vec<u8>,
    pub tiles: u32,
    pub attribution: String,
}

fn decode_jpeg(bytes: &[u8]) -> Result<(u32, u32, Vec<u8>), String> {
    let mut d = jpeg_decoder::Decoder::new(bytes);
    let px = d.decode().map_err(|e| e.to_string())?;
    let info = d.info().ok_or("jpeg without info")?;
    let (w, h) = (u32::from(info.width), u32::from(info.height));
    let rgba = match info.pixel_format {
        jpeg_decoder::PixelFormat::RGB24 => px
            .chunks_exact(3)
            .flat_map(|c| [c[0], c[1], c[2], 255])
            .collect(),
        jpeg_decoder::PixelFormat::L8 => px.iter().flat_map(|&l| [l, l, l, 255]).collect(),
        f => return Err(format!("unsupported jpeg pixel format {f:?}")),
    };
    Ok((w, h, rgba))
}

/// Stitch every tile of zoom `z` into one RGBA image (`2^z * 256` px square).
pub fn mosaic(pack: &[u8], z: u8) -> Result<Mosaic, String> {
    let ar = Archive::open(pack)?;
    if ar.header.tile_type != TileType::Jpeg {
        return Err(format!(
            "imagery pack is {:?}, expected JPEG",
            ar.header.tile_type
        ));
    }
    let z = z.clamp(ar.header.min_zoom, ar.header.max_zoom);
    let n = 1u32 << z;
    let size = n * 256;
    let mut rgba = vec![0u8; (size * size * 4) as usize];
    let mut tiles = 0;
    for ty in 0..n {
        for tx in 0..n {
            let Some(bytes) = ar.tile(z, tx, ty)? else {
                continue;
            };
            let (w, h, px) = decode_jpeg(bytes)?;
            if w != 256 || h != 256 {
                return Err(format!("tile {z}/{tx}/{ty} is {w}x{h}, expected 256x256"));
            }
            for row in 0..256u32 {
                let dst = (((ty * 256 + row) * size + tx * 256) * 4) as usize;
                let src = (row * 256 * 4) as usize;
                rgba[dst..dst + 1024].copy_from_slice(&px[src..src + 1024]);
            }
            tiles += 1;
        }
    }
    let attribution = ar
        .metadata()
        .ok()
        .and_then(|m| m.split("\"attribution\":").nth(1).map(str::to_owned))
        .and_then(|s| s.split('"').nth(1).map(str::to_owned))
        .unwrap_or_default();
    Ok(Mosaic {
        width: size,
        height: size,
        rgba,
        tiles,
        attribution,
    })
}

/// Decode one streamed JPEG tile to 256 x 256 RGBA (nearest resample if the
/// pack uses another tile size).
pub fn decode_tile(bytes: &[u8]) -> Result<Vec<u8>, String> {
    let (w, h, px) = decode_jpeg(bytes)?;
    if w == 256 && h == 256 {
        return Ok(px);
    }
    let mut out = vec![0u8; 256 * 256 * 4];
    for y in 0..256u32 {
        for x in 0..256u32 {
            let (sx, sy) = (x * w / 256, y * h / 256);
            let s = ((sy * w + sx) * 4) as usize;
            let d = ((y * 256 + x) * 4) as usize;
            out[d..d + 4].copy_from_slice(&px[s..s + 4]);
        }
    }
    Ok(out)
}
