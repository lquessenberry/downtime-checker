//! Tiny fetch layer: HTTP(S) with optional byte range in the browser, local
//! files on the desktop. Results land in a shared inbox the app drains each
//! frame; the egui context is woken when something arrives.

use std::sync::{Arc, Mutex};

use eframe::egui;

/// What a finished request was for.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Tag {
    /// First bytes of pack `pack`, candidate URL index `alt`.
    Header {
        pack: usize,
        alt: usize,
    },
    Leaf {
        pack: usize,
        offset: u64,
    },
    Tile {
        pack: usize,
        level: usize,
        z: u8,
        x: u32,
        y: u32,
    },
    Json {
        layer: usize,
    },
}

pub type Inbox = Arc<Mutex<Vec<(Tag, Result<Vec<u8>, String>)>>>;

/// Start a request; the result is pushed to `inbox` under `tag`.
pub fn fetch(url: String, range: Option<(u64, u64)>, tag: Tag, inbox: Inbox, ctx: egui::Context) {
    #[cfg(target_arch = "wasm32")]
    wasm_bindgen_futures::spawn_local(async move {
        let r = web::fetch(&url, range).await;
        inbox.lock().unwrap().push((tag, r));
        ctx.request_repaint();
    });
    #[cfg(not(target_arch = "wasm32"))]
    std::thread::spawn(move || {
        let r = native::fetch(&url, range);
        inbox.lock().unwrap().push((tag, r));
        ctx.request_repaint();
    });
}

#[cfg(target_arch = "wasm32")]
mod web {
    use wasm_bindgen::{JsCast, JsValue};
    use wasm_bindgen_futures::JsFuture;

    pub async fn fetch(url: &str, range: Option<(u64, u64)>) -> Result<Vec<u8>, String> {
        let go = async {
            let window = web_sys::window().ok_or("no window")?;
            let init = web_sys::RequestInit::new();
            init.set_method("GET");
            init.set_mode(web_sys::RequestMode::Cors);
            if let Some((start, len)) = range {
                let h = web_sys::Headers::new()?;
                h.set("Range", &format!("bytes={}-{}", start, start + len - 1))?;
                init.set_headers(&h);
            }
            let req = web_sys::Request::new_with_str_and_init(url, &init)?;
            let resp: web_sys::Response = JsFuture::from(window.fetch_with_request(&req))
                .await?
                .dyn_into()?;
            if !resp.ok() {
                return Err(JsValue::from_str(&format!("HTTP {}", resp.status())));
            }
            let status = resp.status();
            let buf = JsFuture::from(resp.array_buffer()?).await?;
            let mut bytes = js_sys::Uint8Array::new(&buf).to_vec();
            // A server without range support answers 200 with the whole file.
            if let (Some((start, len)), 200) = (range, status) {
                let s = (start as usize).min(bytes.len());
                let e = (start + len).min(bytes.len() as u64) as usize;
                bytes = bytes[s..e].to_vec();
            }
            Ok::<_, JsValue>(bytes)
        };
        go.await
            .map_err(|e| e.as_string().unwrap_or_else(|| format!("{e:?}")))
    }
}

#[cfg(not(target_arch = "wasm32"))]
mod native {
    use std::io::{Read, Seek, SeekFrom};

    /// Local files only (`file://` or a plain path). The desktop app has no
    /// HTTP client yet; live layers are a web-build feature for now.
    pub fn fetch(url: &str, range: Option<(u64, u64)>) -> Result<Vec<u8>, String> {
        if url.starts_with("http://") || url.starts_with("https://") {
            return Err("network fetch is not built into the desktop app yet".into());
        }
        let path = url.strip_prefix("file://").unwrap_or(url);
        // `/api/outages` in a local folder is `api/outages.json`.
        let json = format!("{path}.json");
        let path = if std::path::Path::new(path).exists() {
            path
        } else {
            json.as_str()
        };
        let mut f = std::fs::File::open(path).map_err(|e| format!("{path}: {e}"))?;
        match range {
            Some((start, len)) => {
                f.seek(SeekFrom::Start(start)).map_err(|e| e.to_string())?;
                let mut buf = Vec::with_capacity(len as usize);
                f.take(len)
                    .read_to_end(&mut buf)
                    .map_err(|e| e.to_string())?;
                Ok(buf)
            }
            None => {
                let mut buf = Vec::new();
                f.read_to_end(&mut buf).map_err(|e| e.to_string())?;
                Ok(buf)
            }
        }
    }
}
