//! Pure globe math: positions, the sun, great-circle distances.
//!
//! Frame: unit sphere, +Y through the North Pole, +X through (0°N, 0°E),
//! +Z through (0°N, 90°W). Kept free of GPU types so it tests headless.

use glam::Vec3;

/// Unit-sphere position for a latitude/longitude in degrees.
pub fn lat_lon_to_unit(lat_deg: f64, lon_deg: f64) -> Vec3 {
    let (lat, lon) = (lat_deg.to_radians(), lon_deg.to_radians());
    Vec3::new(
        (lat.cos() * lon.cos()) as f32,
        lat.sin() as f32,
        (-lat.cos() * lon.sin()) as f32,
    )
}

/// Direction to the sun at a Unix time (seconds), in globe space.
/// Low-precision almanac formula (about 1 degree), enough for the terminator.
pub fn sun_direction(unix_secs: f64) -> Vec3 {
    let (lat, lon) = subsolar_point(unix_secs);
    lat_lon_to_unit(lat, lon)
}

/// Latitude and longitude (degrees) where the sun is overhead.
pub fn subsolar_point(unix_secs: f64) -> (f64, f64) {
    let days = unix_secs / 86_400.0 - 10_957.5; // since J2000.0
    let g = (357.529 + 0.985_600_28 * days).to_radians();
    let q = 280.459 + 0.985_647_36 * days;
    let l = (q + 1.915 * g.sin() + 0.020 * (2.0 * g).sin()).to_radians();
    let e = (23.439 - 0.000_000_36 * days).to_radians();
    let ra = (e.cos() * l.sin()).atan2(l.cos()).to_degrees();
    let dec = (e.sin() * l.sin()).asin().to_degrees();
    let gmst_deg = (18.697_374_558 + 24.065_709_824_419_08 * days).rem_euclid(24.0) * 15.0;
    let lon = (ra - gmst_deg + 180.0).rem_euclid(360.0) - 180.0;
    (dec, lon)
}

/// Great-circle distance in km and initial bearing in degrees.
pub fn distance_bearing(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> (f64, f64) {
    let (p1, p2) = (lat1.to_radians(), lat2.to_radians());
    let dl = (lon2 - lon1).to_radians();
    let a = ((p2 - p1) / 2.0).sin().powi(2) + p1.cos() * p2.cos() * (dl / 2.0).sin().powi(2);
    let d = 2.0 * 6_371.0 * a.sqrt().min(1.0).asin();
    let b = (dl.sin() * p2.cos()).atan2(p1.cos() * p2.sin() - p1.sin() * p2.cos() * dl.cos());
    (d, (b.to_degrees() + 360.0).rem_euclid(360.0))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sun_is_over_the_equator_near_greenwich_at_equinox_noon() {
        // 2026-03-20 12:00 UTC.
        let (lat, lon) = subsolar_point(1_774_008_000.0);
        assert!(lat.abs() < 1.0, "lat {lat}");
        assert!(lon.abs() < 5.0, "lon {lon}");
    }

    #[test]
    fn distance_and_bearing_are_sane() {
        let (d, b) = distance_bearing(0.0, 0.0, 0.0, 1.0);
        assert!((d - 111.19).abs() < 0.1, "{d}");
        assert!((b - 90.0).abs() < 0.01, "{b}");
    }

    #[test]
    fn unit_points_are_on_the_sphere() {
        for (lat, lon) in [(0.0, 0.0), (90.0, 0.0), (-33.9, 151.2), (35.1, -90.0)] {
            assert!((lat_lon_to_unit(lat, lon).length() - 1.0).abs() < 1e-5);
        }
        assert!((lat_lon_to_unit(90.0, 42.0) - Vec3::Y).length() < 1e-5);
    }
}
