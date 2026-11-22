//! Natural Earth 1:110m coastlines, packed into the binary and tessellated
//! onto the unit sphere as line lists.

use glam::Vec3;

use crate::globe_math::lat_lon_to_unit;

/// Slightly above the unit sphere so the lines are not z-fought with the lit surface.
#[allow(dead_code)] // the old GPU coastline pass used it; kept for the line-list API
pub const COAST_RADIUS: f32 = 1.003;

/// Subdivide a sphere chord when the angle between endpoints exceeds this.
const MAX_STEP_RAD: f32 = 0.75_f32 * std::f32::consts::PI / 180.0;

const MAGIC: &[u8; 8] = b"GSCL010\0";
const EMBEDDED: &[u8] = include_bytes!("../data/ne_110m_coastline.bin");

/// One coastline ring as lon/lat degrees.
#[derive(Clone, Debug)]
pub struct Ring {
    pub points: Vec<[f32; 2]>,
}

/// Packed coastline file.
#[derive(Clone, Debug)]
pub struct Coastlines {
    pub rings: Vec<Ring>,
}

impl Coastlines {
    pub fn embedded() -> Result<Self, String> {
        parse_bin(EMBEDDED)
    }

    #[allow(dead_code)]
    pub fn point_count(&self) -> usize {
        self.rings.iter().map(|r| r.points.len()).sum()
    }

    /// Line-list vertices on a sphere of `radius`, great-circle subdivided.
    pub fn line_list(&self, radius: f32) -> Vec<[f32; 3]> {
        let mut out = Vec::new();
        for ring in &self.rings {
            if ring.points.len() < 2 {
                continue;
            }
            let pts: Vec<Vec3> = ring
                .points
                .iter()
                .map(|[lon, lat]| lat_lon_to_unit(f64::from(*lat), f64::from(*lon)) * radius)
                .collect();
            for w in pts.windows(2) {
                push_subdivided(&mut out, w[0], w[1], radius);
            }
        }
        out
    }
}

fn parse_bin(bytes: &[u8]) -> Result<Coastlines, String> {
    if bytes.len() < 12 || &bytes[..8] != MAGIC {
        return Err("coastline pack: bad magic".into());
    }
    let mut off = 8;
    let n_rings = read_u32(bytes, &mut off)? as usize;
    let mut rings = Vec::with_capacity(n_rings);
    for _ in 0..n_rings {
        let n = read_u32(bytes, &mut off)? as usize;
        if n < 2 {
            // Skip degenerate rings but still consume if any points were written.
            for _ in 0..n {
                let _ = read_f32(bytes, &mut off)?;
                let _ = read_f32(bytes, &mut off)?;
            }
            continue;
        }
        let mut points = Vec::with_capacity(n);
        for _ in 0..n {
            let lon = read_f32(bytes, &mut off)?;
            let lat = read_f32(bytes, &mut off)?;
            if !lon.is_finite() || !lat.is_finite() || !(-180.0..=180.0).contains(&lon) || !(-90.0..=90.0).contains(&lat)
            {
                return Err(format!("coastline pack: bad lon/lat {lon},{lat}"));
            }
            points.push([lon, lat]);
        }
        rings.push(Ring { points });
    }
    Ok(Coastlines { rings })
}

fn read_u32(bytes: &[u8], off: &mut usize) -> Result<u32, String> {
    let end = *off + 4;
    let slice = bytes.get(*off..end).ok_or("coastline pack: truncated u32")?;
    *off = end;
    Ok(u32::from_le_bytes(slice.try_into().unwrap()))
}

fn read_f32(bytes: &[u8], off: &mut usize) -> Result<f32, String> {
    let end = *off + 4;
    let slice = bytes.get(*off..end).ok_or("coastline pack: truncated f32")?;
    *off = end;
    Ok(f32::from_le_bytes(slice.try_into().unwrap()))
}

fn push_subdivided(out: &mut Vec<[f32; 3]>, a: Vec3, b: Vec3, radius: f32) {
    let na = a.normalize_or_zero();
    let nb = b.normalize_or_zero();
    let dot = na.dot(nb).clamp(-1.0, 1.0);
    let angle = dot.acos();
    let steps = ((angle / MAX_STEP_RAD).ceil() as usize).max(1);
    let mut prev = na * radius;
    for i in 1..=steps {
        let t = i as f32 / steps as f32;
        let next = slerp(na, nb, t) * radius;
        out.push(prev.to_array());
        out.push(next.to_array());
        prev = next;
    }
}

fn slerp(a: Vec3, b: Vec3, t: f32) -> Vec3 {
    let dot = a.dot(b).clamp(-1.0, 1.0);
    if dot > 0.9995 {
        return (a + (b - a) * t).normalize_or_zero();
    }
    let theta = dot.acos();
    let sin = theta.sin();
    if sin.abs() < 1e-6 {
        return a;
    }
    (a * ((1.0 - t) * theta).sin() + b * (t * theta).sin()) / sin
}

/// Credit line shown in the native globe UI and docs.
pub const CREDIT: &str = "Coastlines: Natural Earth 1:110m (public domain)";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embedded_pack_is_well_formed() {
        let coasts = Coastlines::embedded().expect("embedded pack");
        assert!(coasts.rings.len() >= 50, "rings {}", coasts.rings.len());
        assert!(coasts.point_count() >= 1000, "points {}", coasts.point_count());
        for ring in &coasts.rings {
            assert!(ring.points.len() >= 2);
        }
    }

    #[test]
    fn line_list_stays_on_the_raised_sphere() {
        let coasts = Coastlines::embedded().unwrap();
        let verts = coasts.line_list(COAST_RADIUS);
        assert!(verts.len() >= 2000 && verts.len() % 2 == 0, "verts {}", verts.len());
        for v in &verts {
            let p = Vec3::from_array(*v);
            assert!((p.length() - COAST_RADIUS).abs() < 1e-4, "len {}", p.length());
        }
    }

    #[test]
    fn a_long_equator_arc_is_subdivided() {
        let ring = Ring { points: vec![[0.0, 0.0], [90.0, 0.0]] };
        let coasts = Coastlines { rings: vec![ring] };
        let verts = coasts.line_list(COAST_RADIUS);
        // 90 degrees / 0.75 degrees = 120 segments, 2 verts each.
        assert!(verts.len() >= 200, "verts {}", verts.len());
        let mid = Vec3::from_array(verts[verts.len() / 2]);
        assert!((mid.length() - COAST_RADIUS).abs() < 1e-4);
        // Midpoint of 0E–90E along the equator should be near 45E, 0N.
        let expected = lat_lon_to_unit(0.0, 45.0) * COAST_RADIUS;
        // The exact vertex may not be 45E, but some vertex should be close.
        let close = verts.iter().any(|v| (Vec3::from_array(*v) - expected).length() < 0.03);
        assert!(close, "no vertex near 45E");
    }
}
