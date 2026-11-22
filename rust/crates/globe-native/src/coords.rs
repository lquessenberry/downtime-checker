//! Coordinate formats for the Make tab's converter (first slice of `gs-geo`).

const OLC: &[u8; 20] = b"23456789CFGHJMPQRVWX";

/// Open Location Code (Plus Code), 10 digits (about 14 m).
pub fn plus_code(lat: f64, lon: f64) -> String {
    let mut lat_v = lat.clamp(-90.0, 90.0 - 1e-9) + 90.0;
    let mut lon_v = (lon + 180.0).rem_euclid(360.0);
    let mut res = 20.0;
    let mut out = String::with_capacity(11);
    for i in 0..5 {
        let a = ((lat_v / res).floor() as usize).min(19);
        let b = ((lon_v / res).floor() as usize).min(19);
        lat_v -= a as f64 * res;
        lon_v -= b as f64 * res;
        out.push(OLC[a] as char);
        out.push(OLC[b] as char);
        if i == 3 {
            out.push('+');
        }
        res /= 20.0;
    }
    out
}

/// Maidenhead locator, 6 characters (ham radio grid square).
pub fn maidenhead(lat: f64, lon: f64) -> String {
    let lon = (lon + 180.0).rem_euclid(360.0);
    let lat = (lat + 90.0).clamp(0.0, 180.0 - 1e-9);
    let c = |base: u8, v: f64| (base + v as u8) as char;
    [
        c(b'A', lon / 20.0),
        c(b'A', lat / 10.0),
        c(b'0', (lon % 20.0) / 2.0),
        c(b'0', lat % 10.0),
        c(b'a', (lon % 2.0) * 12.0),
        c(b'a', (lat % 1.0) * 24.0),
    ]
    .iter()
    .collect()
}

/// Degrees, minutes, seconds.
pub fn dms(lat: f64, lon: f64) -> String {
    fn part(v: f64, pos: char, neg: char) -> String {
        let a = v.abs();
        let d = a.floor();
        let m = ((a - d) * 60.0).floor();
        let s = (a - d - m / 60.0) * 3600.0;
        format!(
            "{d:.0}°{m:02.0}′{s:04.1}″{}",
            if v >= 0.0 { pos } else { neg }
        )
    }
    format!("{} {}", part(lat, 'N', 'S'), part(lon, 'E', 'W'))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plus_code_matches_the_reference_example() {
        // Example from the Open Location Code test data.
        assert_eq!(plus_code(47.365590, 8.524997), "8FVC9G8F+6X");
    }

    #[test]
    fn maidenhead_matches_w1aw() {
        assert_eq!(maidenhead(41.714775, -72.727260), "FN31pr");
    }

    #[test]
    fn dms_formats_hemispheres() {
        assert_eq!(dms(36.5, -93.25), "36°30′00.0″N 93°15′00.0″W");
    }
}
