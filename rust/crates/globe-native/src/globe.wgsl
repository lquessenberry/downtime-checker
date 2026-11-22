// Ray-traced globe: one full-screen pass per frame.
//
// Each pixel casts a ray from the camera, hits the unit sphere (or not), and
// shades imagery from up to three streamed Web Mercator clip levels plus the
// night-lights level, a single-scattering atmosphere (sky halo and ground
// haze), a star field and the sun. The limb is antialiased analytically, so
// the only hard geometric edge in the scene has smooth coverage without MSAA.

struct Globals {
    // xyz: eye position, w: eye altitude above the surface (radii).
    eye: vec4<f32>,
    // xyz: camera right, w: tan(fov/2) * aspect.
    right: vec4<f32>,
    // xyz: camera up, w: tan(fov/2).
    up: vec4<f32>,
    // xyz: camera forward, w: unused.
    fwd: vec4<f32>,
    // xyz: direction to the sun, w: 1 if the sun is real (draw disc and stars).
    sun: vec4<f32>,
    // x: day imagery on, y: night lights on, z: graticule, w: unused.
    params: vec4<f32>,
    // Clip levels 0-2 (day) and 3 (night): x = 2^z, y = x0, z = y0, w = enabled.
    levels: array<vec4<f32>, 4>,
    // Loaded tiles per level, one bit per 8 x 8 slot: x = slots 0-31, y = 32-63.
    masks: array<vec4<u32>, 4>,
};

@group(0) @binding(0) var<uniform> g: Globals;
@group(0) @binding(1) var day0: texture_2d<f32>;
@group(0) @binding(2) var day1: texture_2d<f32>;
@group(0) @binding(3) var day2: texture_2d<f32>;
@group(0) @binding(4) var night0: texture_2d<f32>;
@group(0) @binding(5) var samp: sampler;

const PI: f32 = 3.14159265;
// Atmosphere, exaggerated about 4x in height so it reads from orbit.
const H_SCALE: f32 = 0.0045;
const R_ATMO: f32 = 1.04;
const BETA: vec3<f32> = vec3<f32>(0.20, 0.42, 1.0);
const K_SCAT: f32 = 9.0;
const K_EXT: f32 = 2.2;

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_full(@builtin(vertex_index) i: u32) -> VsOut {
    let x = f32(i32(i & 1u) * 4 - 1);
    let y = f32(i32(i >> 1u) * 4 - 1);
    var out: VsOut;
    out.pos = vec4<f32>(x, y, 0.0, 1.0);
    out.ndc = vec2<f32>(x, y);
    return out;
}

fn hash3(p: vec3<f32>) -> f32 {
    let q = fract(p * vec3<f32>(0.1031, 0.1030, 0.0973));
    let r = q + dot(q, q.yxz + 33.33);
    return fract((r.x + r.y) * r.z);
}

struct Atmo {
    inscatter: vec3<f32>,
    trans: vec3<f32>,
};

// Single scattering along ro + t rd for t in [0, tmax], 6 samples.
fn atmosphere(ro: vec3<f32>, rd: vec3<f32>, tmax: f32, sun: vec3<f32>) -> Atmo {
    var out: Atmo;
    out.inscatter = vec3<f32>(0.0);
    out.trans = vec3<f32>(1.0);
    let b = dot(ro, rd);
    let c = dot(ro, ro) - R_ATMO * R_ATMO;
    let disc = b * b - c;
    if (disc <= 0.0) {
        return out;
    }
    let s = sqrt(disc);
    let t0 = max(-b - s, 0.0);
    let t1 = min(-b + s, tmax);
    if (t1 <= t0) {
        return out;
    }
    let seg = (t1 - t0) / 6.0;
    var od = 0.0;
    var acc = vec3<f32>(0.0);
    for (var i = 0; i < 6; i = i + 1) {
        let p = ro + rd * (t0 + (f32(i) + 0.5) * seg);
        let r = length(p);
        let d = exp(-max(r - 1.0, 0.0) / H_SCALE) * seg;
        od = od + d;
        let mu = dot(p / r, sun);
        let lit = smoothstep(-0.25, 0.2, mu);
        // Light that grazes the terminator arrives reddened.
        let tint = mix(vec3<f32>(1.0, 0.42, 0.16), vec3<f32>(1.0), smoothstep(-0.05, 0.4, mu));
        acc = acc + d * lit * tint * exp(-od * K_EXT * BETA);
    }
    let cos_t = dot(rd, sun);
    let phase = 0.75 * (1.0 + cos_t * cos_t) + 0.6 * pow(max(cos_t, 0.0), 12.0);
    out.inscatter = acc * BETA * K_SCAT * phase;
    out.trans = exp(-od * K_EXT * BETA);
    return out;
}

// Weight of clip level i at Mercator (u, v): enabled, inside its 8 x 8 tile
// window, and that slot's tile loaded. Fades near the window border.
fn level_weight(i: i32, u: f32, v: f32) -> f32 {
    let l = g.levels[i];
    if (l.w < 0.5) {
        return 0.0;
    }
    let scale = l.x;
    let gx = u * scale;
    let gy = v * scale;
    let tx = floor(gx);
    let ty = clamp(floor(gy), 0.0, scale - 1.0);
    let rx = tx - l.y;
    let dx = rx - floor(rx / scale) * scale;
    let dy = ty - l.z;
    if (dx >= 8.0 || dy < 0.0 || dy >= 8.0) {
        return 0.0;
    }
    let slot = (u32(tx) & 7u) + 8u * (u32(ty) & 7u);
    var bits = g.masks[i].x;
    var bit = slot;
    if (slot >= 32u) {
        bits = g.masks[i].y;
        bit = slot - 32u;
    }
    if (((bits >> bit) & 1u) == 0u) {
        return 0.0;
    }
    if (scale <= 8.0) {
        return 1.0;
    }
    let fx = dx + fract(gx);
    let fy = dy + fract(gy);
    let edge = min(min(fx, 8.0 - fx), min(fy, 8.0 - fy));
    return smoothstep(0.05, 0.6, edge);
}

fn grid_line(v: f32, w: f32, step: f32, width: f32) -> f32 {
    let d = abs(fract(v / step + 0.5) - 0.5) * step;
    return 1.0 - smoothstep(0.0, w * width, d);
}

fn stars(rd: vec3<f32>, px: f32) -> vec3<f32> {
    var col = vec3<f32>(0.0);
    for (var k = 0; k < 2; k = k + 1) {
        let scale = select(170.0, 420.0, k == 1);
        let keep = select(0.983, 0.9955, k == 1);
        let p = rd * scale;
        let cell = floor(p);
        let h = hash3(cell);
        let j = vec3<f32>(hash3(cell + 17.3), hash3(cell + 41.9), hash3(cell + 73.1));
        let d = length(p - (cell + 0.2 + 0.6 * j));
        let sigma = max(px * scale * 0.7, 0.04);
        let glow = exp(-d * d / (2.0 * sigma * sigma));
        let bright = step(keep, h) * (0.35 + 0.65 * fract(h * 97.0)) * select(1.0, 0.55, k == 1);
        let tint = mix(vec3<f32>(0.75, 0.85, 1.0), vec3<f32>(1.0, 0.9, 0.75), fract(h * 13.0));
        col = col + tint * glow * bright;
    }
    return col;
}

@fragment
fn fs_globe(in: VsOut) -> @location(0) vec4<f32> {
    let rd = normalize(g.fwd.xyz + g.right.xyz * (in.ndc.x * g.right.w) + g.up.xyz * (in.ndc.y * g.up.w));
    let ro = g.eye.xyz;
    let alt = g.eye.w;
    let sun = normalize(g.sun.xyz);

    // Ray against the unit sphere, written to stay precise near the ground.
    let b = dot(ro, rd);
    let c = alt * (2.0 + alt);
    let disc = b * b - c;
    let hit = disc > 0.0 && b < 0.0;
    let q = -b + sqrt(max(disc, 0.0));
    let t_hit = select(1e9, c / max(q, 1e-20), hit);

    // Closest approach of the ray to the centre: drives limb coverage.
    let tc = max(-b, 0.0);
    let pc = ro + rd * tc;
    let edge = length(pc) - 1.0;
    let cov = clamp(0.5 - edge / max(fwidth(edge), 1e-9), 0.0, 1.0);

    // Surface point (the tangent point for rays that just miss, so edge pixels blend).
    let n = normalize(select(pc, ro + rd * t_hit, hit));
    let lat = degrees(asin(clamp(n.y, -1.0, 1.0)));
    let lon = degrees(atan2(-n.z, n.x));
    let u = lon / 360.0 + 0.5;
    let sl = sin(radians(clamp(lat, -85.0511, 85.0511)));
    let v = 0.5 - log((1.0 + sl) / (1.0 - sl)) / (4.0 * PI);

    // Texture gradients that do not jump at the antimeridian.
    let u2 = fract(u + 0.5);
    var dudx = dpdx(u);
    var dudy = dpdy(u);
    let d2x = dpdx(u2);
    let d2y = dpdy(u2);
    let dvdx = dpdx(v);
    let dvdy = dpdy(v);
    let wlat = fwidth(lat);
    let wlon = min(fwidth(lon), fwidth(lon + select(360.0, -360.0, lon > 0.0)));
    let px = length(fwidth(rd));
    if (abs(d2x) < abs(dudx)) {
        dudx = d2x;
    }
    if (abs(d2y) < abs(dudy)) {
        dudy = d2y;
    }
    let dx = vec2<f32>(dudx, dvdx);
    let dy = vec2<f32>(dudy, dvdy);

    // Imagery: coarse whole-world level, then finer windows on top.
    let s0 = g.levels[0].x / 8.0;
    let s1 = g.levels[1].x / 8.0;
    let s2 = g.levels[2].x / 8.0;
    let s3 = g.levels[3].x / 8.0;
    let c0 = textureSampleGrad(day0, samp, vec2<f32>(u, v) * s0, dx * s0, dy * s0).rgb;
    let c1 = textureSampleGrad(day1, samp, vec2<f32>(u, v) * s1, dx * s1, dy * s1).rgb;
    let c2 = textureSampleGrad(day2, samp, vec2<f32>(u, v) * s2, dx * s2, dy * s2).rgb;
    let cn = textureSampleGrad(night0, samp, vec2<f32>(u, v) * s3, dx * s3, dy * s3).rgb;
    var albedo = vec3<f32>(0.035, 0.11, 0.24);
    if (g.params.x > 0.5) {
        albedo = mix(albedo, c0, level_weight(0, u, v));
        albedo = mix(albedo, c1, level_weight(1, u, v));
        albedo = mix(albedo, c2, level_weight(2, u, v));
        // Web Mercator stops at 85.05°; fill the polar caps with ice rather
        // than the stretched last texel row.
        albedo = mix(albedo, vec3<f32>(0.90, 0.93, 0.96), smoothstep(83.0, 85.0, abs(lat)));
    }
    albedo = pow(albedo, vec3<f32>(2.2));

    // Sunlight with a soft terminator; night lights on the dark side.
    let ndl = dot(n, sun);
    let day = smoothstep(-0.12, 0.18, ndl);
    var ground = albedo * mix(0.06, 1.0, day) * (0.55 + 0.6 * max(ndl, 0.0)) * 1.35;
    let water = smoothstep(0.015, 0.06, albedo.b - max(albedo.r, albedo.g));
    let hv = normalize(sun - rd);
    ground = ground + vec3<f32>(1.0, 0.93, 0.82) * pow(max(dot(n, hv), 0.0), 90.0) * water * day * 0.5;
    if (g.params.y > 0.5) {
        let lights = pow(cn, vec3<f32>(2.2)) * level_weight(3, u, v);
        ground = ground + lights * vec3<f32>(1.0, 0.78, 0.48) * (1.0 - day) * 2.4;
    }
    if (g.params.z > 0.5) {
        let grid = max(grid_line(lat, wlat, 15.0, 1.0), grid_line(lon, wlon, 15.0, 1.0));
        ground = mix(ground, vec3<f32>(0.25, 0.55, 0.75), grid * 0.35);
    }
    let a_ground = atmosphere(ro, rd, select(tc, t_hit, hit), sun);
    // Lighter haze over the ground than in the sky halo, so close views stay crisp.
    ground = ground * mix(vec3<f32>(1.0), a_ground.trans, 0.6) + (vec3<f32>(1.0) - exp(-a_ground.inscatter * 0.55));

    // Sky: halo, stars, sun.
    let a_sky = atmosphere(ro, rd, 1e9, sun);
    var sky = vec3<f32>(1.0) - exp(-a_sky.inscatter);
    let sky_lum = dot(sky, vec3<f32>(0.3, 0.6, 0.1));
    sky = sky + stars(rd, px) * a_sky.trans * (1.0 - smoothstep(0.02, 0.25, sky_lum));
    if (g.sun.w > 0.5) {
        let sd = dot(rd, sun);
        sky = sky + vec3<f32>(1.0, 0.96, 0.88) * (smoothstep(0.99992, 0.99997, sd) * 4.0 + pow(max(sd, 0.0), 900.0) * 0.6) * a_sky.trans;
    }

    var col = mix(sky, ground, cov);
    col = pow(max(col, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.2));
    // Dither against banding in the dark sky gradient.
    col = col + (hash3(vec3<f32>(in.pos.xy, 1.0)) - 0.5) / 255.0;
    return vec4<f32>(col, 1.0);
}
