//! Minimal PMTiles v3 reader.
//!
//! Two ways in: [`Archive`] over a whole pack in memory (tests, the desktop
//! screenshot), and [`Remote`], which keeps only the header and the
//! directories it has fetched so the globe can stream tiles by HTTP range
//! request (see `stream.rs`).
//! Spec: <https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md>

use std::io::Read;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TileType {
    Unknown,
    Mvt,
    Png,
    Jpeg,
    Webp,
    Avif,
}

#[derive(Clone, Debug)]
pub struct Header {
    pub root_offset: u64,
    pub root_length: u64,
    pub metadata_offset: u64,
    pub metadata_length: u64,
    pub leaf_offset: u64,
    pub leaf_length: u64,
    pub data_offset: u64,
    pub data_length: u64,
    pub internal_compression: u8,
    pub tile_compression: u8,
    pub tile_type: TileType,
    pub min_zoom: u8,
    pub max_zoom: u8,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct Entry {
    tile_id: u64,
    offset: u64,
    length: u32,
    run_length: u32,
}

pub struct Archive<'a> {
    bytes: &'a [u8],
    pub header: Header,
}

fn u64_at(b: &[u8], at: usize) -> u64 {
    u64::from_le_bytes(b[at..at + 8].try_into().unwrap())
}

/// Parse the fixed 127-byte header.
pub fn parse_header(bytes: &[u8]) -> Result<Header, String> {
    if bytes.len() < 127 || &bytes[0..7] != b"PMTiles" {
        return Err("not a PMTiles archive".into());
    }
    if bytes[7] != 3 {
        return Err(format!("PMTiles version {} (need 3)", bytes[7]));
    }
    Ok(Header {
        root_offset: u64_at(bytes, 8),
        root_length: u64_at(bytes, 16),
        metadata_offset: u64_at(bytes, 24),
        metadata_length: u64_at(bytes, 32),
        leaf_offset: u64_at(bytes, 40),
        leaf_length: u64_at(bytes, 48),
        data_offset: u64_at(bytes, 56),
        data_length: u64_at(bytes, 64),
        internal_compression: bytes[97],
        tile_compression: bytes[98],
        tile_type: match bytes[99] {
            1 => TileType::Mvt,
            2 => TileType::Png,
            3 => TileType::Jpeg,
            4 => TileType::Webp,
            5 => TileType::Avif,
            _ => TileType::Unknown,
        },
        min_zoom: bytes[100],
        max_zoom: bytes[101],
    })
}

/// Undo the archive's internal (directory and metadata) compression.
pub(crate) fn decompress(compression: u8, raw: &[u8]) -> Result<Vec<u8>, String> {
    match compression {
        0 | 1 => Ok(raw.to_vec()),
        2 => {
            let mut out = Vec::new();
            flate2::read::GzDecoder::new(raw)
                .read_to_end(&mut out)
                .map_err(|e| e.to_string())?;
            Ok(out)
        }
        c => Err(format!("unsupported internal compression {c}")),
    }
}

impl<'a> Archive<'a> {
    pub fn open(bytes: &'a [u8]) -> Result<Self, String> {
        let header = parse_header(bytes)?;
        Ok(Self { bytes, header })
    }

    fn slice(&self, offset: u64, length: u64) -> Result<&'a [u8], String> {
        let (s, e) = (offset as usize, (offset + length) as usize);
        self.bytes
            .get(s..e)
            .ok_or_else(|| "archive is truncated".to_string())
    }

    fn decompress(&self, raw: &[u8]) -> Result<Vec<u8>, String> {
        decompress(self.header.internal_compression, raw)
    }

    /// Metadata JSON (attribution, license, source).
    pub fn metadata(&self) -> Result<String, String> {
        let raw = self.slice(self.header.metadata_offset, self.header.metadata_length)?;
        String::from_utf8(self.decompress(raw)?).map_err(|e| e.to_string())
    }

    /// Bytes of tile z/x/y as stored (tile compression is not undone).
    pub fn tile(&self, z: u8, x: u32, y: u32) -> Result<Option<&'a [u8]>, String> {
        let id = zxy_to_tile_id(z, x, y);
        let (mut offset, mut length) = (self.header.root_offset, self.header.root_length);
        for _depth in 0..4 {
            let dir = decode_directory(&self.decompress(self.slice(offset, length)?)?)?;
            let Some(e) = find(&dir, id) else {
                return Ok(None);
            };
            if e.run_length > 0 {
                return self
                    .slice(self.header.data_offset + e.offset, u64::from(e.length))
                    .map(Some);
            }
            offset = self.header.leaf_offset + e.offset;
            length = u64::from(e.length);
        }
        Err("directory nesting too deep".into())
    }
}

pub(crate) fn find(dir: &[Entry], id: u64) -> Option<Entry> {
    let i = dir.partition_point(|e| e.tile_id <= id);
    let e = *dir.get(i.checked_sub(1)?)?;
    if e.run_length == 0 || id < e.tile_id + u64::from(e.run_length) {
        Some(e)
    } else {
        None
    }
}

fn varint(b: &[u8], pos: &mut usize) -> Result<u64, String> {
    let mut v = 0u64;
    for shift in (0..64).step_by(7) {
        let byte = *b.get(*pos).ok_or("directory is truncated")?;
        *pos += 1;
        v |= u64::from(byte & 0x7f) << shift;
        if byte & 0x80 == 0 {
            return Ok(v);
        }
    }
    Err("varint too long".into())
}

pub(crate) fn decode_directory(b: &[u8]) -> Result<Vec<Entry>, String> {
    let mut p = 0;
    let n = varint(b, &mut p)? as usize;
    let mut entries = vec![
        Entry {
            tile_id: 0,
            offset: 0,
            length: 0,
            run_length: 0
        };
        n
    ];
    let mut last = 0u64;
    for e in entries.iter_mut() {
        last += varint(b, &mut p)?;
        e.tile_id = last;
    }
    for e in entries.iter_mut() {
        e.run_length = varint(b, &mut p)? as u32;
    }
    for e in entries.iter_mut() {
        e.length = varint(b, &mut p)? as u32;
    }
    for i in 0..n {
        let v = varint(b, &mut p)?;
        entries[i].offset = if v == 0 && i > 0 {
            entries[i - 1].offset + u64::from(entries[i - 1].length)
        } else {
            v - 1
        };
    }
    Ok(entries)
}

/// Where a tile lives in a pack whose directories are fetched on demand.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Lookup {
    /// Absolute byte range of the tile.
    Tile {
        offset: u64,
        length: u64,
    },
    /// Fetch this leaf directory (absolute range), then ask again.
    Leaf {
        offset: u64,
        length: u64,
    },
    Missing,
}

/// A pack known only by its header, root directory and fetched leaves.
pub struct Remote {
    pub header: Header,
    root: Vec<Entry>,
    leaves: std::collections::HashMap<u64, Vec<Entry>>,
}

impl Remote {
    /// Build from the first bytes of the pack (the spec keeps the header and
    /// root directory inside the first 16,384 bytes).
    pub fn from_prefix(prefix: &[u8]) -> Result<Self, String> {
        let header = parse_header(prefix)?;
        let (s, e) = (
            header.root_offset as usize,
            (header.root_offset + header.root_length) as usize,
        );
        let raw = prefix
            .get(s..e)
            .ok_or("root directory is outside the first fetch")?;
        let root = decode_directory(&decompress(header.internal_compression, raw)?)?;
        Ok(Self {
            header,
            root,
            leaves: Default::default(),
        })
    }

    /// Store a fetched leaf directory (absolute offset, raw bytes).
    pub fn add_leaf(&mut self, offset: u64, raw: &[u8]) -> Result<(), String> {
        let dir = decode_directory(&decompress(self.header.internal_compression, raw)?)?;
        self.leaves.insert(offset, dir);
        Ok(())
    }

    pub fn lookup(&self, z: u8, x: u32, y: u32) -> Lookup {
        if z < self.header.min_zoom || z > self.header.max_zoom {
            return Lookup::Missing;
        }
        let id = zxy_to_tile_id(z, x, y);
        let mut dir = &self.root;
        for _depth in 0..4 {
            let Some(e) = find(dir, id) else {
                return Lookup::Missing;
            };
            if e.run_length > 0 {
                return Lookup::Tile {
                    offset: self.header.data_offset + e.offset,
                    length: u64::from(e.length),
                };
            }
            let offset = self.header.leaf_offset + e.offset;
            match self.leaves.get(&offset) {
                Some(d) => dir = d,
                None => {
                    return Lookup::Leaf {
                        offset,
                        length: u64::from(e.length),
                    }
                }
            }
        }
        Lookup::Missing
    }
}

/// Hilbert-curve tile id used by PMTiles v3.
pub fn zxy_to_tile_id(z: u8, x: u32, y: u32) -> u64 {
    if z == 0 {
        return 0;
    }
    let mut acc: u64 = ((1u64 << (2 * u32::from(z))) - 1) / 3;
    let (mut x, mut y) = (x, y);
    let mut s: u32 = 1 << (z - 1);
    while s > 0 {
        let rx = s & x;
        let ry = s & y;
        acc += u64::from((3 * rx) ^ ry) * u64::from(s);
        if ry == 0 {
            if rx != 0 {
                x = s.wrapping_sub(1).wrapping_sub(x);
                y = s.wrapping_sub(1).wrapping_sub(y);
            }
            std::mem::swap(&mut x, &mut y);
        }
        s >>= 1;
    }
    acc
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tile_ids_match_the_spec() {
        // Values from the reference implementation (pmtiles.tile.zxy_to_tileid).
        assert_eq!(zxy_to_tile_id(0, 0, 0), 0);
        assert_eq!(zxy_to_tile_id(1, 0, 0), 1);
        assert_eq!(zxy_to_tile_id(1, 0, 1), 2);
        assert_eq!(zxy_to_tile_id(1, 1, 1), 3);
        assert_eq!(zxy_to_tile_id(1, 1, 0), 4);
        assert_eq!(zxy_to_tile_id(2, 0, 0), 5);
        assert_eq!(zxy_to_tile_id(3, 5, 2), TID_3_5_2);
        assert_eq!(zxy_to_tile_id(12, 950, 1612), TID_12_950_1612);
    }

    // From the reference implementation (Python `pmtiles` 3.x).
    const TID_3_5_2: u64 = 76;
    const TID_12_950_1612: u64 = 8_991_899;
}
