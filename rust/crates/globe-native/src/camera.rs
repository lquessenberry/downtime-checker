//! Globe camera with Cesium-like feel: drag that follows the finger, inertia
//! after release, eased zoom toward the cursor, tilt toward the horizon when
//! close to the ground, and animated fly-to.
//!
//! Frame (same as `globe_math`): unit sphere, +Y north, +X (0°N, 0°E),
//! +Z (0°N, 90°W). Altitude is in Earth radii above the surface.

use glam::{DVec3, Vec3};

use crate::globe_math::lat_lon_to_unit;

/// Vertical field of view.
pub const FOV_Y_DEG: f64 = 40.0;
pub const MIN_ALT: f64 = 0.000_25; // about 1.6 km
pub const MAX_ALT: f64 = 11.0;

const EARTH_KM: f64 = 6_371.0;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Camera {
    /// Point the camera looks at, degrees.
    pub lat: f64,
    pub lon: f64,
    /// Distance from that point, Earth radii.
    pub alt: f64,
    /// Angle away from straight down, radians.
    pub tilt: f64,
    target_alt: f64,
    vel: [f64; 2],
    flight: Option<Flight>,
    dragging: bool,
}

#[derive(Clone, Copy, Debug, PartialEq)]
struct Flight {
    from: (f64, f64, f64),
    to: (f64, f64, f64),
    t: f64,
    secs: f64,
}

/// One frame's camera, ready for the shader and for projecting pins.
#[derive(Clone, Copy, Debug)]
pub struct View {
    pub eye: Vec3,
    pub right: Vec3,
    pub up: Vec3,
    pub fwd: Vec3,
    pub tan_half: f32,
    pub aspect: f32,
    /// Altitude of the eye above the surface (radii).
    pub eye_alt: f32,
    pub size: [f32; 2],
}

impl Default for Camera {
    fn default() -> Self {
        Self {
            lat: 32.0,
            lon: -92.0,
            alt: 2.6,
            tilt: 0.0,
            target_alt: 2.6,
            vel: [0.0; 2],
            flight: None,
            dragging: false,
        }
    }
}

fn wrap_lon(lon: f64) -> f64 {
    (lon + 180.0).rem_euclid(360.0) - 180.0
}

fn unit64(lat: f64, lon: f64) -> DVec3 {
    let (la, lo) = (lat.to_radians(), lon.to_radians());
    DVec3::new(la.cos() * lo.cos(), la.sin(), -la.cos() * lo.sin())
}

/// Largest tilt allowed at an altitude: none from space, up to 72° near the ground.
pub fn max_tilt(alt: f64) -> f64 {
    let t = ((0.8f64.ln() - alt.max(1e-6).ln()) / (0.8f64.ln() - 0.004f64.ln())).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t) * 72f64.to_radians()
}

impl Camera {
    pub fn new(lat: f64, lon: f64, alt: f64) -> Self {
        Self {
            lat,
            lon,
            alt,
            target_alt: alt,
            ..Default::default()
        }
    }

    pub fn alt_km(&self) -> f64 {
        self.alt * EARTH_KM
    }

    pub fn view(&self, size: [f32; 2]) -> View {
        let t = unit64(self.lat, self.lon);
        let (la, lo) = (self.lat.to_radians(), self.lon.to_radians());
        let north = DVec3::new(-la.sin() * lo.cos(), la.cos(), la.sin() * lo.sin());
        let (s, c) = self.tilt.sin_cos();
        let back = t * c - north * s;
        let eye = t + back * self.alt;
        let fwd = -back;
        let up = north * c + t * s;
        let right = fwd.cross(up);
        let aspect = size[0] / size[1].max(1.0);
        View {
            eye: eye.as_vec3(),
            right: right.normalize().as_vec3(),
            up: up.normalize().as_vec3(),
            fwd: fwd.normalize().as_vec3(),
            tan_half: (FOV_Y_DEG.to_radians() * 0.5).tan() as f32,
            aspect,
            eye_alt: (eye.length() - 1.0) as f32,
            size,
        }
    }

    /// Ground angle (radians) covered by one screen point at the view centre.
    fn rad_per_point(&self, h: f32) -> f64 {
        let tan_half = (FOV_Y_DEG.to_radians() * 0.5).tan();
        // From space the arc under the centre shrinks as the globe fills less.
        self.alt.min(1.5) * 2.0 * tan_half / f64::from(h.max(1.0))
    }

    pub fn begin_drag(&mut self) {
        self.dragging = true;
        self.flight = None;
        self.vel = [0.0; 2];
    }

    /// Drag by a screen delta (points); the ground follows the finger.
    pub fn drag(&mut self, dx: f32, dy: f32, h: f32, dt: f32) {
        let k = self.rad_per_point(h).to_degrees();
        let coslat = self.lat.to_radians().cos().max(0.2);
        let (dlat, dlon) = (f64::from(dy) * k, -f64::from(dx) * k / coslat);
        self.lat = (self.lat + dlat).clamp(-88.0, 88.0);
        self.lon = wrap_lon(self.lon + dlon);
        let dt = f64::from(dt.max(1.0 / 240.0));
        let a = 0.6;
        self.vel = [
            self.vel[0] * (1.0 - a) + dlat / dt * a,
            self.vel[1] * (1.0 - a) + dlon / dt * a,
        ];
    }

    pub fn end_drag(&mut self) {
        self.dragging = false;
        // Ignore tiny flicks so taps do not drift the globe.
        if self.vel[0].hypot(self.vel[1]) < 0.02 * self.alt.min(1.5) * 57.3 {
            self.vel = [0.0; 2];
        }
    }

    /// Tilt by a vertical drag (points); clamped by altitude.
    pub fn tilt_by(&mut self, dy: f32) {
        self.tilt = (self.tilt + f64::from(dy) * 0.005).clamp(0.0, max_tilt(self.alt));
    }

    /// Zoom by a factor (<1 zooms in), easing there; toward `toward` if given.
    pub fn zoom(&mut self, factor: f64, toward: Option<(f64, f64)>) {
        self.flight = None;
        let old = self.target_alt;
        self.target_alt = (self.target_alt * factor).clamp(MIN_ALT, MAX_ALT);
        if let Some((lat, lon)) = toward {
            let f = (1.0 - self.target_alt / old).clamp(-1.0, 0.9);
            if f > 0.0 {
                let dlon = wrap_lon(lon - self.lon);
                self.lat = (self.lat + (lat - self.lat) * f).clamp(-88.0, 88.0);
                self.lon = wrap_lon(self.lon + dlon * f);
            }
        }
    }

    /// Animated flight (Cesium's flyTo): up and over, then down.
    pub fn fly_to(&mut self, lat: f64, lon: f64, alt: f64) {
        let lon = self.lon + wrap_lon(lon - self.lon);
        let (d, _) = crate::globe_math::distance_bearing(self.lat, self.lon, lat, lon);
        self.flight = Some(Flight {
            from: (self.lat, self.lon, self.alt),
            to: (lat, lon, alt.clamp(MIN_ALT, MAX_ALT)),
            t: 0.0,
            secs: (0.8 + d / 6000.0).min(2.4),
        });
        self.vel = [0.0; 2];
    }

    /// Advance inertia, eased zoom and flights. True while still moving.
    pub fn update(&mut self, dt: f32) -> bool {
        let dt = f64::from(dt.clamp(0.0, 0.1));
        if let Some(f) = self.flight.as_mut() {
            f.t = (f.t + dt / f.secs).min(1.0);
            let e = f.t * f.t * (3.0 - 2.0 * f.t);
            let (a, b) = (f.from, f.to);
            self.lat = a.0 + (b.0 - a.0) * e;
            self.lon = wrap_lon(a.1 + (b.1 - a.1) * e);
            // Arc up through a higher altitude mid-flight.
            let (d, _) = crate::globe_math::distance_bearing(a.0, a.1, b.0, b.1);
            let peak = (d / EARTH_KM * 0.9).max(a.2.max(b.2));
            let base = a.2.ln() + (b.2.ln() - a.2.ln()) * e;
            let lift = (peak.ln() - a.2.max(b.2).ln()).max(0.0) * (std::f64::consts::PI * e).sin();
            self.alt = (base + lift).exp();
            self.target_alt = self.alt;
            self.tilt = self.tilt.min(max_tilt(self.alt));
            if f.t >= 1.0 {
                self.flight = None;
            }
            return true;
        }
        let mut moving = false;
        if !self.dragging && (self.vel[0] != 0.0 || self.vel[1] != 0.0) {
            self.lat = (self.lat + self.vel[0] * dt).clamp(-88.0, 88.0);
            self.lon = wrap_lon(self.lon + self.vel[1] * dt);
            let decay = (-3.2 * dt).exp();
            self.vel = [self.vel[0] * decay, self.vel[1] * decay];
            if self.vel[0].hypot(self.vel[1]) < 1e-3 * self.alt.min(1.5) {
                self.vel = [0.0; 2];
            }
            moving = true;
        }
        let r = (self.target_alt / self.alt).ln();
        if r.abs() > 1e-4 {
            self.alt *= (r * (1.0 - (-12.0 * dt).exp())).exp();
            moving = true;
        } else {
            self.alt = self.target_alt;
        }
        self.tilt = self.tilt.min(max_tilt(self.alt));
        moving
    }

    pub fn is_settled(&self) -> bool {
        self.flight.is_none()
            && self.vel == [0.0; 2]
            && ((self.target_alt / self.alt).ln()).abs() <= 1e-4
    }
}

impl View {
    /// Pixel position of a world point (origin top-left), if in front.
    pub fn project(&self, p: Vec3) -> Option<[f32; 2]> {
        let d = p - self.eye;
        let z = d.dot(self.fwd);
        if z <= 1e-6 {
            return None;
        }
        let x = d.dot(self.right) / (z * self.tan_half * self.aspect);
        let y = d.dot(self.up) / (z * self.tan_half);
        Some([
            (x * 0.5 + 0.5) * self.size[0],
            (0.5 - y * 0.5) * self.size[1],
        ])
    }

    /// True when a unit-sphere point faces the eye (not over the horizon).
    pub fn sees(&self, p: Vec3) -> bool {
        p.dot(self.eye - p) > 0.0
    }

    /// Latitude and longitude under a pixel, if the ray hits the globe.
    pub fn pick(&self, px: [f32; 2]) -> Option<(f64, f64)> {
        let x = (px[0] / self.size[0]) * 2.0 - 1.0;
        let y = 1.0 - (px[1] / self.size[1]) * 2.0;
        let rd =
            (self.fwd + self.right * x * self.tan_half * self.aspect + self.up * y * self.tan_half)
                .normalize()
                .as_dvec3();
        let ro = self.eye.as_dvec3();
        let b = ro.dot(rd);
        let c = ro.length_squared() - 1.0;
        let disc = b * b - c;
        if disc < 0.0 || b > 0.0 {
            return None;
        }
        let t = c / (-b + disc.sqrt());
        let p = (ro + rd * t).normalize();
        Some((p.y.asin().to_degrees(), (-p.z).atan2(p.x).to_degrees()))
    }

    /// Screen points per radian of ground at the view centre.
    pub fn points_per_radian(&self, alt: f64) -> f64 {
        f64::from(self.size[1]) / (2.0 * f64::from(self.tan_half) * alt.max(1e-6))
    }
}

/// Unit vector for a lat/lon, re-exported for pins.
pub fn unit(lat: f64, lon: f64) -> Vec3 {
    lat_lon_to_unit(lat, lon)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn centre_projects_to_middle_and_east_is_right() {
        let cam = Camera::new(20.0, 10.0, 2.0);
        let v = cam.view([300.0, 200.0]);
        let c = v.project(unit(20.0, 10.0)).unwrap();
        assert!(
            (c[0] - 150.0).abs() < 0.5 && (c[1] - 100.0).abs() < 0.5,
            "{c:?}"
        );
        let e = v.project(unit(20.0, 20.0)).unwrap();
        let n = v.project(unit(30.0, 10.0)).unwrap();
        assert!(e[0] > c[0] && n[1] < c[1]);
        assert!(!v.sees(unit(-20.0, -170.0)));
    }

    #[test]
    fn pick_inverts_project() {
        let mut cam = Camera::new(35.0, -90.0, 0.05);
        cam.tilt = 0.6;
        let v = cam.view([400.0, 800.0]);
        let p = v.project(unit(35.2, -89.8)).unwrap();
        let (lat, lon) = v.pick(p).unwrap();
        assert!(
            (lat - 35.2).abs() < 1e-3 && (lon + 89.8).abs() < 1e-3,
            "{lat} {lon}"
        );
    }

    #[test]
    fn zoom_eases_and_stays_in_range() {
        let mut cam = Camera::default();
        cam.zoom(1e-9, Some((10.0, 10.0)));
        for _ in 0..600 {
            cam.update(1.0 / 60.0);
        }
        assert!((cam.alt - MIN_ALT).abs() < 1e-6, "{}", cam.alt);
        assert!(cam.is_settled());
    }

    #[test]
    fn inertia_decays() {
        let mut cam = Camera::default();
        cam.begin_drag();
        cam.drag(30.0, 0.0, 800.0, 1.0 / 60.0);
        cam.end_drag();
        let lon = cam.lon;
        for _ in 0..600 {
            cam.update(1.0 / 60.0);
        }
        assert!(cam.lon != lon && cam.is_settled());
    }

    #[test]
    fn flight_lands() {
        let mut cam = Camera::default();
        cam.fly_to(51.5, -0.1, 0.01);
        for _ in 0..400 {
            cam.update(1.0 / 60.0);
        }
        assert!(
            (cam.lat - 51.5).abs() < 1e-6
                && (cam.lon + 0.1).abs() < 1e-6
                && (cam.alt - 0.01).abs() < 1e-9
        );
    }
}
