//! Global Status globe: one Rust app for desktop, Android and the web.
//!
//! A ray-traced globe (wgpu, WebGPU or WebGL2 in the browser) with streamed
//! FOSS imagery, an atmosphere, stars and live data layers, inside an egui
//! app laid out for one thumb: globe on top, a three-stop bottom sheet, a
//! search bar, and five tabs (Near me, Lenses, Make, Alerts, More). Wide
//! screens get the same content in a side panel.
//!
//! The same code runs on Linux, macOS and Windows (`main.rs`), on Android
//! (`android_main`), and in the browser (`web.rs`).

pub mod camera;
mod coastlines;
pub mod coords;
mod fonts;
mod globe_math;
pub mod imagery;
pub mod layers;
mod net;
pub mod pins;
pub mod pmtiles;
mod render;
#[cfg(not(any(target_os = "android", target_arch = "wasm32")))]
pub mod screenshot;
mod stream;
#[cfg(target_arch = "wasm32")]
mod web;

use std::sync::{Arc, Mutex};

use eframe::egui::{self, Color32, Pos2, Rect, Sense, Stroke, Vec2};
use glam::Vec3;

use camera::Camera;
use coastlines::CREDIT as COAST_CREDIT;
use globe_math::{distance_bearing, sun_direction};
use layers::{Hit, Layer, LayerId};
use render::{Globals, GlobeCallback, GlobeResources, Look};
use stream::Streamer;

pub const APP_NAME: &str = "Global Status";

/// Where the globe gets its imagery and data.
#[derive(Clone, Debug)]
pub struct Config {
    /// Folder or URL prefix holding the PMTiles packs.
    pub tiles: String,
    /// Day packs to try in order (best first).
    pub day_packs: Vec<String>,
    pub night_packs: Vec<String>,
    /// API origin for `/api/*` ("" means same origin).
    pub api: String,
    /// Layers switched on at start.
    pub layers_on: Vec<LayerId>,
    pub start_view: Option<(f64, f64, f64)>,
    pub start_tilt: f64,
    /// Light the globe from the real sun (day/night) or evenly, like Cesium's default.
    pub real_sun: bool,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            tiles: "tiles".into(),
            day_packs: vec![
                "bluemarble-z0-7.pmtiles".into(),
                "bluemarble-z0-3.pmtiles".into(),
            ],
            night_packs: vec![
                "citylights-z0-6.pmtiles".into(),
                "citylights-z0-3.pmtiles".into(),
            ],
            api: String::new(),
            layers_on: vec![LayerId::Outages, LayerId::Quakes, LayerId::Zones],
            start_view: None,
            start_tilt: 0.0,
            real_sun: true,
        }
    }
}

impl Config {
    fn urls(&self, packs: &[String]) -> Vec<String> {
        let base = self.tiles.trim_end_matches('/');
        packs.iter().map(|p| format!("{base}/{p}")).collect()
    }
}

// ---------- entry points ----------

#[cfg(not(target_arch = "wasm32"))]
fn viewport() -> egui::ViewportBuilder {
    egui::ViewportBuilder::default()
        .with_title(concat!("Global Status ", env!("CARGO_PKG_VERSION")))
        .with_inner_size([390.0, 844.0])
}

/// Open the globe window with already-loaded catalog data.
#[cfg(not(target_arch = "wasm32"))]
pub fn run(
    data: pins::PinData,
    config: Config,
    mut options: eframe::NativeOptions,
) -> eframe::Result<()> {
    options.renderer = eframe::Renderer::Wgpu;
    eframe::run_native(
        APP_NAME,
        options,
        Box::new(move |cc| {
            let state = cc
                .wgpu_render_state
                .as_ref()
                .ok_or("the wgpu renderer is not available")?;
            GlobeResources::install(state);
            crate::setup_ctx(&cc.egui_ctx);
            Ok(Box::new(GlobeApp::new(data, adapter_label(state), config)))
        }),
    )
}

/// Desktop defaults: a phone-shaped window, since the design is portrait first.
#[cfg(not(target_arch = "wasm32"))]
pub fn desktop_options() -> eframe::NativeOptions {
    eframe::NativeOptions {
        viewport: viewport(),
        ..Default::default()
    }
}

#[cfg(target_os = "android")]
#[no_mangle]
fn android_main(app: winit::platform::android::activity::AndroidApp) {
    let options = eframe::NativeOptions {
        android_app: Some(app),
        ..Default::default()
    };
    if let Err(e) = run(pins::load_embedded(), Config::default(), options) {
        eprintln!("Global Status: {e}");
    }
}

fn adapter_label(state: &eframe::egui_wgpu::RenderState) -> String {
    let info = state.adapter.get_info();
    let backend = match info.backend {
        wgpu::Backend::BrowserWebGpu => "WebGPU".to_string(),
        wgpu::Backend::Gl => "WebGL2 / GL".to_string(),
        b => format!("{b:?}"),
    };
    let name = info.name.split(" (").next().unwrap_or_default();
    if name.is_empty() {
        backend
    } else {
        format!("{backend} · {name}")
    }
}

/// Fonts and the dark theme (the globe is a night-sky view, like Cesium's).
pub(crate) fn setup_ctx(ctx: &egui::Context) {
    fonts::install(ctx);
    ctx.set_theme(egui::Theme::Dark);
}

fn now_unix() -> f64 {
    #[cfg(target_arch = "wasm32")]
    {
        js_sys::Date::now() / 1000.0
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs_f64())
            .unwrap_or(0.0)
    }
}

// ---------- app state ----------

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Tab {
    NearMe,
    Lenses,
    Make,
    Alerts,
    More,
}

impl Tab {
    pub const ALL: [Tab; 5] = [Tab::NearMe, Tab::Lenses, Tab::Make, Tab::Alerts, Tab::More];
    pub fn label(self) -> &'static str {
        match self {
            Tab::NearMe => "Near me",
            Tab::Lenses => "Lenses",
            Tab::Make => "Make",
            Tab::Alerts => "Alerts",
            Tab::More => "More",
        }
    }
    pub fn from_slug(s: &str) -> Option<Tab> {
        Some(match s {
            "near" | "nearme" => Tab::NearMe,
            "lenses" => Tab::Lenses,
            "make" => Tab::Make,
            "alerts" => Tab::Alerts,
            "more" => Tab::More,
            _ => return None,
        })
    }
}

/// The three sheet stops, as a share of the screen height.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Stop {
    Peek,
    Half,
    Full,
}

impl Stop {
    fn share(self) -> f32 {
        match self {
            Stop::Peek => 0.17,
            Stop::Half => 0.42,
            Stop::Full => 0.80,
        }
    }
    pub fn from_slug(s: &str) -> Option<Stop> {
        Some(match s {
            "peek" => Stop::Peek,
            "half" => Stop::Half,
            "full" => Stop::Full,
            _ => return None,
        })
    }
}

const LENSES: &[(&str, &str)] = &[
    ("Safety", "Conflict, disasters, outages, radiation"),
    (
        "Power and comms",
        "Grid, internet reachability, radio, mesh",
    ),
    ("Movement", "Aircraft, ships, roads, rail"),
    ("Nature", "Weather, quakes, volcanoes, wildlife"),
    ("Health", "Disease, hunger, air quality"),
    ("Money", "Exchanges, banks, prices"),
    ("Curiosities", "Records, oddities, history, firsts"),
];

const ALERTS: &[(&str, &str)] = &[
    (
        "Power outage within 50 km",
        "Checked on your phone from the outage feed",
    ),
    ("Earthquake M4.5+ within 300 km", "USGS feed"),
    (
        "A catalog site goes down",
        "Reachability checks from downtime-core",
    ),
    (
        "A save point comes into range",
        "Bluetooth, only while the app is open",
    ),
];

pub struct GlobeApp {
    camera: Camera,
    data: pins::PinData,
    adapter: String,
    pub(crate) tab: Tab,
    pub(crate) stop: Stop,
    sheet_drag: Option<f32>,
    search: String,
    show_pins: bool,
    show_coastlines: bool,
    look: Look,
    lenses_on: [bool; 7],
    alerts_on: [bool; 4],
    data_saver: bool,
    selected: Option<usize>,
    picked: Option<(usize, usize)>,
    layers: Vec<Layer>,
    api: String,
    streamer: Streamer,
    coast: Vec<Vec3>,
    last_time: Option<f64>,
    frames: u64,
    frame_ms: f32,
    #[allow(dead_code)]
    imagery_marked: bool,
}

impl GlobeApp {
    pub fn new(data: pins::PinData, adapter: String, config: Config) -> Self {
        let inbox: net::Inbox = Arc::new(Mutex::new(Vec::new()));
        let mut camera = Camera::default();
        if let Some((lat, lon, alt_km)) = config.start_view {
            camera = Camera::new(
                lat,
                lon,
                (alt_km / 6371.0).clamp(camera::MIN_ALT, camera::MAX_ALT),
            );
            camera.tilt = config
                .start_tilt
                .to_radians()
                .min(camera::max_tilt(camera.alt));
        }
        Self {
            camera,
            data,
            adapter,
            tab: Tab::NearMe,
            stop: Stop::Half,
            sheet_drag: None,
            search: String::new(),
            show_pins: false,
            show_coastlines: false,
            look: Look {
                day_imagery: true,
                night_lights: true,
                graticule: false,
                real_sun: config.real_sun,
            },
            lenses_on: [false; 7],
            alerts_on: [false; 4],
            data_saver: false,
            selected: None,
            picked: None,
            layers: layers::ALL
                .into_iter()
                .map(|id| Layer::new(id, config.layers_on.contains(&id)))
                .collect(),
            api: config.api.trim_end_matches('/').to_string(),
            streamer: Streamer::new(
                config.urls(&config.day_packs),
                config.urls(&config.night_packs),
                inbox,
            ),
            coast: coastlines::Coastlines::embedded()
                .map(|c| c.line_list(1.0))
                .unwrap_or_default()
                .into_iter()
                .map(Vec3::from_array)
                .collect(),
            last_time: None,
            frames: 0,
            frame_ms: 0.0,
            imagery_marked: false,
        }
    }

    /// Ask for any layer that is on and not loaded yet.
    fn request_layers(&mut self, ctx: &egui::Context) {
        for (i, l) in self.layers.iter_mut().enumerate() {
            if l.on && matches!(l.status, layers::Status::Off) {
                l.status = layers::Status::Loading;
                net::fetch(
                    l.id.url(&self.api),
                    None,
                    net::Tag::Json { layer: i },
                    self.streamer.inbox.clone(),
                    ctx.clone(),
                );
            }
        }
    }

    /// Finished fetches: imagery tiles to the GPU, JSON to the layers.
    fn drain(&mut self, ctx: &egui::Context, frame: &eframe::Frame) -> bool {
        for (i, res) in self.streamer.drain(ctx) {
            if let Some(l) = self.layers.get_mut(i) {
                match res {
                    Ok(b) => l.load(&b),
                    Err(e) => l.status = layers::Status::Failed(e),
                }
            }
        }
        let Some(state) = frame.wgpu_render_state() else {
            return false;
        };
        let renderer = state.renderer.read();
        let Some(res) = renderer.callback_resources.get::<GlobeResources>() else {
            return false;
        };
        self.streamer.upload(&res.gpu, &state.queue)
    }

    fn centre(&self) -> (f64, f64) {
        (self.camera.lat, self.camera.lon)
    }

    fn nearest(&self, n: usize) -> Vec<(usize, f64, f64)> {
        let (lat, lon) = self.centre();
        let q = self.search.trim().to_lowercase();
        let mut v: Vec<(usize, f64, f64)> = self
            .data
            .pins
            .iter()
            .enumerate()
            .filter(|(_, p)| q.is_empty() || p.label.to_lowercase().contains(&q))
            .map(|(i, p)| {
                let (d, b) = distance_bearing(lat, lon, p.lat, p.lon);
                (i, d, b)
            })
            .collect();
        v.sort_by(|a, b| a.1.total_cmp(&b.1));
        v.truncate(n);
        v
    }

    // ---------- chrome ----------

    fn tab_bar(&mut self, ctx: &egui::Context) {
        let pal = Palette::get(ctx);
        egui::TopBottomPanel::bottom("tabs")
            .exact_height(64.0)
            .frame(
                egui::Frame::NONE
                    .fill(pal.bar)
                    .stroke(Stroke::new(1.0_f32, pal.line)),
            )
            .show(ctx, |ui| {
                let full = ui.max_rect();
                let w = full.width() / Tab::ALL.len() as f32;
                for (i, tab) in Tab::ALL.iter().enumerate() {
                    let rect = Rect::from_min_size(
                        Pos2::new(full.min.x + w * i as f32, full.min.y),
                        Vec2::new(w, 64.0),
                    );
                    let resp = ui.interact(rect, ui.id().with(("tab", i)), Sense::click());
                    let on = self.tab == *tab;
                    let color = if on { pal.accent } else { pal.dim };
                    let p = ui.painter();
                    if on {
                        p.rect_filled(
                            Rect::from_center_size(
                                Pos2::new(rect.center().x, rect.min.y + 2.0),
                                Vec2::new(28.0, 3.0),
                            ),
                            2.0,
                            pal.accent,
                        );
                    }
                    draw_tab_icon(
                        p,
                        *tab,
                        Pos2::new(rect.center().x, rect.min.y + 22.0),
                        color,
                    );
                    p.text(
                        Pos2::new(rect.center().x, rect.min.y + 46.0),
                        egui::Align2::CENTER_CENTER,
                        tab.label(),
                        fonts::semibold(12.0),
                        color,
                    );
                    if resp.clicked() {
                        if self.tab == *tab && self.stop == Stop::Peek {
                            self.stop = Stop::Half;
                        }
                        self.tab = *tab;
                    }
                }
            });
    }

    fn search_bar(&mut self, ctx: &egui::Context) {
        let pal = Palette::get(ctx);
        egui::TopBottomPanel::bottom("search")
            .exact_height(60.0)
            .frame(
                egui::Frame::NONE
                    .fill(pal.sheet)
                    .inner_margin(egui::Margin::symmetric(12, 8)),
            )
            .show(ctx, |ui| {
                ui.add_sized(
                    [ui.available_width(), 44.0],
                    egui::TextEdit::singleline(&mut self.search)
                        .hint_text("Search places, layers, coordinates")
                        .font(egui::FontId::proportional(16.0))
                        .margin(egui::Margin::symmetric(12, 12)),
                );
            });
    }

    fn sheet(&mut self, ctx: &egui::Context) {
        let pal = Palette::get(ctx);
        let screen = ctx.screen_rect().height();
        let target = (self.stop.share() * screen).max(96.0);
        let height = self.sheet_drag.unwrap_or(target);
        egui::TopBottomPanel::bottom("sheet")
            .exact_height(height)
            .frame(
                egui::Frame::NONE
                    .fill(pal.sheet)
                    .corner_radius(egui::CornerRadius {
                        nw: 16,
                        ne: 16,
                        sw: 0,
                        se: 0,
                    })
                    .inner_margin(egui::Margin {
                        left: 16,
                        right: 16,
                        top: 0,
                        bottom: 4,
                    }),
            )
            .show(ctx, |ui| {
                // Drag handle: 28 px tall strip, whole width.
                let (handle, resp) = ui.allocate_exact_size(
                    Vec2::new(ui.available_width(), 28.0),
                    Sense::click_and_drag(),
                );
                ui.painter().rect_filled(
                    Rect::from_center_size(handle.center(), Vec2::new(40.0, 5.0)),
                    3.0,
                    pal.dim,
                );
                if resp.dragged() {
                    let h = self.sheet_drag.unwrap_or(target) - resp.drag_delta().y;
                    self.sheet_drag = Some(h.clamp(96.0, screen * 0.85));
                }
                if resp.drag_stopped() {
                    let h = self.sheet_drag.take().unwrap_or(target) / screen;
                    self.stop = [Stop::Peek, Stop::Half, Stop::Full]
                        .into_iter()
                        .min_by(|a, b| (a.share() - h).abs().total_cmp(&(b.share() - h).abs()))
                        .unwrap_or(Stop::Half);
                }
                if resp.clicked() {
                    self.stop = if self.stop == Stop::Peek {
                        Stop::Half
                    } else {
                        Stop::Peek
                    };
                }
                egui::ScrollArea::vertical()
                    .auto_shrink([false, false])
                    .show(ui, |ui| {
                        ui.spacing_mut().item_spacing.y = 4.0;
                        match self.tab {
                            Tab::NearMe => self.near_me(ui, &pal),
                            Tab::Lenses => self.lenses(ui, &pal),
                            Tab::Make => self.make(ui, &pal),
                            Tab::Alerts => self.alerts(ui, &pal),
                            Tab::More => self.more(ui, &pal),
                        }
                    });
            });
    }

    /// Wide screens: tabs, search and the tab content in a left panel.
    fn side_panel(&mut self, ctx: &egui::Context) {
        let pal = Palette::get(ctx);
        egui::SidePanel::left("side")
            .exact_width(380.0)
            .resizable(false)
            .frame(
                egui::Frame::NONE
                    .fill(pal.sheet)
                    .stroke(Stroke::new(1.0_f32, pal.line))
                    .inner_margin(egui::Margin {
                        left: 16,
                        right: 16,
                        top: 12,
                        bottom: 8,
                    }),
            )
            .show(ctx, |ui| {
                ui.label(
                    egui::RichText::new(APP_NAME)
                        .font(fonts::semibold(20.0))
                        .color(pal.text),
                );
                ui.add_space(8.0);
                ui.horizontal(|ui| {
                    let w = (ui.available_width() - 4.0 * 4.0) / Tab::ALL.len() as f32;
                    for tab in Tab::ALL {
                        let on = self.tab == tab;
                        let (r, resp) = ui.allocate_exact_size(Vec2::new(w, 54.0), Sense::click());
                        let color = if on { pal.accent } else { pal.dim };
                        if on {
                            ui.painter().rect_filled(r, 10.0, pal.row_on);
                        }
                        draw_tab_icon(
                            ui.painter(),
                            tab,
                            Pos2::new(r.center().x, r.min.y + 18.0),
                            color,
                        );
                        ui.painter().text(
                            Pos2::new(r.center().x, r.min.y + 41.0),
                            egui::Align2::CENTER_CENTER,
                            tab.label(),
                            fonts::semibold(11.0),
                            color,
                        );
                        if resp.clicked() {
                            self.tab = tab;
                        }
                    }
                });
                ui.add_space(8.0);
                ui.add_sized(
                    [ui.available_width(), 40.0],
                    egui::TextEdit::singleline(&mut self.search)
                        .hint_text("Search places, layers, coordinates")
                        .font(egui::FontId::proportional(15.0))
                        .margin(egui::Margin::symmetric(12, 10)),
                );
                ui.add_space(6.0);
                egui::ScrollArea::vertical()
                    .auto_shrink([false, false])
                    .show(ui, |ui| {
                        ui.spacing_mut().item_spacing.y = 4.0;
                        match self.tab {
                            Tab::NearMe => self.near_me(ui, &pal),
                            Tab::Lenses => self.lenses(ui, &pal),
                            Tab::Make => self.make(ui, &pal),
                            Tab::Alerts => self.alerts(ui, &pal),
                            Tab::More => self.more(ui, &pal),
                        }
                    });
            });
    }

    // ---------- tabs ----------

    fn near_me(&mut self, ui: &mut egui::Ui, pal: &Palette) {
        if let Some((li, pi)) = self.picked {
            if let Some(p) = self.layers.get(li).and_then(|l| l.points.get(pi)) {
                let layer = self.layers[li].id;
                heading(
                    ui,
                    pal,
                    &p.name,
                    &format!("{} · {}", layer.title(), p.detail),
                );
                ui.horizontal(|ui| {
                    if ui.button("Fly here").clicked() {
                        self.camera.fly_to(p.lat, p.lon, 0.02);
                    }
                    if ui.button("Clear").clicked() {
                        self.picked = None;
                    }
                });
                ui.add_space(6.0);
            }
        }
        heading(
            ui,
            pal,
            "Near the map centre",
            "Sorted nearest first. GPS replaces the map centre once you allow location.",
        );
        let rows = self.nearest(12);
        for (i, d, b) in rows {
            let title = self.data.pins[i].label.clone();
            let detail = format!("{} km · {} · capital", group_thousands(d), compass(b));
            if row(ui, pal, &title, &detail, self.selected == Some(i)).clicked() {
                self.selected = Some(i);
                let p = &self.data.pins[i];
                self.camera.fly_to(p.lat, p.lon, self.camera.alt.min(0.12));
            }
        }
    }

    fn lenses(&mut self, ui: &mut egui::Ui, pal: &Palette) {
        heading(
            ui,
            pal,
            "Live layers",
            "From the Global Status API and the USGS feed. Clusters split as you zoom.",
        );
        for l in self.layers.iter_mut() {
            let line = l.status_line();
            let r = toggle_row(ui, pal, l.id.title(), &line, &mut l.on);
            ui.painter()
                .circle_filled(Pos2::new(r.max.x - 72.0, r.center().y), 6.0, l.id.color());
            ui.painter().circle_stroke(
                Pos2::new(r.max.x - 72.0, r.center().y),
                6.0,
                Stroke::new(1.0_f32, Color32::WHITE),
            );
        }
        ui.add_space(10.0);
        heading(
            ui,
            pal,
            "Starter lenses",
            "Optional. Nothing is hidden or reordered until you turn one on.",
        );
        for (i, (name, what)) in LENSES.iter().enumerate() {
            toggle_row(ui, pal, name, what, &mut self.lenses_on[i]);
        }
        ui.add_space(8.0);
        if big_button(ui, pal, "Reset to neutral").clicked() {
            self.lenses_on = [false; 7];
        }
    }

    fn make(&mut self, ui: &mut egui::Ui, pal: &Palette) {
        let (lat, lon) = self.centre();
        heading(
            ui,
            pal,
            "Coordinate at the map centre",
            "Every format converts both ways in the full build.",
        );
        for (k, v) in [
            ("Decimal", format!("{lat:.5}, {lon:.5}")),
            ("DMS", coords::dms(lat, lon)),
            ("Plus Code", coords::plus_code(lat, lon)),
            ("Maidenhead", coords::maidenhead(lat, lon)),
        ] {
            row(ui, pal, &v, k, false);
        }
        ui.add_space(8.0);
        heading(
            ui,
            pal,
            "New layer",
            "Import, draw or paste. Stays on your phone unless you share it.",
        );
        ui.horizontal(|ui| {
            let w = (ui.available_width() - 16.0) / 3.0;
            for label in ["Import", "Draw", "Paste"] {
                ui.add_sized(
                    [w, 48.0],
                    egui::Button::new(egui::RichText::new(label).font(fonts::semibold(15.0))),
                );
            }
        });
    }

    fn alerts(&mut self, ui: &mut egui::Ui, pal: &Palette) {
        heading(
            ui,
            pal,
            "Alert rules",
            "Rules run on your phone. Nothing about you is sent anywhere.",
        );
        for (i, (name, what)) in ALERTS.iter().enumerate() {
            toggle_row(ui, pal, name, what, &mut self.alerts_on[i]);
        }
    }

    fn more(&mut self, ui: &mut egui::Ui, pal: &Palette) {
        heading(ui, pal, "Layers", "");
        toggle_row(
            ui,
            pal,
            "Blue Marble imagery",
            "NASA GIBS, streamed from PMTiles by range request",
            &mut self.look.day_imagery,
        );
        toggle_row(
            ui,
            pal,
            "Night lights",
            "NASA VIIRS City Lights, on the dark side",
            &mut self.look.night_lights,
        );
        toggle_row(
            ui,
            pal,
            "Real sunlight",
            "Day and night from the current time",
            &mut self.look.real_sun,
        );
        toggle_row(
            ui,
            pal,
            &format!("Catalog capital pins ({})", self.data.pins.len()),
            &self.data.status,
            &mut self.show_pins,
        );
        toggle_row(
            ui,
            pal,
            "Coastline outlines",
            COAST_CREDIT,
            &mut self.show_coastlines,
        );
        toggle_row(
            ui,
            pal,
            "Graticule",
            "15° grid and equator",
            &mut self.look.graticule,
        );
        toggle_row(
            ui,
            pal,
            "Data saver",
            "Text first; globe loads on request",
            &mut self.data_saver,
        );
        ui.add_space(8.0);
        heading(ui, pal, "Renderer", "");
        row(
            ui,
            pal,
            &self.adapter,
            concat!("Global Status ", env!("CARGO_PKG_VERSION")),
            false,
        );
        small(
            ui,
            pal,
            &format!(
                "{:.1} ms a frame (average) · {}",
                self.frame_ms,
                self.streamer.summary()
            ),
        );
        for s in self.streamer.pack_status() {
            small(ui, pal, &s);
        }
        for s in self.streamer.errors.iter().take(4) {
            small(ui, pal, s);
        }
        small(
            ui,
            pal,
            &format!(
                "Camera {:.3}, {:.3} · {:.0} km up · tilt {:.0}°",
                self.camera.lat,
                self.camera.lon,
                self.camera.alt_km(),
                self.camera.tilt.to_degrees()
            ),
        );
        ui.add_space(8.0);
        heading(ui, pal, "Sources and licenses", "");
        for s in [
            "Imagery: NASA Blue Marble and VIIRS City Lights via NASA EOSDIS GIBS (no copyright).",
            "Layers: DOE/ORNL ODIN and UK/Canada grid operators (outages), USGS (quakes), UN, UCDP, CFR and others (designations, violence, zones); see each pin.",
            "Coastlines: Natural Earth 1:110m (public domain).",
            "Text: Inter, SIL Open Font License 1.1.",
            "Catalogs: Global Status contributors, MIT or Apache-2.0.",
        ] {
            small(ui, pal, s);
        }
    }

    /// Text for the hidden screen-reader mirror on the web.
    #[cfg_attr(not(target_arch = "wasm32"), allow(dead_code))]
    fn a11y_items(&self) -> Vec<String> {
        match self.tab {
            Tab::NearMe => self
                .nearest(12)
                .into_iter()
                .map(|(i, d, b)| {
                    format!(
                        "{}, {} kilometres {}",
                        self.data.pins[i].label,
                        group_thousands(d),
                        compass(b)
                    )
                })
                .collect(),
            Tab::Lenses => {
                self.layers
                    .iter()
                    .map(|l| {
                        format!(
                            "{}: {}. {}",
                            l.id.title(),
                            l.status_line(),
                            if l.on { "On" } else { "Off" }
                        )
                    })
                    .chain(
                        LENSES.iter().zip(self.lenses_on).map(|((n, w), on)| {
                            format!("{n}: {w}. {}", if on { "On" } else { "Off" })
                        }),
                    )
                    .collect()
            }
            Tab::Make => {
                let (lat, lon) = self.centre();
                vec![
                    format!("Decimal {lat:.5}, {lon:.5}"),
                    format!("DMS {}", coords::dms(lat, lon)),
                    format!("Plus Code {}", coords::plus_code(lat, lon)),
                    format!("Maidenhead {}", coords::maidenhead(lat, lon)),
                ]
            }
            Tab::Alerts => ALERTS
                .iter()
                .zip(self.alerts_on)
                .map(|((n, w), on)| format!("{n}: {w}. {}", if on { "On" } else { "Off" }))
                .collect(),
            Tab::More => vec![format!("Renderer {}", self.adapter)],
        }
    }

    // ---------- globe ----------

    fn globe(&mut self, ui: &mut egui::Ui, dt: f32) {
        let pal = Palette::get(ui.ctx());
        let (rect, response) = ui.allocate_exact_size(ui.available_size(), Sense::click_and_drag());
        let size = [rect.width(), rect.height()];
        let local = |p: Pos2| [p.x - rect.min.x, p.y - rect.min.y];

        // ----- input: drag pans (ground follows the finger), ctrl / right /
        // two-finger drag tilts, wheel and pinch zoom toward the pointer.
        let (scroll, pinch, multi, ctrl, secondary) = ui.input(|i| {
            (
                i.smooth_scroll_delta.y,
                i.zoom_delta(),
                i.multi_touch(),
                i.modifiers.ctrl || i.modifiers.command,
                i.pointer.secondary_down(),
            )
        });
        if response.drag_started() {
            self.camera.begin_drag();
        }
        if response.dragged() {
            let d = response.drag_delta();
            let two = multi.is_some_and(|m| m.num_touches >= 2);
            if ctrl || secondary {
                self.camera.tilt_by(-d.y);
            } else if two {
                if let Some(m) = multi {
                    self.camera.tilt_by(-m.translation_delta.y);
                }
            } else {
                self.camera.drag(d.x, d.y, rect.height(), dt);
            }
        }
        if response.drag_stopped() {
            self.camera.end_drag();
        }
        let view0 = self.camera.view(size);
        let toward = response.hover_pos().and_then(|h| view0.pick(local(h)));
        if response.hovered() && scroll != 0.0 {
            self.camera
                .zoom((-f64::from(scroll) * 0.0025).exp(), toward);
        }
        if pinch != 1.0 {
            self.camera.zoom(1.0 / f64::from(pinch), toward);
        }
        if response.double_clicked() {
            self.camera.zoom(0.35, toward);
        }
        let moving = self.camera.update(dt);
        let view = self.camera.view(size);

        // ----- imagery streaming: aim the clip levels at the ground under
        // the screen centre, at the zoom where texels match pixels.
        let ppp = ui.ctx().pixels_per_point() as f64;
        let centre = view
            .pick([size[0] * 0.5, size[1] * 0.5])
            .unwrap_or((self.camera.lat, self.camera.lon));
        let zoom = stream::ideal_zoom(view.points_per_radian(self.camera.alt) * ppp, centre.0);
        self.streamer.aim(centre.0, centre.1, zoom);
        self.streamer.request(ui.ctx(), centre);

        let sun = if self.look.real_sun {
            sun_direction(now_unix())
        } else {
            // Flat light from over the viewer's shoulder.
            (view.eye.normalize() + view.up * 0.6 - view.right * 0.4).normalize()
        };
        let globals = Globals::new(
            &view,
            sun,
            self.look.real_sun,
            self.look,
            &self.streamer.level_states(),
        );
        ui.painter()
            .add(eframe::egui_wgpu::Callback::new_paint_callback(
                rect,
                GlobeCallback { globals },
            ));

        let painter = ui.painter_at(rect);

        // ----- coastlines (optional, anti-aliased by egui).
        if self.show_coastlines {
            let stroke = Stroke::new(1.0_f32, Color32::from_rgba_unmultiplied(200, 225, 255, 150));
            for seg in self.coast.chunks_exact(2) {
                if !(view.sees(seg[0]) && view.sees(seg[1])) {
                    continue;
                }
                if let (Some(a), Some(b)) = (view.project(seg[0]), view.project(seg[1])) {
                    painter.line_segment(
                        [
                            rect.min + Vec2::new(a[0], a[1]),
                            rect.min + Vec2::new(b[0], b[1]),
                        ],
                        stroke,
                    );
                }
            }
        }

        // ----- catalog pins (off by default; the live layers replace them).
        if self.show_pins {
            for (i, pin) in self.data.pins.iter().enumerate() {
                let u = pin.unit();
                if !view.sees(u) {
                    continue;
                }
                if let Some([x, y]) = view.project(u) {
                    let pos = rect.min + Vec2::new(x, y);
                    let c = if self.selected == Some(i) {
                        Color32::GOLD
                    } else {
                        Color32::from_rgb(120, 220, 150)
                    };
                    painter.circle_filled(pos, 3.5, c);
                    painter.circle_stroke(
                        pos,
                        3.5,
                        Stroke::new(1.0_f32, Color32::from_black_alpha(160)),
                    );
                }
            }
        }

        // ----- live layers: Cesium-style billboards with clustering.
        let cell = if rect.width() < 600.0 { 58.0 } else { 54.0 };
        let drawn = layers::draw(&painter, rect.min, &view, &self.layers, self.picked, cell);
        if response.clicked() {
            if let Some(tap) = response.interact_pointer_pos() {
                let hit = drawn
                    .iter()
                    .filter(|d| d.pos.distance(tap) <= d.radius.max(14.0))
                    .min_by(|a, b| a.pos.distance(tap).total_cmp(&b.pos.distance(tap)));
                match hit.map(|d| d.what.clone()) {
                    Some(Hit::Point { layer, index }) => {
                        self.picked = Some((layer, index));
                        self.tab = Tab::NearMe;
                        if self.stop == Stop::Peek {
                            self.stop = Stop::Half;
                        }
                    }
                    Some(Hit::Cluster { lat, lon, .. }) => {
                        self.camera
                            .fly_to(lat, lon, (self.camera.alt * 0.3).max(0.004));
                    }
                    None => {}
                }
            }
        }

        // ----- picked point card, floating over the globe.
        if let Some((li, pi)) = self.picked {
            if let Some(p) = self.layers.get(li).and_then(|l| l.points.get(pi)) {
                let w = (rect.width() - 24.0).min(360.0);
                let card =
                    Rect::from_min_size(rect.min + Vec2::new(12.0, 34.0), Vec2::new(w, 58.0));
                painter.rect_filled(card, 12.0, pal.bar.gamma_multiply(0.92));
                painter.rect_filled(
                    Rect::from_min_size(card.min, Vec2::new(5.0, card.height())),
                    egui::CornerRadius {
                        nw: 12,
                        sw: 12,
                        ne: 0,
                        se: 0,
                    },
                    self.layers[li].id.color(),
                );
                let name: String = p.name.chars().take(40).collect();
                let detail: String = p.detail.chars().take(56).collect();
                painter.text(
                    card.min + Vec2::new(16.0, 10.0),
                    egui::Align2::LEFT_TOP,
                    name,
                    fonts::semibold(15.0),
                    pal.text,
                );
                painter.text(
                    card.min + Vec2::new(16.0, 32.0),
                    egui::Align2::LEFT_TOP,
                    detail,
                    egui::FontId::proportional(12.0),
                    pal.dim,
                );
            }
        }

        // ----- passive status line and credits.
        let live: usize = self
            .layers
            .iter()
            .filter(|l| l.on)
            .map(|l| l.points.len())
            .sum();
        painter.text(
            rect.min + Vec2::new(12.0, 10.0),
            egui::Align2::LEFT_TOP,
            format!(
                "{live} live points · {} · {}",
                format_alt(self.camera.alt_km()),
                if self.look.real_sun {
                    "sunlight now"
                } else {
                    "flat light"
                }
            ),
            egui::FontId::proportional(12.0),
            pal.on_globe,
        );
        painter.text(
            rect.right_bottom() + Vec2::new(-10.0, -8.0),
            egui::Align2::RIGHT_BOTTOM,
            "NASA GIBS · USGS · Global Status",
            egui::FontId::proportional(10.0),
            pal.on_globe_dim,
        );

        // ----- thumb controls on the right edge, low: zoom in/out, reset north-up.
        for (k, label) in [(0.0, "+"), (1.0, "−"), (2.0, "⌂")] {
            let c = Pos2::new(rect.max.x - 34.0, rect.max.y - 176.0 + 56.0 * k);
            let r = Rect::from_center_size(c, Vec2::splat(48.0));
            let resp = ui.interact(r, ui.id().with(("zoom", label)), Sense::click());
            painter.circle_filled(c + Vec2::new(0.0, 1.5), 23.0, Color32::from_black_alpha(70));
            painter.circle_filled(c, 22.0, pal.bar.gamma_multiply(0.92));
            painter.circle_stroke(c, 22.0, Stroke::new(1.0_f32, pal.line));
            if label == "⌂" {
                // Home: a small house outline (the font has no glyph for it).
                let st = Stroke::new(2.0_f32, pal.text);
                let (l, rr, t, b) = (c.x - 7.0, c.x + 7.0, c.y - 1.0, c.y + 8.0);
                painter.line_segment(
                    [Pos2::new(c.x - 10.0, c.y + 1.0), Pos2::new(c.x, c.y - 9.0)],
                    st,
                );
                painter.line_segment(
                    [Pos2::new(c.x, c.y - 9.0), Pos2::new(c.x + 10.0, c.y + 1.0)],
                    st,
                );
                painter.line_segment([Pos2::new(l, t), Pos2::new(l, b)], st);
                painter.line_segment([Pos2::new(rr, t), Pos2::new(rr, b)], st);
                painter.line_segment([Pos2::new(l, b), Pos2::new(rr, b)], st);
            } else {
                painter.text(
                    c,
                    egui::Align2::CENTER_CENTER,
                    label,
                    fonts::semibold(22.0),
                    pal.text,
                );
            }
            if resp.clicked() {
                match label {
                    "+" => self.camera.zoom(0.5, None),
                    "−" => self.camera.zoom(2.0, None),
                    _ => {
                        self.camera.tilt = 0.0;
                        self.camera.fly_to(self.camera.lat, self.camera.lon, 2.6);
                    }
                }
            }
        }

        if moving || !self.camera.is_settled() {
            ui.ctx().request_repaint();
        }
    }
}

fn format_alt(km: f64) -> String {
    if km >= 10.0 {
        format!("{:.0} km up", km)
    } else {
        format!("{:.1} km up", km)
    }
}

/// Screens at least this wide get a side panel instead of a bottom sheet.
const WIDE: f32 = 820.0;

impl eframe::App for GlobeApp {
    fn update(&mut self, ctx: &egui::Context, frame: &mut eframe::Frame) {
        #[cfg(target_arch = "wasm32")]
        if let Some(t) = web::take_requested_tab() {
            self.tab = t;
        }
        let now = ctx.input(|i| i.time);
        let dt = self.last_time.map_or(1.0 / 60.0, |t| (now - t) as f32);
        self.last_time = Some(now);
        if self.frames > 0 {
            let ms = dt * 1000.0;
            self.frame_ms = if self.frame_ms == 0.0 {
                ms
            } else {
                self.frame_ms * 0.95 + ms * 0.05
            };
        }
        self.frames += 1;

        self.request_layers(ctx);
        let uploaded = self.drain(ctx, frame);

        if ctx.screen_rect().width() >= WIDE {
            self.side_panel(ctx);
        } else {
            self.tab_bar(ctx);
            self.search_bar(ctx);
            self.sheet(ctx);
        }
        egui::CentralPanel::default()
            .frame(egui::Frame::NONE.fill(Color32::BLACK))
            .show(ctx, |ui| self.globe(ui, dt));
        #[cfg(target_arch = "wasm32")]
        web::sync_mirror(self.tab, &self.a11y_items());
        #[cfg(target_arch = "wasm32")]
        {
            if self.frames == 2 {
                web::mark("__gsFirstFrameMs");
            }
            if !self.imagery_marked && self.streamer.level_states()[0].mask == u64::MAX {
                self.imagery_marked = true;
                web::mark("__gsImageryMs");
            }
        }
        if uploaded || self.streamer.busy() {
            ctx.request_repaint();
        } else if self.look.real_sun {
            // The terminator moves slowly; one redraw a minute is plenty when idle.
            ctx.request_repaint_after(std::time::Duration::from_secs(60));
        }
    }
}

// ---------- widgets ----------

#[derive(Clone, Copy)]
struct Palette {
    sheet: Color32,
    bar: Color32,
    line: Color32,
    text: Color32,
    dim: Color32,
    accent: Color32,
    row_on: Color32,
    on_globe: Color32,
    on_globe_dim: Color32,
}

impl Palette {
    fn get(ctx: &egui::Context) -> Self {
        let dark = ctx.style().visuals.dark_mode;
        if dark {
            Self {
                sheet: Color32::from_rgb(16, 20, 27),
                bar: Color32::from_rgb(11, 14, 19),
                line: Color32::from_rgb(40, 47, 58),
                text: Color32::from_rgb(236, 240, 245),
                dim: Color32::from_rgb(140, 150, 165),
                accent: Color32::from_rgb(90, 170, 255),
                row_on: Color32::from_rgb(28, 40, 58),
                on_globe: Color32::from_rgb(220, 228, 238),
                on_globe_dim: Color32::from_rgb(150, 160, 175),
            }
        } else {
            Self {
                sheet: Color32::from_rgb(250, 251, 252),
                bar: Color32::WHITE,
                line: Color32::from_rgb(220, 224, 230),
                text: Color32::from_rgb(17, 20, 26),
                dim: Color32::from_rgb(95, 104, 118),
                accent: Color32::from_rgb(20, 100, 220),
                row_on: Color32::from_rgb(228, 238, 252),
                on_globe: Color32::from_rgb(220, 228, 238),
                on_globe_dim: Color32::from_rgb(150, 160, 175),
            }
        }
    }
}

fn heading(ui: &mut egui::Ui, pal: &Palette, title: &str, sub: &str) {
    ui.add_space(4.0);
    ui.label(
        egui::RichText::new(title)
            .font(fonts::semibold(18.0))
            .color(pal.text),
    );
    if !sub.is_empty() {
        ui.label(egui::RichText::new(sub).size(13.0).color(pal.dim));
    }
    ui.add_space(4.0);
}

fn small(ui: &mut egui::Ui, pal: &Palette, s: &str) {
    ui.label(egui::RichText::new(s).size(12.0).color(pal.dim));
}

/// A 56 px tappable row: title over detail.
fn row(ui: &mut egui::Ui, pal: &Palette, title: &str, detail: &str, on: bool) -> egui::Response {
    let (rect, resp) =
        ui.allocate_exact_size(Vec2::new(ui.available_width(), 56.0), Sense::click());
    let p = ui.painter();
    if on || resp.hovered() {
        p.rect_filled(
            rect,
            10.0,
            if on {
                pal.row_on
            } else {
                pal.row_on.gamma_multiply(0.5)
            },
        );
    }
    p.text(
        rect.min + Vec2::new(12.0, 9.0),
        egui::Align2::LEFT_TOP,
        title,
        fonts::semibold(16.0),
        pal.text,
    );
    p.text(
        rect.min + Vec2::new(12.0, 31.0),
        egui::Align2::LEFT_TOP,
        detail,
        egui::FontId::proportional(13.0),
        pal.dim,
    );
    p.hline(rect.x_range(), rect.max.y, Stroke::new(1.0_f32, pal.line));
    resp
}

/// A row with a switch; the whole row toggles.
fn toggle_row(
    ui: &mut egui::Ui,
    pal: &Palette,
    title: &str,
    detail: &str,
    value: &mut bool,
) -> Rect {
    let resp = row(ui, pal, title, detail, false);
    if resp.clicked() {
        *value = !*value;
    }
    let r = resp.rect;
    let track = Rect::from_center_size(
        Pos2::new(r.max.x - 34.0, r.center().y),
        Vec2::new(44.0, 26.0),
    );
    let t = ui.ctx().animate_bool(resp.id, *value);
    let p = ui.painter();
    p.rect_filled(track, 13.0, if *value { pal.accent } else { pal.line });
    let x = egui::lerp(track.min.x + 13.0..=track.max.x - 13.0, t);
    p.circle_filled(Pos2::new(x, track.center().y), 10.0, Color32::WHITE);
    r
}

fn big_button(ui: &mut egui::Ui, pal: &Palette, label: &str) -> egui::Response {
    ui.add_sized(
        [ui.available_width(), 48.0],
        egui::Button::new(
            egui::RichText::new(label)
                .font(fonts::semibold(16.0))
                .color(pal.text),
        )
        .corner_radius(10.0),
    )
}

fn draw_tab_icon(p: &egui::Painter, tab: Tab, c: Pos2, color: Color32) {
    let s = Stroke::new(2.0_f32, color);
    match tab {
        Tab::NearMe => {
            p.circle_stroke(c, 9.0, s);
            p.circle_filled(c, 3.5, color);
        }
        Tab::Lenses => {
            p.circle_stroke(c + Vec2::new(-4.5, 0.0), 7.0, s);
            p.circle_stroke(c + Vec2::new(4.5, 0.0), 7.0, s);
        }
        Tab::Make => {
            p.line_segment([c + Vec2::new(-9.0, 0.0), c + Vec2::new(9.0, 0.0)], s);
            p.line_segment([c + Vec2::new(0.0, -9.0), c + Vec2::new(0.0, 9.0)], s);
        }
        Tab::Alerts => {
            let pts = vec![
                c + Vec2::new(0.0, -10.0),
                c + Vec2::new(10.0, 8.0),
                c + Vec2::new(-10.0, 8.0),
            ];
            p.add(egui::Shape::closed_line(pts, s));
            p.line_segment([c + Vec2::new(0.0, -3.0), c + Vec2::new(0.0, 2.0)], s);
            p.circle_filled(c + Vec2::new(0.0, 5.0), 1.2, color);
        }
        Tab::More => {
            for dx in [-7.0, 0.0, 7.0] {
                p.circle_filled(c + Vec2::new(dx, 0.0), 2.4, color);
            }
        }
    }
}

fn compass(bearing: f64) -> &'static str {
    const D: [&str; 8] = [
        "north",
        "north-east",
        "east",
        "south-east",
        "south",
        "south-west",
        "west",
        "north-west",
    ];
    D[(((bearing + 22.5) / 45.0) as usize) % 8]
}

fn group_thousands(km: f64) -> String {
    let n = km.round() as u64;
    let s = n.to_string();
    let mut out = String::new();
    for (i, ch) in s.chars().enumerate() {
        if i > 0 && (s.len() - i) % 3 == 0 {
            out.push(',');
        }
        out.push(ch);
    }
    out
}
