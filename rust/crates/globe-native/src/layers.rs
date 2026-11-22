//! Live data layers from the Global Status API (and the USGS quake feed),
//! drawn Cesium-style: outlined billboards, screen-space clustering with
//! counts, and haloed labels when there is room.

use eframe::egui::{self, Color32, Pos2, Stroke, Vec2};
use glam::Vec3;

use crate::camera::{unit, View};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LayerId {
    Outages,
    Quakes,
    Designations,
    Violence,
    Zones,
}

pub const ALL: [LayerId; 5] = [
    LayerId::Outages,
    LayerId::Quakes,
    LayerId::Zones,
    LayerId::Designations,
    LayerId::Violence,
];

pub const QUAKE_FEED: &str =
    "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";

impl LayerId {
    pub fn title(self) -> &'static str {
        match self {
            LayerId::Outages => "Power outages",
            LayerId::Quakes => "Earthquakes M2.5+ (24 h)",
            LayerId::Designations => "Designations",
            LayerId::Violence => "Attributed violence",
            LayerId::Zones => "Contested zones",
        }
    }
    pub fn slug(self) -> &'static str {
        match self {
            LayerId::Outages => "outages",
            LayerId::Quakes => "quakes",
            LayerId::Designations => "designations",
            LayerId::Violence => "violence",
            LayerId::Zones => "zones",
        }
    }
    pub fn from_slug(s: &str) -> Option<Self> {
        ALL.into_iter().find(|l| l.slug() == s)
    }
    pub fn color(self) -> Color32 {
        match self {
            LayerId::Outages => Color32::from_rgb(0x29, 0xb6, 0xf6),
            LayerId::Quakes => Color32::from_rgb(0xf0, 0x8a, 0x24),
            LayerId::Designations => Color32::from_rgb(0xf0, 0xc1, 0x4a),
            LayerId::Violence => Color32::from_rgb(0xc4, 0x4b, 0x4b),
            LayerId::Zones => Color32::from_rgb(0xb3, 0x88, 0xff),
        }
    }
    /// URL for this layer given the API origin ("" for same origin).
    pub fn url(self, api: &str) -> String {
        match self {
            LayerId::Quakes => QUAKE_FEED.to_string(),
            l => format!("{api}/api/{}", l.slug()),
        }
    }
}

pub struct Point {
    pub unit: Vec3,
    pub lat: f64,
    pub lon: f64,
    pub name: String,
    pub detail: String,
    /// Relative importance, 0..1 (size and label priority).
    pub weight: f32,
}

#[derive(Default)]
pub enum Status {
    #[default]
    Off,
    Loading,
    Ready,
    Failed(String),
}

pub struct Layer {
    pub id: LayerId,
    pub on: bool,
    pub status: Status,
    pub points: Vec<Point>,
    pub source: String,
}

impl Layer {
    pub fn new(id: LayerId, on: bool) -> Self {
        Self {
            id,
            on,
            status: Status::Off,
            points: Vec::new(),
            source: String::new(),
        }
    }

    pub fn status_line(&self) -> String {
        match &self.status {
            Status::Off => "Off".into(),
            Status::Loading => "Loading…".into(),
            Status::Failed(e) => format!("Unavailable: {e}"),
            Status::Ready => {
                let n = self.points.len();
                if self.source.is_empty() {
                    format!("{n} on the map")
                } else {
                    format!("{n} on the map · {}", self.source)
                }
            }
        }
    }

    pub fn load(&mut self, bytes: &[u8]) {
        match parse(self.id, bytes) {
            Ok((points, source)) => {
                self.points = points;
                self.source = source;
                self.status = Status::Ready;
            }
            Err(e) => self.status = Status::Failed(e),
        }
    }
}

fn s(v: &serde_json::Value, k: &str) -> String {
    match v.get(k) {
        Some(serde_json::Value::String(s)) => s.clone(),
        Some(serde_json::Value::Number(n)) => n.to_string(),
        _ => String::new(),
    }
}

fn f(v: &serde_json::Value, k: &str) -> Option<f64> {
    v.get(k).and_then(|x| x.as_f64())
}

fn short_source(src: &str) -> String {
    let first = src.split(',').next().unwrap_or(src).trim();
    // Some payloads name the build script, which means nothing to a reader.
    if first.ends_with(".py") || first.contains('/') {
        return String::new();
    }
    first.chars().take(48).collect()
}

/// Parse an API payload into points.
pub fn parse(id: LayerId, bytes: &[u8]) -> Result<(Vec<Point>, String), String> {
    let v: serde_json::Value =
        serde_json::from_slice(bytes).map_err(|e| format!("bad JSON ({e})"))?;
    let mut out = Vec::new();
    if id == LayerId::Quakes {
        for ft in v
            .get("features")
            .and_then(|x| x.as_array())
            .into_iter()
            .flatten()
        {
            let c = ft
                .pointer("/geometry/coordinates")
                .and_then(|x| x.as_array());
            let p = ft.get("properties").cloned().unwrap_or_default();
            let (Some(lon), Some(lat)) = (
                c.and_then(|c| c.first()).and_then(|x| x.as_f64()),
                c.and_then(|c| c.get(1)).and_then(|x| x.as_f64()),
            ) else {
                continue;
            };
            let mag = f(&p, "mag").unwrap_or(0.0);
            out.push(Point {
                unit: unit(lat, lon),
                lat,
                lon,
                name: format!("M{mag:.1} {}", s(&p, "place")),
                detail: "USGS earthquake, past 24 hours".into(),
                weight: ((mag - 2.5) / 4.5).clamp(0.0, 1.0) as f32,
            });
        }
        return Ok((out, "USGS".into()));
    }
    let source = short_source(&s(&v, "source"));
    let points = v
        .get("points")
        .and_then(|x| x.as_array())
        .ok_or("no points in the response")?;
    for p in points {
        let (Some(lat), Some(lon)) = (f(p, "lat"), f(p, "lon")) else {
            continue;
        };
        if !(-90.0..=90.0).contains(&lat) || !(-180.0..=180.0).contains(&lon) {
            continue;
        }
        let name = s(p, "name");
        let (detail, weight) = match id {
            LayerId::Outages => {
                let cust = f(p, "customers").unwrap_or(0.0);
                let util = p
                    .get("utilities")
                    .and_then(|u| u.as_array())
                    .and_then(|u| u.first())
                    .and_then(|u| u.as_str())
                    .unwrap_or_default()
                    .to_string();
                let place = [s(p, "state"), s(p, "country")]
                    .into_iter()
                    .filter(|x| !x.is_empty())
                    .collect::<Vec<_>>()
                    .join(", ");
                (
                    format!("{} customers out · {place} · {util}", group(cust)),
                    ((cust.max(1.0).log10() - 1.5) / 3.5).clamp(0.0, 1.0) as f32,
                )
            }
            LayerId::Violence => {
                let deaths = f(p, "deaths").unwrap_or(0.0);
                (
                    format!(
                        "{} deaths · {} · {}",
                        group(deaths),
                        s(p, "year"),
                        s(p, "designator")
                    ),
                    ((deaths.max(1.0).log10()) / 4.0).clamp(0.0, 1.0) as f32,
                )
            }
            LayerId::Designations => (
                format!(
                    "{} · {}",
                    s(p, "designator"),
                    s(p, "claim_type").replace('_', " ")
                ),
                0.3,
            ),
            LayerId::Zones => (format!("{} · {}", s(p, "status"), s(p, "designator")), 0.8),
            LayerId::Quakes => unreachable!(),
        };
        out.push(Point {
            unit: unit(lat, lon),
            lat,
            lon,
            name,
            detail,
            weight,
        });
    }
    Ok((out, source))
}

fn group(n: f64) -> String {
    let s = (n.round() as i64).to_string();
    let mut out = String::new();
    for (i, ch) in s.chars().enumerate() {
        if i > 0 && (s.len() - i) % 3 == 0 {
            out.push(',');
        }
        out.push(ch);
    }
    out
}

/// What the overlay drew, for hit testing taps.
pub struct Drawn {
    pub pos: Pos2,
    pub radius: f32,
    pub what: Hit,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Hit {
    Point { layer: usize, index: usize },
    Cluster { lat: f64, lon: f64, count: usize },
}

/// Draw every visible point of the enabled layers. Points that land in the
/// same screen cell become one cluster with a count (like Cesium's
/// `EntityCluster`); singles get an outlined billboard and, when there is
/// room, a haloed label.
pub fn draw(
    painter: &egui::Painter,
    origin: Pos2,
    view: &View,
    layers: &[Layer],
    selected: Option<(usize, usize)>,
    cell: f32,
) -> Vec<Drawn> {
    use std::collections::HashMap;
    struct Cell {
        sum: Vec2,
        n: usize,
        best: (f32, usize, usize),
        per_layer: [usize; 5],
        lat: f64,
        lon: f64,
    }
    let mut cells: HashMap<(i32, i32), Cell> = HashMap::new();
    for (li, layer) in layers.iter().enumerate() {
        if !layer.on {
            continue;
        }
        for (pi, p) in layer.points.iter().enumerate() {
            if !view.sees(p.unit) {
                continue;
            }
            let Some([x, y]) = view.project(p.unit) else {
                continue;
            };
            if x < -20.0 || y < -20.0 || x > view.size[0] + 20.0 || y > view.size[1] + 20.0 {
                continue;
            }
            let key = ((x / cell).floor() as i32, (y / cell).floor() as i32);
            let c = cells.entry(key).or_insert(Cell {
                sum: Vec2::ZERO,
                n: 0,
                best: (-1.0, li, pi),
                per_layer: [0; 5],
                lat: 0.0,
                lon: 0.0,
            });
            c.sum += Vec2::new(x, y);
            c.n += 1;
            c.per_layer[li.min(4)] += 1;
            c.lat += p.lat;
            c.lon += p.lon;
            if p.weight > c.best.0 {
                c.best = (p.weight, li, pi);
            }
        }
    }
    let mut drawn = Vec::new();
    let mut singles: Vec<(f32, Pos2, usize, usize)> = Vec::new();
    let outline = Color32::from_rgb(0x2a, 0x2e, 0x3c);
    let mut cells: Vec<Cell> = cells.into_values().collect();
    cells.sort_by_key(|c| c.n);
    for c in cells {
        if c.n == 1 {
            let (w, li, pi) = c.best;
            let pos = origin + c.sum;
            singles.push((w, pos, li, pi));
            continue;
        }
        let pos = origin + c.sum / c.n as f32;
        let dominant = (0..5).max_by_key(|&i| c.per_layer[i]).unwrap_or(0);
        let color = layers
            .get(dominant)
            .map(|l| l.id.color())
            .unwrap_or(Color32::WHITE);
        let r = 11.0 + 4.0 * (c.n as f32).log10().min(3.0);
        painter.circle_filled(
            pos + Vec2::new(0.0, 1.5),
            r + 2.0,
            Color32::from_black_alpha(90),
        );
        painter.circle_filled(pos, r + 3.0, color.gamma_multiply(0.35));
        painter.circle_filled(pos, r, color);
        painter.circle_stroke(pos, r, Stroke::new(1.5_f32, Color32::WHITE));
        let label = if c.n >= 1000 {
            format!("{:.1}k", c.n as f32 / 1000.0)
        } else {
            c.n.to_string()
        };
        painter.text(
            pos,
            egui::Align2::CENTER_CENTER,
            label,
            crate::fonts::semibold(12.0),
            text_on(color),
        );
        drawn.push(Drawn {
            pos,
            radius: r + 4.0,
            what: Hit::Cluster {
                lat: c.lat / c.n as f64,
                lon: c.lon / c.n as f64,
                count: c.n,
            },
        });
    }
    singles.sort_by(|a, b| a.0.total_cmp(&b.0));
    let label_budget = if singles.len() <= 40 {
        singles.len()
    } else {
        12
    };
    // Labels avoid every marker (clusters and singles) and each other.
    let mut labels: Vec<egui::Rect> = drawn
        .iter()
        .map(|d| egui::Rect::from_center_size(d.pos, Vec2::splat(d.radius * 2.0)))
        .chain(singles.iter().map(|(w, pos, _, _)| {
            egui::Rect::from_center_size(*pos, Vec2::splat(2.0 * (6.0 + 4.0 * w)))
        }))
        .collect();
    let own = labels.len();
    let n = singles.len();
    for (k, (w, pos, li, pi)) in singles.into_iter().enumerate() {
        let layer = &layers[li];
        let color = layer.id.color();
        let r = 4.5 + 4.0 * w;
        let is_sel = selected == Some((li, pi));
        painter.circle_filled(
            pos + Vec2::new(0.0, 1.2),
            r + 1.5,
            Color32::from_black_alpha(110),
        );
        painter.circle_filled(pos, r + 1.5, outline);
        painter.circle_filled(pos, r, color);
        painter.circle_stroke(
            pos,
            r + 0.5,
            Stroke::new(1.2_f32, Color32::from_white_alpha(230)),
        );
        if is_sel {
            painter.circle_stroke(pos, r + 6.0, Stroke::new(2.0_f32, Color32::WHITE));
        }
        if k + label_budget >= n || is_sel {
            let text: String = layer.points[pi].name.chars().take(42).collect();
            let galley =
                painter.layout_no_wrap(text.clone(), crate::fonts::semibold(13.0), Color32::WHITE);
            let at = pos + Vec2::new(r + 5.0, 0.0);
            let rect = egui::Rect::from_min_size(
                at - Vec2::new(0.0, galley.size().y * 0.5),
                galley.size(),
            )
            .expand(2.0);
            let clip = painter.clip_rect();
            let me = egui::Rect::from_center_size(pos, Vec2::splat(2.0 * (6.0 + 4.0 * w)));
            let clear = !labels
                .iter()
                .enumerate()
                .any(|(i, l): (usize, &egui::Rect)| l.intersects(rect) && !(i < own && *l == me));
            if (is_sel || clear) && clip.contains_rect(rect) {
                labels.push(rect);
                halo_text(painter, at, &text, 13.0);
            }
        }
        drawn.push(Drawn {
            pos,
            radius: r + 6.0,
            what: Hit::Point {
                layer: li,
                index: pi,
            },
        });
    }
    drawn
}

fn text_on(c: Color32) -> Color32 {
    let l = 0.3 * c.r() as f32 + 0.6 * c.g() as f32 + 0.1 * c.b() as f32;
    if l > 150.0 {
        Color32::from_rgb(20, 22, 28)
    } else {
        Color32::WHITE
    }
}

/// White text with a dark outline, like Cesium labels with `outlineWidth`.
pub fn halo_text(painter: &egui::Painter, at: Pos2, text: &str, size: f32) {
    let font = crate::fonts::semibold(size);
    let text: String = text.chars().take(42).collect();
    for (dx, dy) in [
        (-1.0, 0.0),
        (1.0, 0.0),
        (0.0, -1.0),
        (0.0, 1.0),
        (-1.0, -1.0),
        (1.0, 1.0),
        (-1.0, 1.0),
        (1.0, -1.0),
    ] {
        painter.text(
            at + Vec2::new(dx, dy),
            egui::Align2::LEFT_CENTER,
            &text,
            font.clone(),
            Color32::from_black_alpha(200),
        );
    }
    painter.text(at, egui::Align2::LEFT_CENTER, &text, font, Color32::WHITE);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_api_points_and_quakes() {
        let api = br#"{"source":"scripts/designations/designations.py","points":[{"name":"A","lat":1.5,"lon":2.5,"designator":"UN","claim_type":"sanctions_individual"},{"name":"bad","lat":"x"}]}"#;
        let (p, src) = parse(LayerId::Designations, api).unwrap();
        assert_eq!(p.len(), 1);
        assert_eq!(p[0].detail, "UN · sanctions individual");
        assert_eq!(src, "");
        let q = br#"{"features":[{"properties":{"mag":4.6,"place":"10 km N of X"},"geometry":{"coordinates":[-120.5,35.1,8.0]}}]}"#;
        let (p, _) = parse(LayerId::Quakes, q).unwrap();
        assert_eq!(p[0].name, "M4.6 10 km N of X");
        assert!((p[0].lat - 35.1).abs() < 1e-9);
        assert!(parse(LayerId::Zones, b"{\"error\":\"Not found\"}").is_err());
    }
}
