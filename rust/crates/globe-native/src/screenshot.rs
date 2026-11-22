//! Headless wgpu render of the globe (imagery, atmosphere, stars) to a PNG.
//!
//! Used by `downtime-globe --screenshot PATH`. The egui overlay (pins, sheet)
//! is not in this image. Imagery comes from local PMTiles packs: the whole
//! world at zoom 3 plus night lights, the same base level the app streams first.

use std::path::Path;

use crate::camera::Camera;
use crate::render::{Globals, GlobeGpu, LevelState, Look, SLOTS};

const FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;

/// Render the default North America view.
pub fn write_default_png(
    path: &Path,
    width: u32,
    height: u32,
    tiles: Option<&Path>,
) -> Result<(), String> {
    write_png(path, width, height, Camera::default(), tiles)
}

/// Load zoom `z` (at most 3, so it fits one 8×8 level) of the first pack found.
fn fill_level(
    gpu: &GlobeGpu,
    queue: &wgpu::Queue,
    texture: usize,
    dir: &Path,
    names: &[&str],
) -> Option<LevelState> {
    for name in names {
        let Ok(bytes) = std::fs::read(dir.join(name)) else {
            continue;
        };
        let Ok(archive) = crate::pmtiles::Archive::open(&bytes) else {
            continue;
        };
        let z = archive.header.max_zoom.min(3);
        let n = 1u32 << z;
        let mut mask = 0u64;
        for y in 0..n {
            for x in 0..n {
                let Ok(Some(t)) = archive.tile(z, x, y) else {
                    continue;
                };
                let Ok(rgba) = crate::imagery::decode_tile(t) else {
                    continue;
                };
                gpu.upload_tile(queue, texture, (x % SLOTS, y % SLOTS), &rgba);
                mask |= 1u64 << ((y % SLOTS) * SLOTS + x % SLOTS);
            }
        }
        return Some(LevelState {
            z,
            x0: 0,
            y0: 0,
            enabled: true,
            mask,
        });
    }
    None
}

pub fn write_png(
    path: &Path,
    width: u32,
    height: u32,
    camera: Camera,
    tiles: Option<&Path>,
) -> Result<(), String> {
    if width == 0 || height == 0 {
        return Err("screenshot size must be positive".into());
    }
    let instance = wgpu::Instance::new(&wgpu::InstanceDescriptor::default());
    let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
        power_preference: wgpu::PowerPreference::LowPower,
        compatible_surface: None,
        force_fallback_adapter: false,
    }))
    .or_else(|_| {
        pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
            power_preference: wgpu::PowerPreference::LowPower,
            compatible_surface: None,
            force_fallback_adapter: true,
        }))
    })
    .map_err(|e| format!("no wgpu adapter (tried hardware then fallback): {e}"))?;

    let (device, queue) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor {
        label: Some("globe screenshot"),
        required_limits: wgpu::Limits::downlevel_defaults().using_resolution(adapter.limits()),
        ..Default::default()
    }))
    .map_err(|e| format!("request_device: {e}"))?;

    let gpu = GlobeGpu::new(&device, FORMAT);
    let mut levels = [LevelState::default(); 4];
    if let Some(dir) = tiles {
        if let Some(l) = fill_level(
            &gpu,
            &queue,
            0,
            dir,
            &["bluemarble-z0-7.pmtiles", "bluemarble-z0-3.pmtiles"],
        ) {
            levels[0] = l;
        }
        if let Some(l) = fill_level(
            &gpu,
            &queue,
            3,
            dir,
            &["citylights-z0-6.pmtiles", "citylights-z0-3.pmtiles"],
        ) {
            levels[3] = l;
        }
    }
    let lit = levels[0].enabled;
    let texture = device.create_texture(&wgpu::TextureDescriptor {
        label: Some("globe screenshot"),
        size: wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format: FORMAT,
        usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
        view_formats: &[],
    });
    let view = texture.create_view(&wgpu::TextureViewDescriptor::default());

    let view_cam = camera.view([width as f32, height as f32]);
    let look = Look {
        day_imagery: true,
        night_lights: true,
        graticule: !lit,
        real_sun: lit,
    };
    let sun = if lit {
        crate::globe_math::sun_direction(crate::now_unix())
    } else {
        (view_cam.eye.normalize() + view_cam.up * 0.6).normalize()
    };
    gpu.write_globals(&queue, &Globals::new(&view_cam, sun, lit, look, &levels));

    let bpp = 4u32;
    let align = wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
    let unpadded = width * bpp;
    let padded = unpadded.div_ceil(align) * align;
    let buffer = device.create_buffer(&wgpu::BufferDescriptor {
        label: Some("globe screenshot readback"),
        size: u64::from(padded) * u64::from(height),
        usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
        mapped_at_creation: false,
    });

    let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
        label: Some("globe screenshot"),
    });
    {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("globe screenshot"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &view,
                resolve_target: None,
                ops: wgpu::Operations {
                    load: wgpu::LoadOp::Clear(wgpu::Color {
                        r: 0.027,
                        g: 0.043,
                        b: 0.063,
                        a: 1.0,
                    }),
                    store: wgpu::StoreOp::Store,
                },
            })],
            depth_stencil_attachment: None,
            timestamp_writes: None,
            occlusion_query_set: None,
        });
        gpu.draw(&mut pass);
    }
    encoder.copy_texture_to_buffer(
        wgpu::TexelCopyTextureInfo {
            texture: &texture,
            mip_level: 0,
            origin: wgpu::Origin3d::ZERO,
            aspect: wgpu::TextureAspect::All,
        },
        wgpu::TexelCopyBufferInfo {
            buffer: &buffer,
            layout: wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(padded),
                rows_per_image: Some(height),
            },
        },
        wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
    );
    queue.submit(Some(encoder.finish()));

    let slice = buffer.slice(..);
    slice.map_async(wgpu::MapMode::Read, |_| {});
    device
        .poll(wgpu::PollType::Wait)
        .map_err(|e| format!("device poll: {e}"))?;
    let data = slice.get_mapped_range();
    let mut rgba = Vec::with_capacity((width * height * 4) as usize);
    for row in 0..height as usize {
        let start = row * padded as usize;
        rgba.extend_from_slice(&data[start..start + unpadded as usize]);
    }
    drop(data);
    buffer.unmap();

    write_png_file(path, width, height, &rgba)
}

fn write_png_file(path: &Path, width: u32, height: u32, rgba: &[u8]) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("mkdir {}: {e}", parent.display()))?;
        }
    }
    let file =
        std::fs::File::create(path).map_err(|e| format!("create {}: {e}", path.display()))?;
    let mut encoder = png::Encoder::new(file, width, height);
    encoder.set_color(png::ColorType::Rgba);
    encoder.set_depth(png::BitDepth::Eight);
    let mut writer = encoder
        .write_header()
        .map_err(|e| format!("png header: {e}"))?;
    writer
        .write_image_data(rgba)
        .map_err(|e| format!("png data: {e}"))?;
    Ok(())
}
