//! Streamed imagery: PMTiles packs read by byte range, mapped onto clip
//! levels (8 x 8 tile windows) that follow the camera.
//!
//! Level 0 is the whole world at z3. Levels 1 and 2 are windows two zooms
//! apart around the point under the camera, picked so one texel is about one
//! screen pixel. Level 3 is the night-lights pack at z3. Each window slot is
//! `(x mod 8, y mod 8)`, so recentering keeps the tiles both windows share.

use std::collections::HashSet;

use eframe::egui;

use crate::net::{self, Inbox, Tag};
use crate::pmtiles::{Lookup, Remote};
use crate::render::{GlobeGpu, LevelState, SLOTS};

const HEADER_BYTES: u64 = 16_384;
const MAX_IN_FLIGHT: usize = 10;
const MAX_DECODES_PER_FRAME: usize = 6;

pub enum PackState {
    Idle,
    Loading,
    Ready(Remote),
    Failed(String),
}

pub struct Pack {
    pub name: &'static str,
    /// Candidate URLs, best first (for example z0-7, then the z0-3 starter).
    pub urls: Vec<String>,
    pub chosen: usize,
    pub state: PackState,
    leaves_pending: HashSet<u64>,
}

impl Pack {
    pub fn new(name: &'static str, urls: Vec<String>) -> Self {
        Self {
            name,
            urls,
            chosen: 0,
            state: PackState::Idle,
            leaves_pending: HashSet::new(),
        }
    }
    pub fn max_zoom(&self) -> Option<u8> {
        match &self.state {
            PackState::Ready(r) => Some(r.header.max_zoom),
            _ => None,
        }
    }
}

/// One clip level: which pack, which window, which slots are loaded.
#[derive(Clone, Copy, Debug)]
struct Level {
    pack: usize,
    state: LevelState,
    /// Slots that need no request: loaded, missing from the pack, or failed.
    done: u64,
}

pub struct Streamer {
    pub packs: Vec<Pack>,
    levels: [Level; 4],
    in_flight: HashSet<(usize, u8, u32, u32)>,
    decoded: Vec<(usize, u8, u32, u32, Vec<u8>)>,
    pub inbox: Inbox,
    pub tiles_loaded: u64,
    pub bytes_loaded: u64,
    pub errors: Vec<String>,
}

pub const DAY: usize = 0;
pub const NIGHT: usize = 1;

impl Streamer {
    pub fn new(day_urls: Vec<String>, night_urls: Vec<String>, inbox: Inbox) -> Self {
        let lvl = |pack| Level {
            pack,
            state: LevelState::default(),
            done: 0,
        };
        Self {
            packs: vec![
                Pack::new("Day imagery", day_urls),
                Pack::new("Night lights", night_urls),
            ],
            levels: [lvl(DAY), lvl(DAY), lvl(DAY), lvl(NIGHT)],
            in_flight: HashSet::new(),
            decoded: Vec::new(),
            inbox,
            tiles_loaded: 0,
            bytes_loaded: 0,
            errors: Vec::new(),
        }
    }

    pub fn level_states(&self) -> [LevelState; 4] {
        [
            self.levels[0].state,
            self.levels[1].state,
            self.levels[2].state,
            self.levels[3].state,
        ]
    }

    /// Point the detail levels at the camera. `zoom` is the ideal fractional
    /// Web Mercator zoom at the view centre (`lat`, `lon`).
    pub fn aim(&mut self, lat: f64, lon: f64, zoom: f64) {
        for (i, pack) in [(0, DAY), (3, NIGHT)] {
            let Some(maxz) = self.packs[pack].max_zoom() else {
                continue;
            };
            let z = maxz.min(3);
            set_window(&mut self.levels[i], z, 0, 0);
        }
        let Some(maxz) = self.packs[DAY].max_zoom() else {
            return;
        };
        let zf = (zoom - 0.25).ceil().clamp(0.0, f64::from(maxz)) as u8;
        for (i, z) in [(1usize, zf.saturating_sub(2)), (2, zf)] {
            let st = &mut self.levels[i].state;
            if z <= 3 {
                st.enabled = false;
                st.mask = 0;
                st.z = 0;
                self.levels[i].done = 0;
                continue;
            }
            let n = 1u32 << z;
            let (tx, ty) = tile_of(lat, lon, z);
            if st.enabled && st.z == z {
                // Hysteresis: recentre only when the view is near the window edge.
                let cx = (st.x0 + SLOTS / 2) % n;
                let dx = (tx as i64 - cx as i64).rem_euclid(n as i64);
                let dx = dx.min(n as i64 - dx);
                let dy = (ty as i64 - (st.y0 + SLOTS / 2) as i64).abs();
                if dx < 2 && dy < 2 {
                    continue;
                }
            }
            let x0 = (tx + n - SLOTS / 2) % n;
            let y0 = ty.saturating_sub(SLOTS / 2).min(n - SLOTS);
            set_window(&mut self.levels[i], z, x0, y0);
        }
    }

    /// Issue header, leaf and tile requests for whatever is missing.
    pub fn request(&mut self, ctx: &egui::Context, centre: (f64, f64)) {
        for (pi, pack) in self.packs.iter_mut().enumerate() {
            if matches!(pack.state, PackState::Idle) {
                if let Some(url) = pack.urls.get(pack.chosen) {
                    pack.state = PackState::Loading;
                    net::fetch(
                        url.clone(),
                        Some((0, HEADER_BYTES)),
                        Tag::Header {
                            pack: pi,
                            alt: pack.chosen,
                        },
                        self.inbox.clone(),
                        ctx.clone(),
                    );
                }
            }
        }
        let mut wanted: Vec<(f64, usize, u8, u32, u32)> = Vec::new();
        for (li, lvl) in self.levels.iter().enumerate() {
            let st = lvl.state;
            if !st.enabled {
                continue;
            }
            let n = 1u32 << st.z;
            let (cx, cy) = tile_of(centre.0, centre.1, st.z);
            for j in 0..SLOTS.min(n) {
                for i in 0..SLOTS.min(n) {
                    let (x, y) = ((st.x0 + i) % n, st.y0 + j);
                    if lvl.done & slot_bit(x, y) != 0 {
                        continue;
                    }
                    let ddx = (x as i64 - cx as i64).rem_euclid(n as i64);
                    let ddx = ddx.min(n as i64 - ddx) as f64;
                    let d = ddx.hypot(y as f64 - cy as f64);
                    // Coarse levels first, then nearest tiles.
                    wanted.push((li as f64 * 1000.0 + d, li, st.z, x, y));
                }
            }
        }
        wanted.sort_by(|a, b| a.0.total_cmp(&b.0));
        for (_, li, z, x, y) in wanted {
            if self.in_flight.len() >= MAX_IN_FLIGHT {
                break;
            }
            let pi = self.levels[li].pack;
            if self.in_flight.contains(&(li, z, x, y)) {
                continue;
            }
            let pack = &mut self.packs[pi];
            let PackState::Ready(remote) = &pack.state else {
                continue;
            };
            let url = pack.urls[pack.chosen].clone();
            match remote.lookup(z, x, y) {
                Lookup::Tile { offset, length } => {
                    self.in_flight.insert((li, z, x, y));
                    net::fetch(
                        url,
                        Some((offset, length)),
                        Tag::Tile {
                            pack: pi,
                            level: li,
                            z,
                            x,
                            y,
                        },
                        self.inbox.clone(),
                        ctx.clone(),
                    );
                }
                Lookup::Leaf { offset, length } => {
                    if pack.leaves_pending.insert(offset) {
                        net::fetch(
                            url,
                            Some((offset, length)),
                            Tag::Leaf { pack: pi, offset },
                            self.inbox.clone(),
                            ctx.clone(),
                        );
                    }
                }
                Lookup::Missing => {
                    // Not in the pack: coarser levels show through here.
                    self.levels[li].done |= slot_bit(x, y);
                }
            }
        }
    }

    /// Handle finished requests; returns JSON results for the data layers.
    pub fn drain(&mut self, ctx: &egui::Context) -> Vec<(usize, Result<Vec<u8>, String>)> {
        let done: Vec<_> = std::mem::take(&mut *self.inbox.lock().unwrap());
        let mut json = Vec::new();
        for (tag, res) in done {
            match tag {
                Tag::Json { layer } => json.push((layer, res)),
                Tag::Header { pack, alt } => {
                    let p = &mut self.packs[pack];
                    match res.and_then(|b| Remote::from_prefix(&b)) {
                        Ok(r) => {
                            p.chosen = alt;
                            p.state = PackState::Ready(r);
                        }
                        Err(e) => {
                            if alt + 1 < p.urls.len() {
                                p.chosen = alt + 1;
                                p.state = PackState::Idle;
                            } else {
                                self.errors.push(format!("{}: {e}", p.name));
                                p.state = PackState::Failed(e);
                            }
                        }
                    }
                    ctx.request_repaint();
                }
                Tag::Leaf { pack, offset } => {
                    let p = &mut self.packs[pack];
                    p.leaves_pending.remove(&offset);
                    if let (PackState::Ready(r), Ok(b)) = (&mut p.state, res) {
                        if let Err(e) = r.add_leaf(offset, &b) {
                            self.errors.push(format!("{}: leaf {e}", p.name));
                        }
                    }
                }
                Tag::Tile { level, z, x, y, .. } => {
                    self.in_flight.remove(&(level, z, x, y));
                    match res {
                        Ok(b) => {
                            self.bytes_loaded += b.len() as u64;
                            // Mark it now so the next frame does not ask again
                            // while it waits in the decode queue.
                            let lvl = &mut self.levels[level];
                            if lvl.state.z == z && in_window(&lvl.state, x, y) {
                                lvl.done |= slot_bit(x, y);
                            }
                            self.decoded.push((level, z, x, y, b));
                        }
                        Err(e) => {
                            if self.errors.len() < 20 {
                                self.errors.push(format!("tile {z}/{x}/{y}: {e}"));
                            }
                            // Do not retry forever.
                            if self.levels[level].state.z == z {
                                self.levels[level].done |= slot_bit(x, y);
                            }
                        }
                    }
                }
            }
        }
        json
    }

    /// Decode a few finished tiles and upload them. True if any remain.
    pub fn upload(&mut self, gpu: &GlobeGpu, queue: &eframe::egui_wgpu::wgpu::Queue) -> bool {
        let n = self.decoded.len().min(MAX_DECODES_PER_FRAME);
        let batch: Vec<_> = self.decoded.drain(..n).collect();
        for (level, z, x, y, bytes) in batch {
            let lvl = &mut self.levels[level];
            if !lvl.state.enabled || lvl.state.z != z || !in_window(&lvl.state, x, y) {
                continue;
            }
            lvl.done |= slot_bit(x, y);
            match crate::imagery::decode_tile(&bytes) {
                Ok(rgba) => {
                    gpu.upload_tile(queue, level, (x % SLOTS, y % SLOTS), &rgba);
                    lvl.state.mask |= slot_bit(x, y);
                    self.tiles_loaded += 1;
                }
                Err(e) => {
                    if self.errors.len() < 20 {
                        self.errors.push(format!("decode {z}/{x}/{y}: {e}"));
                    }
                }
            }
        }
        !self.decoded.is_empty() || !self.in_flight.is_empty()
    }

    /// True while tiles or pack directories are on the way or waiting to upload.
    pub fn busy(&self) -> bool {
        !self.in_flight.is_empty()
            || !self.decoded.is_empty()
            || self
                .packs
                .iter()
                .any(|p| matches!(p.state, PackState::Loading))
    }

    pub fn summary(&self) -> String {
        let z: Vec<String> = self
            .levels
            .iter()
            .filter(|l| l.state.enabled)
            .map(|l| format!("z{}", l.state.z))
            .collect();
        format!(
            "{} tiles, {:.1} MB streamed; levels {}",
            self.tiles_loaded,
            self.bytes_loaded as f64 / 1e6,
            z.join(" ")
        )
    }

    pub fn pack_status(&self) -> Vec<String> {
        self.packs
            .iter()
            .map(|p| {
                let url = p.urls.get(p.chosen).cloned().unwrap_or_default();
                let file = url.rsplit('/').next().unwrap_or_default().to_string();
                match &p.state {
                    PackState::Ready(r) => format!(
                        "{}: {file}, z{}-{}",
                        p.name, r.header.min_zoom, r.header.max_zoom
                    ),
                    PackState::Failed(e) => format!("{}: {e}", p.name),
                    _ => format!("{}: loading {file}", p.name),
                }
            })
            .collect()
    }
}

fn set_window(lvl: &mut Level, z: u8, x0: u32, y0: u32) {
    let st = &mut lvl.state;
    if st.enabled && st.z == z && st.x0 == x0 && st.y0 == y0 {
        return;
    }
    let keep = if st.enabled && st.z == z {
        let old = *st;
        let mut m = 0u64;
        let n = 1u32 << z;
        for j in 0..SLOTS.min(n) {
            for i in 0..SLOTS.min(n) {
                let (x, y) = ((x0 + i) % n, y0 + j);
                if in_window(&old, x, y) && old.mask & slot_bit(x, y) != 0 {
                    m |= slot_bit(x, y);
                }
            }
        }
        m
    } else {
        0
    };
    *st = LevelState {
        z,
        x0,
        y0,
        enabled: true,
        mask: keep,
    };
    lvl.done = keep;
}

fn in_window(st: &LevelState, x: u32, y: u32) -> bool {
    let n = 1u32 << st.z;
    let dx = (x + n - st.x0 % n) % n;
    dx < SLOTS.min(n) && y >= st.y0 && y < st.y0 + SLOTS.min(n)
}

fn slot_bit(x: u32, y: u32) -> u64 {
    1u64 << ((x % SLOTS) + SLOTS * (y % SLOTS))
}

/// Web Mercator tile containing a point.
pub fn tile_of(lat: f64, lon: f64, z: u8) -> (u32, u32) {
    let n = f64::from(1u32 << z);
    let lat = lat.clamp(-85.0511, 85.0511).to_radians();
    let x = ((lon + 180.0) / 360.0 * n).floor().clamp(0.0, n - 1.0);
    let y = ((1.0 - (lat.tan() + 1.0 / lat.cos()).ln() / std::f64::consts::PI) / 2.0 * n)
        .floor()
        .clamp(0.0, n - 1.0);
    (x as u32, y as u32)
}

/// Ideal Mercator zoom so one texel is about one physical pixel.
pub fn ideal_zoom(pixels_per_radian: f64, lat: f64) -> f64 {
    (pixels_per_radian * std::f64::consts::TAU * lat.to_radians().cos().max(0.05) / 256.0)
        .max(1.0)
        .log2()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn windows_wrap_and_keep_shared_tiles() {
        let mut lvl = Level {
            pack: 0,
            state: LevelState::default(),
            done: 0,
        };
        set_window(&mut lvl, 5, 28, 10);
        lvl.state.mask = u64::MAX;
        let st = lvl.state;
        assert!(in_window(&st, 31, 10) && in_window(&st, 3, 17) && !in_window(&st, 4, 10));
        set_window(&mut lvl, 5, 30, 10);
        let st = lvl.state;
        // Columns 30..=3 survive, 28 and 29 are gone.
        assert!(st.mask & slot_bit(30, 10) != 0 && st.mask & slot_bit(3, 12) != 0);
        assert!(st.mask & slot_bit(4, 10) == 0 && st.mask & slot_bit(5, 10) == 0);
        assert_eq!(lvl.done, st.mask);
    }

    #[test]
    fn tile_of_matches_known_tiles() {
        assert_eq!(tile_of(0.0, 0.0, 1), (1, 1));
        assert_eq!(tile_of(51.5, -0.12, 10), (511, 340));
    }
}
