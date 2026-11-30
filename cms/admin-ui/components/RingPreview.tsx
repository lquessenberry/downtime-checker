'use client';
import { layoutRings } from '@/lib/rings';
import type { Burst, Zone } from '@/lib/types';
import { yieldLabel } from '@/lib/yield';

interface Props { zones: Zone[]; kt: number | null; burst: Burst; heightM: number | null; showLabels: boolean; showPin: boolean; name: string }

/**
 * Schematic preview: ring order, colours and percentages from Damage zones.
 * Not to scale; the app computes real radii.
 */
export default function RingPreview({ zones, kt, burst, heightM, showLabels, showPin, name }: Props) {
  const size = 320, c = size / 2;
  const rings = layoutRings(zones, kt, c - 8);
  const outer = rings.length ? rings[rings.length - 1].r : 0;
  // Profile strip: burst height on a log scale, display only.
  const h = burst === 'air' && heightM ? Math.min(1, Math.log10(Math.max(1, heightM)) / 5) : 0;
  return (
    <figure className="rings" aria-labelledby="rings-cap">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Schematic damage rings for ${name}, ${yieldLabel(kt) ?? 'no yield'}`} data-testid="ring-preview">
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
          </pattern>
          <radialGradient id="glow"><stop offset="0" stopColor="#33ff66" stopOpacity="0.18" /><stop offset="1" stopColor="#33ff66" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={size} height={size} fill="url(#grid)" className="rings__grid" />
        <circle cx={c} cy={c} r={c - 4} fill="url(#glow)" />
        <line x1={c} y1={8} x2={c} y2={size - 8} className="rings__axis" />
        <line x1={8} y1={c} x2={size - 8} y2={c} className="rings__axis" />
        {[...rings].reverse().map((r) => (
          <g key={r.key}>
            <circle cx={c} cy={c} r={r.r} fill={r.color} fillOpacity={0.14} stroke={r.color} strokeWidth={1.6} className="rings__ring" />
          </g>
        ))}
        {showLabels && rings.map((r, i) => {
          // Spread labels around the circle so neighbouring rings don't collide.
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(1, rings.length);
          const x = c + r.r * Math.cos(a), y = c + r.r * Math.sin(a);
          return (
            <g key={`t-${r.key}`}>
              <circle cx={x} cy={y} r={2.2} fill={r.color} />
              <text x={x + (Math.cos(a) >= 0 ? 5 : -5)} y={y + (Math.sin(a) > 0.3 ? 10 : Math.sin(a) < -0.3 ? -4 : 3)} textAnchor={Math.abs(Math.cos(a)) < 0.3 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end'} className="rings__label" fill={r.color}>
                {r.label || r.name.split(' ')[0]}
              </text>
            </g>
          );
        })}
        {showPin ? (
          <g transform={`translate(${c} ${c})`} aria-hidden="true">
            <circle r="5" className="rings__gz" />
            <path d="M-7 -10c0-6 14-6 14 0c4 0 4 6 0 6h-14c-4 0-4-6 0-6zM-2 -4h4v8h-4z" className="rings__pin" />
          </g>
        ) : <circle cx={c} cy={c} r="4" className="rings__gz" />}
        <text x={10} y={size - 12} className="rings__scale">SCHEMATIC · NOT TO SCALE</text>
        {outer > 0 && <text x={size - 10} y={size - 12} textAnchor="end" className="rings__scale">{yieldLabel(kt) ?? '—'}</text>}
      </svg>
      <div className="profile" aria-hidden="true">
        <div className="profile__sky">
          <span className={`profile__burst profile__burst--${burst}`} style={{ bottom: `${8 + h * 80}%` }} />
        </div>
        <div className="profile__ground" />
      </div>
      <figcaption id="rings-cap" className="rings__cap">
        Order, colours and percentages come from <strong>Damage zones</strong>. Real radii are computed in the app from yield, burst type and height.
      </figcaption>
    </figure>
  );
}
