'use client';
import { useMemo, useState } from 'react';
import type { Point } from '@/lib/seo';

const COLORS = ['#4da3ff', '#33d17a', '#ffb000', '#ff6b9a', '#b48cff', '#3fd0d4'];

export interface Series { name: string; points: Point[]; color?: string }

/** Multi-series line chart with a hover readout. Pure SVG, no chart library. */
export function LineChart({ series, height = 220, invert = false, unit = '' }: { series: Series[]; height?: number; invert?: boolean; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const days = useMemo(() => Array.from(new Set(series.flatMap((s) => s.points.map((p) => p.day)))).sort(), [series]);
  const values = series.flatMap((s) => s.points.map((p) => p.value));
  if (!days.length || !values.length) return <p className="seo-empty">No data yet.</p>;
  const w = 720, h = height, pad = { l: 48, r: 12, t: 10, b: 26 };
  let min = Math.min(...values), max = Math.max(...values);
  if (min === max) { min -= 1; max += 1; }
  const x = (d: string) => pad.l + (days.length === 1 ? 0 : (days.indexOf(d) / (days.length - 1)) * (w - pad.l - pad.r));
  const y = (v: number) => { const t = (v - min) / (max - min); return pad.t + (invert ? t : 1 - t) * (h - pad.t - pad.b); };
  const ticks = [0, 0.5, 1].map((t) => min + t * (max - min));
  const hi = hover !== null ? days[hover] : null;
  return (
    <div className="seo-chart">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={series.map((s) => s.name).join(', ')}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const box = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - box.left) / box.width) * w;
          const i = Math.round(((px - pad.l) / (w - pad.l - pad.r)) * (days.length - 1));
          setHover(Math.max(0, Math.min(days.length - 1, i)));
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className="seo-grid" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="seo-axis">{Math.round(t * 100) / 100}{unit}</text>
          </g>
        ))}
        <text x={pad.l} y={h - 6} className="seo-axis">{days[0]}</text>
        <text x={w - pad.r} y={h - 6} textAnchor="end" className="seo-axis">{days[days.length - 1]}</text>
        {series.map((s, i) => (
          <polyline key={s.name} fill="none" stroke={s.color ?? COLORS[i % COLORS.length]} strokeWidth={2}
            points={s.points.map((p) => `${x(p.day)},${y(p.value)}`).join(' ')} />
        ))}
        {hi && <line x1={x(hi)} x2={x(hi)} y1={pad.t} y2={h - pad.b} className="seo-cursor" />}
      </svg>
      <div className="seo-legend">
        {series.map((s, i) => {
          const v = hi ? s.points.find((p) => p.day === hi)?.value : s.points[s.points.length - 1]?.value;
          return <span key={s.name}><i style={{ background: s.color ?? COLORS[i % COLORS.length] }} />{s.name}: <b>{v === undefined ? '—' : Math.round(v * 100) / 100}{unit}</b></span>;
        })}
        {hi && <span className="seo-dim">{hi}</span>}
      </div>
    </div>
  );
}

export function Sparkline({ points, width = 120, height = 28 }: { points: Point[]; width?: number; height?: number }) {
  if (points.length < 2) return <span className="seo-dim">—</span>;
  const v = points.map((p) => p.value);
  const min = Math.min(...v), max = Math.max(...v);
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * width},${height - (max > min ? (y - min) / (max - min) : 0.5) * height}`).join(' ');
  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden><polyline fill="none" stroke="currentColor" strokeWidth={1.5} points={pts} /></svg>;
}

export function Bars({ rows, max }: { rows: Array<{ label: string; value: number; tone?: string }>; max?: number }) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="seo-bars">
      {rows.map((r) => (
        <div className="seo-bar" key={r.label}>
          <span className="seo-bar__label" title={r.label}>{r.label}</span>
          <span className="seo-bar__track"><span className={`seo-bar__fill ${r.tone ?? ''}`} style={{ width: `${(100 * r.value) / m}%` }} /></span>
          <span className="seo-bar__val">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** 0-100 gauge for content and authority scores. */
export function ScoreRing({ score, size = 96, label }: { score: number | null; size?: number; label?: string }) {
  const s = score ?? 0;
  const r = size / 2 - 8, c = 2 * Math.PI * r;
  const tone = s >= 80 ? '#33d17a' : s >= 50 ? '#ffb000' : '#ff6b6b';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label ?? 'Score'} ${score ?? 'none'} of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={8} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth={8} strokeLinecap="round"
        strokeDasharray={`${(c * s) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="seo-ring__num">{score ?? '—'}</text>
    </svg>
  );
}
