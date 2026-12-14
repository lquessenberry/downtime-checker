'use client';
import { useMemo, useState } from 'react';
import { fmt, kdBand, normalizeRows, seoPost, type KeywordRow, type ResearchResult } from '@/lib/seo';
import { Bars } from './Charts';
import SeoShell, { Err } from './SeoShell';
import { useSeo } from './useSeo';

const NUMS: Array<keyof KeywordRow> = ['difficulty', 'demand', 'gsc_clicks', 'gsc_impressions', 'gsc_position', 'cpc_low', 'cpc_high'];

export default function KeywordsPanel() {
  const lists = useSeo<Record<string, number>>('lists');
  const [list, setList] = useState('');
  const saved = useSeo<KeywordRow[]>('keywords', list ? { list } : {});
  const [seed, setSeed] = useState('');
  const [saveTo, setSaveTo] = useState('');
  const [persona, setPersona] = useState('');
  const [modifiers, setModifiers] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<ResearchResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sort, setSort] = useState<'demand' | 'difficulty' | 'keyword'>('demand');
  const [intent, setIntent] = useState('all');

  const run = async () => {
    if (!seed.trim()) return;
    setBusy(true); setErr(null);
    try {
      const r = await seoPost<ResearchResult>('research', { seed, list: saveTo, persona, modifiers });
      r.keywords = normalizeRows(r.keywords, NUMS);
      setRes(r);
      if (saveTo) { lists.reload(); saved.reload(); }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const rows = useMemo(() => {
    const k = (res?.keywords ?? []).filter((r) => intent === 'all' || r.intent === intent);
    return [...k].sort((a, b) => sort === 'keyword' ? a.keyword.localeCompare(b.keyword) : sort === 'difficulty' ? a.difficulty - b.difficulty : (b.demand ?? -1) - (a.demand ?? -1));
  }, [res, sort, intent]);
  const intents = useMemo(() => {
    const c: Record<string, number> = {};
    for (const r of res?.keywords ?? []) c[r.intent] = (c[r.intent] ?? 0) + 1;
    return Object.entries(c).map(([label, value]) => ({ label, value }));
  }, [res]);
  const savedRows = normalizeRows(saved.data ?? [], NUMS);

  return (
    <SeoShell active="keywords/" title="Keyword research">
      <section className="card">
        <form className="seo-form" onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <label>Seed keyword<input className="input" value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="tornado map" required /></label>
          <label>Save to list<input className="input" value={saveTo} onChange={(e) => setSaveTo(e.target.value)} placeholder="wave1-storm (optional)" /></label>
          <label>Persona<input className="input" value={persona} onChange={(e) => setPersona(e.target.value)} placeholder="storm-spotter" /></label>
          <label className="seo-check"><input type="checkbox" checked={modifiers} onChange={(e) => setModifiers(e.target.checked)} /> Modifiers</label>
          <button className="btn" disabled={busy}>{busy ? 'Researching…' : 'Research'}</button>
        </form>
        <p className="seo-dim">Autocomplete from Google, Bing, YouTube, DuckDuckGo, Wikipedia and Amazon, plus Search Console, Bing keyword stats and Wikipedia pageviews when connected. Difficulty is an estimate from free signals.</p>
      </section>
      {err && <Err message={err} />}
      {res && (
        <section className="card">
          <div className="card__head"><h2 className="card__title">{res.count} ideas for “{res.seed}”</h2>
            <span className="card__meta">{Object.keys(res.not_connected).length ? 'Not connected: ' + Object.keys(res.not_connected).join(', ') : 'All sources connected'}</span></div>
          {typeof res.blocked === 'string' ? <p className="alert alert--err">{res.blocked}</p> : Object.keys(res.blocked).length > 0 && <p className="seo-dim">Blocked by guardrails: {Object.keys(res.blocked).join(', ')}</p>}
          <div className="seo-grid2">
            <div><h3 className="seo-h3">By intent</h3><Bars rows={intents} /></div>
            <div><h3 className="seo-h3">Difficulty</h3><Bars rows={['Easy', 'Possible', 'Hard'].map((b) => ({ label: b, value: res.keywords.filter((k) => kdBand(k.difficulty).label === b).length, tone: b.toLowerCase() }))} /></div>
          </div>
          <div className="seo-filters">
            <label>Sort <select className="input" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="demand">Demand</option><option value="difficulty">Easiest first</option><option value="keyword">A–Z</option></select></label>
            <label>Intent <select className="input" value={intent} onChange={(e) => setIntent(e.target.value)}><option value="all">All</option>{intents.map((i) => <option key={i.label}>{i.label}</option>)}</select></label>
          </div>
          <table className="seo-table"><thead><tr><th>Keyword</th><th>Intent</th><th>KD</th><th>Demand</th><th>Source</th><th>Our position</th><th>From</th></tr></thead>
            <tbody>{rows.map((k) => { const b = kdBand(k.difficulty); return (
              <tr key={k.keyword}><td>{k.keyword}</td><td>{k.intent}</td><td><span className={`seo-pill ${b.tone}`} title={k.confidence + ' confidence'}>{k.difficulty} {b.label}</span></td>
                <td>{fmt(k.demand)}</td><td className="seo-dim">{k.demand_source}</td><td>{fmt(k.gsc_position, 1)}</td><td className="seo-dim">{Array.isArray(k.sources) ? k.sources.join(', ') : k.sources}</td></tr>); })}</tbody></table>
          <p className="seo-dim">{res.difficulty_formula}</p>
        </section>
      )}
      <section className="card">
        <div className="card__head"><h2 className="card__title">Saved lists</h2>
          <select className="input seo-narrow" value={list} onChange={(e) => setList(e.target.value)} aria-label="List">
            <option value="">All lists</option>{Object.entries(lists.data ?? {}).map(([l, n]) => <option key={l} value={l}>{l} ({n})</option>)}</select></div>
        {saved.error && <Err message={saved.error} />}
        <table className="seo-table"><thead><tr><th>List</th><th>Keyword</th><th>Intent</th><th>KD</th><th>Demand</th><th>CPC</th><th>Persona</th></tr></thead>
          <tbody>{savedRows.length ? savedRows.map((k) => (
            <tr key={(k.list_name ?? '') + k.keyword}><td>{k.list_name}</td><td>{k.keyword}</td><td>{k.intent}</td><td>{k.difficulty}</td><td>{fmt(k.demand)}</td>
              <td>{k.cpc_high === null ? <span className="seo-dim">blank (no Keyword Planner)</span> : `$${fmt(k.cpc_low, 2)}–$${fmt(k.cpc_high, 2)}`}</td><td>{k.persona}</td></tr>
          )) : <tr><td colSpan={7} className="seo-dim">No saved keywords yet.</td></tr>}</tbody></table>
      </section>
    </SeoShell>
  );
}
