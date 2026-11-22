//! Browser entry point: the same globe and egui UI, drawn by wgpu on a
//! `<canvas>` through WebGPU, or WebGL2 where WebGPU is missing.
//!
//! URL options: `?tab=near|lenses|make|alerts|more`, `?sheet=peek|half|full`,
//! `?tiles=URL_PREFIX` (folder with the PMTiles packs; else the canvas's
//! `data-tiles`, else `tiles`), `?day=a.pmtiles,b.pmtiles` and
//! `?night=...` (packs to try in order; else `data-day` / `data-night`),
//! `?api=ORIGIN` for `/api/*` (else `data-api`, else same origin),
//! `?layers=outages,quakes,...`, `?view=lat,lon,km[,tilt]` and `?sun=flat`.
//!
//! egui 0.32 drops its AccessKit tree on the web, so this file keeps a small
//! hidden DOM mirror of the tab bar and the sheet for screen readers: real
//! `<button role=tab>` elements that switch tabs, and a polite live list of
//! the rows on screen.

use std::cell::RefCell;

use wasm_bindgen::{closure::Closure, prelude::*, JsCast};

use crate::layers::LayerId;
use crate::render::GlobeResources;
use crate::{adapter_label, pins, Config, GlobeApp, Stop, Tab};

/// Start the globe on the `<canvas id=...>` element.
#[wasm_bindgen]
pub async fn start(canvas_id: String) -> Result<(), JsValue> {
    let window = web_sys::window().ok_or_else(|| JsValue::from_str("no window"))?;
    let document = window
        .document()
        .ok_or_else(|| JsValue::from_str("no document"))?;
    let canvas = document
        .get_element_by_id(&canvas_id)
        .ok_or_else(|| JsValue::from_str("canvas not found"))?
        .dyn_into::<web_sys::HtmlCanvasElement>()?;
    let params = web_sys::UrlSearchParams::new_with_str(&window.location().search()?)?;
    let opt = |k: &str| {
        params
            .get(k)
            .or_else(|| canvas.get_attribute(&format!("data-{k}")))
    };
    let list = |s: String| -> Vec<String> {
        s.split(',')
            .map(|x| x.trim().to_string())
            .filter(|x| !x.is_empty())
            .collect()
    };
    let tab = params.get("tab").and_then(|s| Tab::from_slug(&s));
    let stop = params.get("sheet").and_then(|s| Stop::from_slug(&s));
    let mut config = Config::default();
    if let Some(t) = opt("tiles") {
        config.tiles = t;
    }
    if let Some(d) = opt("day") {
        config.day_packs = list(d);
    }
    if let Some(n) = opt("night") {
        config.night_packs = list(n);
    }
    if let Some(a) = opt("api") {
        config.api = a;
    }
    if let Some(l) = opt("layers") {
        config.layers_on = list(l)
            .iter()
            .filter_map(|s| LayerId::from_slug(s))
            .collect();
    }
    if params.get("sun").as_deref() == Some("flat") {
        config.real_sun = false;
    }
    if let Some(v) = params.get("view") {
        let n: Vec<f64> = v.split(',').filter_map(|x| x.trim().parse().ok()).collect();
        if n.len() >= 3 {
            config.start_view = Some((n[0], n[1], n[2]));
            config.start_tilt = n.get(3).copied().unwrap_or(0.0);
        }
    }
    build_mirror(&document, &canvas)?;
    eframe::WebRunner::new()
        .start(
            canvas,
            eframe::WebOptions::default(),
            Box::new(move |cc| {
                let state = cc
                    .wgpu_render_state
                    .as_ref()
                    .ok_or("the wgpu renderer is not available")?;
                GlobeResources::install(state);
                crate::setup_ctx(&cc.egui_ctx);
                let mut app = GlobeApp::new(pins::load_embedded(), adapter_label(state), config);
                if let Some(t) = tab {
                    app.tab = t;
                }
                if let Some(s) = stop {
                    app.stop = s;
                }
                Ok(Box::new(app))
            }),
        )
        .await
}

/// Record a startup milestone on `window` (milliseconds since navigation) so
/// probes can read it: `__gsFirstFrameMs` (first globe frame drawn) and
/// `__gsImageryMs` (the whole-world imagery level fully loaded).
pub fn mark(key: &str) {
    let Some(w) = web_sys::window() else { return };
    let now = js_sys::Reflect::get(&w, &"performance".into())
        .ok()
        .and_then(|p| {
            let f = js_sys::Reflect::get(&p, &"now".into()).ok()?;
            f.dyn_into::<js_sys::Function>()
                .ok()?
                .call0(&p)
                .ok()?
                .as_f64()
        })
        .unwrap_or(-1.0);
    let _ = js_sys::Reflect::set(&w, &key.into(), &now.into());
    web_sys::console::log_1(&format!("globe: {key} = {now:.0}").into());
}

// ---------- hidden screen-reader mirror ----------

struct Mirror {
    tabs: Vec<web_sys::Element>,
    list: web_sys::Element,
    last: Option<(Tab, Vec<String>)>,
    requested: Option<Tab>,
}

thread_local! {
    static MIRROR: RefCell<Option<Mirror>> = const { RefCell::new(None) };
}

const VISUALLY_HIDDEN: &str =
    "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";

fn build_mirror(
    document: &web_sys::Document,
    canvas: &web_sys::HtmlCanvasElement,
) -> Result<(), JsValue> {
    canvas.set_attribute(
        "aria-label",
        "Globe. The same content is available as text below.",
    )?;
    let root = document.create_element("div")?;
    root.set_id("gs-a11y");
    root.set_attribute("style", VISUALLY_HIDDEN)?;
    let nav = document.create_element("div")?;
    nav.set_attribute("role", "tablist")?;
    nav.set_attribute("aria-label", "Global Status sections")?;
    let mut tabs = Vec::new();
    for tab in Tab::ALL {
        let b = document.create_element("button")?;
        b.set_attribute("role", "tab")?;
        b.set_text_content(Some(tab.label()));
        let on_click = Closure::<dyn FnMut()>::new(move || {
            MIRROR.with(|m| {
                if let Some(m) = m.borrow_mut().as_mut() {
                    m.requested = Some(tab);
                }
            });
        });
        b.add_event_listener_with_callback("click", on_click.as_ref().unchecked_ref())?;
        on_click.forget();
        nav.append_child(&b)?;
        tabs.push(b);
    }
    let list = document.create_element("ul")?;
    list.set_attribute("aria-live", "polite")?;
    root.append_child(&nav)?;
    root.append_child(&list)?;
    document.body().ok_or("no body")?.append_child(&root)?;
    MIRROR.with(|m| {
        *m.borrow_mut() = Some(Mirror {
            tabs,
            list,
            last: None,
            requested: None,
        })
    });
    Ok(())
}

/// A tab picked from the mirror since the last frame.
pub fn take_requested_tab() -> Option<Tab> {
    MIRROR.with(|m| m.borrow_mut().as_mut().and_then(|m| m.requested.take()))
}

/// Update the mirror when the tab or the rows change (not every frame).
pub fn sync_mirror(tab: Tab, items: &[String]) {
    MIRROR.with(|m| {
        let mut m = m.borrow_mut();
        let Some(m) = m.as_mut() else { return };
        if m.last
            .as_ref()
            .is_some_and(|(t, i)| *t == tab && i == items)
        {
            return;
        }
        for (el, t) in m.tabs.iter().zip(Tab::ALL) {
            let _ = el.set_attribute("aria-selected", if t == tab { "true" } else { "false" });
        }
        let Some(doc) = web_sys::window().and_then(|w| w.document()) else {
            return;
        };
        m.list.set_text_content(None);
        let _ = m.list.set_attribute("aria-label", tab.label());
        for s in items {
            if let Ok(li) = doc.create_element("li") {
                li.set_text_content(Some(s));
                let _ = m.list.append_child(&li);
            }
        }
        m.last = Some((tab, items.to_vec()));
    });
}
