//! wgpu globe pass drawn inside egui through an `egui_wgpu` paint callback.
//!
//! One full-screen triangle; `globe.wgsl` ray-traces the sphere, atmosphere
//! and stars. Imagery lives in four 2048 px textures (8 x 8 tile slots each,
//! toroidally addressed): day levels 0-2 and the night-lights level. Tiles
//! are uploaded one at a time as they stream in, with their own mip chain.

use eframe::egui_wgpu::{self, wgpu};

use crate::camera::View;

pub const SLOTS: u32 = 8;
pub const TILE: u32 = 256;
const SIDE: u32 = SLOTS * TILE;
/// 256 px tile down to 1 px.
const MIPS: u32 = 9;
/// Day levels 0-2 then night.
pub const TEXTURES: usize = 4;

#[repr(C)]
#[derive(Clone, Copy, Debug, bytemuck::Pod, bytemuck::Zeroable)]
pub struct Globals {
    eye: [f32; 4],
    right: [f32; 4],
    up: [f32; 4],
    fwd: [f32; 4],
    sun: [f32; 4],
    params: [f32; 4],
    levels: [[f32; 4]; 4],
    masks: [[u32; 4]; 4],
}

/// What the shader should draw this frame.
#[derive(Clone, Copy, Debug, Default)]
pub struct Look {
    pub day_imagery: bool,
    pub night_lights: bool,
    pub graticule: bool,
    pub real_sun: bool,
}

/// A clip level as the shader sees it.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct LevelState {
    pub z: u8,
    pub x0: u32,
    pub y0: u32,
    pub enabled: bool,
    pub mask: u64,
}

impl Globals {
    pub fn new(
        view: &View,
        sun: glam::Vec3,
        real_sun: bool,
        look: Look,
        levels: &[LevelState; 4],
    ) -> Self {
        let flag = |b: bool| if b { 1.0 } else { 0.0 };
        let mut g = Globals {
            eye: view.eye.extend(view.eye_alt).to_array(),
            right: view.right.extend(view.tan_half * view.aspect).to_array(),
            up: view.up.extend(view.tan_half).to_array(),
            fwd: view.fwd.extend(0.0).to_array(),
            sun: sun.normalize_or_zero().extend(flag(real_sun)).to_array(),
            params: [
                flag(look.day_imagery),
                flag(look.night_lights),
                flag(look.graticule),
                0.0,
            ],
            levels: [[1.0, 0.0, 0.0, 0.0]; 4],
            masks: [[0; 4]; 4],
        };
        for (i, l) in levels.iter().enumerate() {
            g.levels[i] = [
                (1u64 << l.z) as f32,
                l.x0 as f32,
                l.y0 as f32,
                flag(l.enabled && l.mask != 0),
            ];
            g.masks[i] = [l.mask as u32, (l.mask >> 32) as u32, 0, 0];
        }
        g
    }
}

/// GPU objects kept in egui's callback resources for the app's lifetime.
pub struct GlobeResources {
    pub gpu: GlobeGpu,
}

impl GlobeResources {
    pub fn install(state: &egui_wgpu::RenderState) {
        let gpu = GlobeGpu::new(&state.device, state.target_format);
        state
            .renderer
            .write()
            .callback_resources
            .insert(GlobeResources { gpu });
    }
}

pub struct GlobeGpu {
    pipeline: wgpu::RenderPipeline,
    bind_group: wgpu::BindGroup,
    uniforms: wgpu::Buffer,
    textures: Vec<wgpu::Texture>,
}

impl GlobeGpu {
    pub fn new(device: &wgpu::Device, target_format: wgpu::TextureFormat) -> Self {
        let shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: Some("globe"),
            source: wgpu::ShaderSource::Wgsl(include_str!("globe.wgsl").into()),
        });
        let uniforms = device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("globe globals"),
            size: std::mem::size_of::<Globals>() as u64,
            usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
            mapped_at_creation: false,
        });
        let mut entries = vec![wgpu::BindGroupLayoutEntry {
            binding: 0,
            visibility: wgpu::ShaderStages::VERTEX_FRAGMENT,
            ty: wgpu::BindingType::Buffer {
                ty: wgpu::BufferBindingType::Uniform,
                has_dynamic_offset: false,
                min_binding_size: None,
            },
            count: None,
        }];
        for i in 0..TEXTURES as u32 {
            entries.push(wgpu::BindGroupLayoutEntry {
                binding: 1 + i,
                visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Texture {
                    sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    view_dimension: wgpu::TextureViewDimension::D2,
                    multisampled: false,
                },
                count: None,
            });
        }
        entries.push(wgpu::BindGroupLayoutEntry {
            binding: 5,
            visibility: wgpu::ShaderStages::FRAGMENT,
            ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
            count: None,
        });
        let layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("globe"),
            entries: &entries,
        });
        let sampler = device.create_sampler(&wgpu::SamplerDescriptor {
            label: Some("imagery"),
            address_mode_u: wgpu::AddressMode::Repeat,
            address_mode_v: wgpu::AddressMode::Repeat,
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            mipmap_filter: wgpu::FilterMode::Linear,
            ..Default::default()
        });
        let textures: Vec<wgpu::Texture> = (0..TEXTURES)
            .map(|i| {
                device.create_texture(&wgpu::TextureDescriptor {
                    label: Some(["day level 0", "day level 1", "day level 2", "night lights"][i]),
                    size: wgpu::Extent3d {
                        width: SIDE,
                        height: SIDE,
                        depth_or_array_layers: 1,
                    },
                    mip_level_count: MIPS,
                    sample_count: 1,
                    dimension: wgpu::TextureDimension::D2,
                    format: wgpu::TextureFormat::Rgba8Unorm,
                    usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
                    view_formats: &[],
                })
            })
            .collect();
        let views: Vec<wgpu::TextureView> = textures
            .iter()
            .map(|t| t.create_view(&wgpu::TextureViewDescriptor::default()))
            .collect();
        let mut bind = vec![wgpu::BindGroupEntry {
            binding: 0,
            resource: uniforms.as_entire_binding(),
        }];
        for (i, v) in views.iter().enumerate() {
            bind.push(wgpu::BindGroupEntry {
                binding: 1 + i as u32,
                resource: wgpu::BindingResource::TextureView(v),
            });
        }
        bind.push(wgpu::BindGroupEntry {
            binding: 5,
            resource: wgpu::BindingResource::Sampler(&sampler),
        });
        let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("globe"),
            layout: &layout,
            entries: &bind,
        });
        let pipeline_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("globe"),
            bind_group_layouts: &[&layout],
            push_constant_ranges: &[],
        });
        let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: Some("globe"),
            layout: Some(&pipeline_layout),
            vertex: wgpu::VertexState {
                module: &shader,
                entry_point: Some("vs_full"),
                compilation_options: Default::default(),
                buffers: &[],
            },
            fragment: Some(wgpu::FragmentState {
                module: &shader,
                entry_point: Some("fs_globe"),
                compilation_options: Default::default(),
                targets: &[Some(target_format.into())],
            }),
            primitive: wgpu::PrimitiveState::default(),
            depth_stencil: None,
            multisample: wgpu::MultisampleState::default(),
            multiview: None,
            cache: None,
        });
        Self {
            pipeline,
            bind_group,
            uniforms,
            textures,
        }
    }

    /// Upload one decoded 256 x 256 RGBA tile into a texture slot, with mips.
    pub fn upload_tile(&self, queue: &wgpu::Queue, texture: usize, slot: (u32, u32), rgba: &[u8]) {
        let Some(tex) = self.textures.get(texture) else {
            return;
        };
        let mut level = rgba.to_vec();
        let mut size = TILE;
        for mip in 0..MIPS {
            queue.write_texture(
                wgpu::TexelCopyTextureInfo {
                    texture: tex,
                    mip_level: mip,
                    origin: wgpu::Origin3d {
                        x: (slot.0 * TILE) >> mip,
                        y: (slot.1 * TILE) >> mip,
                        z: 0,
                    },
                    aspect: wgpu::TextureAspect::All,
                },
                &level,
                wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(4 * size),
                    rows_per_image: Some(size),
                },
                wgpu::Extent3d {
                    width: size,
                    height: size,
                    depth_or_array_layers: 1,
                },
            );
            if size == 1 {
                break;
            }
            level = downsample(&level, size);
            size /= 2;
        }
    }

    pub fn write_globals(&self, queue: &wgpu::Queue, globals: &Globals) {
        queue.write_buffer(&self.uniforms, 0, bytemuck::bytes_of(globals));
    }

    pub fn draw(&self, pass: &mut wgpu::RenderPass<'_>) {
        pass.set_pipeline(&self.pipeline);
        pass.set_bind_group(0, &self.bind_group, &[]);
        pass.draw(0..3, 0..1);
    }
}

/// 2 x 2 box filter in linear light (approximated with a square/sqrt pair).
fn downsample(src: &[u8], size: u32) -> Vec<u8> {
    let half = size / 2;
    let mut out = vec![0u8; (half * half * 4) as usize];
    let s = size as usize;
    for y in 0..half as usize {
        for x in 0..half as usize {
            for c in 0..4 {
                let at = |xx: usize, yy: usize| f32::from(src[(yy * s + xx) * 4 + c]);
                let (a, b, d, e) = (
                    at(2 * x, 2 * y),
                    at(2 * x + 1, 2 * y),
                    at(2 * x, 2 * y + 1),
                    at(2 * x + 1, 2 * y + 1),
                );
                let v = if c == 3 {
                    (a + b + d + e) * 0.25
                } else {
                    ((a * a + b * b + d * d + e * e) * 0.25).sqrt()
                };
                out[(y * half as usize + x) * 4 + c] = v.round().min(255.0) as u8;
            }
        }
    }
    out
}

/// One frame's globe draw.
pub struct GlobeCallback {
    pub globals: Globals,
}

impl egui_wgpu::CallbackTrait for GlobeCallback {
    fn prepare(
        &self,
        _device: &wgpu::Device,
        queue: &wgpu::Queue,
        _screen: &egui_wgpu::ScreenDescriptor,
        _encoder: &mut wgpu::CommandEncoder,
        resources: &mut egui_wgpu::CallbackResources,
    ) -> Vec<wgpu::CommandBuffer> {
        if let Some(res) = resources.get::<GlobeResources>() {
            res.gpu.write_globals(queue, &self.globals);
        }
        Vec::new()
    }

    fn paint(
        &self,
        _info: eframe::egui::PaintCallbackInfo,
        pass: &mut wgpu::RenderPass<'static>,
        resources: &egui_wgpu::CallbackResources,
    ) {
        if let Some(res) = resources.get::<GlobeResources>() {
            res.gpu.draw(pass);
        }
    }
}
