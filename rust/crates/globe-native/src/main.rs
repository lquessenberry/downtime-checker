//! `downtime-globe`: desktop entry point for the Global Status native globe.
//!
//! `downtime-globe --summary` prints the loaded catalog without opening a
//! window (useful on headless CI). `--root DIR` points at a catalog folder;
//! without it the app searches upward from the working directory and the
//! executable, then falls back to the catalogs built into the binary.
//! `--screenshot FILE` renders the globe and coastlines headlessly to a PNG.
//! `--tiles DIR` (or `GS_TILES_DIR`) points at the PMTiles imagery packs;
//! `--api DIR` at a folder holding `api/*.json` for the live layers.

//!
//! The browser build is the library (`web.rs`); on wasm32 this binary is an
//! empty stub so `cargo build --target wasm32-unknown-unknown` still works.

#[cfg(target_arch = "wasm32")]
fn main() {}

#[cfg(not(target_arch = "wasm32"))]
use std::path::PathBuf;

#[cfg(not(target_arch = "wasm32"))]
fn main() -> eframe::Result<()> {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|a| a == "--version" || a == "-V") {
        println!("downtime-globe {}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    let root = arg_value(&args, "--root").map(PathBuf::from);
    // Folder with the PMTiles imagery packs (bluemarble-*.pmtiles, citylights-*.pmtiles).
    let tiles = arg_value(&args, "--tiles").or_else(|| std::env::var("GS_TILES_DIR").ok());
    let mut config = downtime_globe_native::Config::default();
    if let Some(dir) = &tiles {
        config.tiles = dir.clone();
    }
    if let Some(api) = arg_value(&args, "--api") {
        config.api = api;
    }
    let data = downtime_globe_native::pins::load(root.as_deref());

    if args.iter().any(|a| a == "--summary") {
        println!("{}", data.summary());
        return Ok(());
    }
    if let Some(path) = arg_value(&args, "--screenshot") {
        let width = arg_value(&args, "--width")
            .and_then(|s| s.parse().ok())
            .unwrap_or(1600);
        let height = arg_value(&args, "--height")
            .and_then(|s| s.parse().ok())
            .unwrap_or(1000);
        downtime_globe_native::screenshot::write_default_png(
            std::path::Path::new(&path),
            width,
            height,
            tiles.as_deref().map(std::path::Path::new),
        )
        .map_err(|e| eframe::Error::AppCreation(e.into()))?;
        println!("wrote {path} ({width}x{height})");
        return Ok(());
    }
    downtime_globe_native::run(data, config, downtime_globe_native::desktop_options())
}

#[cfg(not(target_arch = "wasm32"))]
fn arg_value(args: &[String], name: &str) -> Option<String> {
    args.iter()
        .position(|a| a == name)
        .and_then(|i| args.get(i + 1).cloned())
}
