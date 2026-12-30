import type { Zone } from './types';

// Schematic ring layout for the preview. This is NOT a blast model: the app
// computes real radii from yield, burst type and height. Here the rings keep
// the catalog order and colours, evenly spaced, and the whole group grows with
// log10(yield) only so the editor gets a visual cue when the yield changes.

export interface RingSpec { key: string; name: string; color: string; r: number; label: string; killed: number | null; injured: number | null }

const FALLBACK = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#5ac8fa', '#af52de', '#8e8e93'];

export function thresholdLabel(z: Pick<Zone, 'threshold' | 'unit'>): string {
  if (z.threshold === null) return '';
  const units: Record<string, string> = { cal_cm2: 'cal/cm²', psi: 'psi', rem: 'rem' };
  const u = z.unit && z.unit !== 'none' ? ` ${units[z.unit] ?? z.unit.replace(/_/g, ' ')}` : '';
  return `${z.threshold}${u}`;
}

/** Outer radius as a share (0.35..0.95) of the available radius. */
export function groupScale(kt: number | null): number {
  if (!kt || kt <= 0) return 0.35;
  const t = (Math.log10(kt) + 3) / 8; // 1 t .. 100 Mt -> 0..1
  return 0.35 + 0.6 * Math.min(1, Math.max(0, t));
}

/** Innermost first. Zones in catalog weight order (as exported). */
export function layoutRings(zones: Zone[], kt: number | null, maxR: number): RingSpec[] {
  const active = zones.filter((z) => z.active);
  const n = active.length;
  if (!n) return [];
  const outer = maxR * groupScale(kt);
  const inner = outer * 0.12;
  return active.map((z, i) => ({
    key: z.key,
    name: z.name,
    color: z.color ?? FALLBACK[i % FALLBACK.length],
    r: n === 1 ? outer : inner + ((outer - inner) * i) / (n - 1),
    label: thresholdLabel(z),
    killed: z.killed_pct,
    injured: z.injured_pct,
  }));
}
