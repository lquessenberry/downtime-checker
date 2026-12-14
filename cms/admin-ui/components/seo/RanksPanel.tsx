'use client';
import { useMemo, useState } from 'react';
import { expectedCtr, fmt, normalizeRows, type Ranks, type RankRow } from '@/lib/seo';
import { LineChart } from './Charts';
import SeoShell, { Err, Loading } from './SeoShell';
import { useSeo } from './useSeo';

type Hist = Array<{ day: string; clicks: number; impressions: number; position: number | null }>;

export default function RanksPanel() {
  const [engine, setEngine] = useState('google');
  const { data, error, loading } = useSeo<Ranks>('ranks', { engine, limit: 500 });
  const [pick, setPick] = useState('');
  const hist = useSeo<Hist>('rank-history', { keyword: pick, engine });
  const [q, setQ] = useState('');
  const rows = useMemo(() => normalizeRows<RankRow>(data?.keywords ?? [], ['clicks', 'impressions', 'ctr', 'position', 'previous_position', 'change']).filter((r) => r.keyword.includes(q.toLowerCase())), [data, q]);
  const striking = rows.filter((r) => r.position !== null && r.position >= 4 && r.position <= 15 && r.impressions >= 20).slice(0, 20);
  const lowCtr = rows.filter((r) => r.position !== null && r.position <= 10 && r.impressions >= 50 && r.ctr < expectedCtr(r.position) / 2).slice(0, 20);
  const h = normalizeRows(hist.data ?? [], ['clicks', 'impressions', 'position']);
  const movers = { up: rows.filter((r) => (r.change ?? 0) > 0).length, down: rows.filter((r) => (r.change ?? 0) < 0).length };
  return (
    <SeoShell active="ranks/" title="Rank tracking">
      <section className="card seo-filters">
        <label>Engine <select className="input" value={engine} onChange={(e) => setEngine(e.target.value)}><option value="google">Google (Search Console)</option><option value="bing">Bing Webmaster</option></select></label>
        <label>Filter <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="keyword contains…" /></label>
        <span className="seo-dim">{data?.window ?? data?.note ?? ''} · ▲ {movers.up} improved · ▼ {movers.down} dropped</span>
      </section>
      {loading && <Loading />}{error && <Err message={error} />}
      {pick && (
        <section className="card"><div className="card__head"><h2 className="card__title">“{pick}” over time</h2><button className="btn btn--ghost" onClick={() => setPick('')}>Close</button></div>
          <div className="seo-grid2">
            <LineChart series={[{ name: 'Position', points: h.filter((r) => r.position !== null).map((r) => ({ day: r.day, value: r.position as number })) }]} invert />
            <LineChart series={[{ name: 'Clicks', points: h.map((r) => ({ day: r.day, value: r.clicks ?? 0 })) }, { name: 'Impressions', points: h.map((r) => ({ day: r.day, value: r.impressions ?? 0 })) }]} />
          </div></section>
      )}
      <div className="seo-grid2">
        <section className="card"><h2 className="card__title">Striking distance (positions 4–15)</h2>
          <p className="seo-dim">Small on-page improvements here move the most clicks.</p>
          <ul className="seo-list">{striking.map((r) => <li key={r.keyword}><button className="linklike" onClick={() => setPick(r.keyword)}>{r.keyword}</button> · pos {fmt(r.position, 1)} · {fmt(r.impressions)} impr.</li>)}</ul></section>
        <section className="card"><h2 className="card__title">Low CTR for the position</h2>
          <p className="seo-dim">CTR under half the usual rate for that position: rewrite the title and meta.</p>
          <ul className="seo-list">{lowCtr.map((r) => <li key={r.keyword}><button className="linklike" onClick={() => setPick(r.keyword)}>{r.keyword}</button> · pos {fmt(r.position, 1)} · CTR {(r.ctr * 100).toFixed(1)}%</li>)}</ul></section>
      </div>
      <section className="card">
        <table className="seo-table"><thead><tr><th>Keyword</th><th>Clicks</th><th>Impr.</th><th>CTR</th><th>Position</th><th>Was</th><th>Change</th></tr></thead>
          <tbody>{rows.length ? rows.slice(0, 300).map((r) => (
            <tr key={r.keyword}><td><button className="linklike" onClick={() => setPick(r.keyword)}>{r.keyword}</button></td><td>{fmt(r.clicks)}</td><td>{fmt(r.impressions)}</td><td>{(r.ctr * 100).toFixed(1)}%</td>
              <td>{fmt(r.position, 1)}</td><td>{fmt(r.previous_position, 1)}</td><td className={r.change === null ? '' : r.change > 0 ? 'up' : r.change < 0 ? 'down' : ''}>{r.change === null ? '—' : (r.change > 0 ? '▲ ' : r.change < 0 ? '▼ ' : '') + Math.abs(r.change)}</td></tr>
          )) : <tr><td colSpan={7} className="seo-dim">No rows yet.</td></tr>}</tbody></table>
      </section>
    </SeoShell>
  );
}
