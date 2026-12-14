'use client';
import { useState } from 'react';
import { normalizeRows, seoPost, type Check, type Target } from '@/lib/seo';
import { ScoreRing } from './Charts';
import SeoShell, { Err, Loading } from './SeoShell';
import { useSeo } from './useSeo';

interface ScoreResult { score: number; keyword: string; words: number; density: number; checks: Check[]; nid?: number; error?: string }

export default function ScoresPanel() {
  const { data, error, loading, reload } = useSeo<Target[]>('targets');
  const [nid, setNid] = useState('');
  const [kw, setKw] = useState('');
  const [res, setRes] = useState<ScoreResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const score = async (n: string, k: string) => {
    setBusy(true); setErr(null);
    try { setRes(await seoPost<ScoreResult>('score', { nid: Number(n), keyword: k })); reload(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const rows = normalizeRows(data ?? [], ['nid', 'score']);
  return (
    <SeoShell active="scores/" title="Content scores" base="/admin/content">
      <section className="card">
        <form className="seo-form" onSubmit={(e) => { e.preventDefault(); void score(nid, kw); }}>
          <label>Node ID<input className="input" value={nid} onChange={(e) => setNid(e.target.value)} inputMode="numeric" required /></label>
          <label>Target keyword<input className="input" value={kw} onChange={(e) => setKw(e.target.value)} required /></label>
          <button className="btn" disabled={busy}>{busy ? 'Scoring…' : 'Score'}</button>
        </form>
        <p className="seo-dim">Every node also has an <b>SEO</b> tab in Drupal (node/ID/seo). Scores are 0–100 with the reason for each point.</p>
      </section>
      {err && <Err message={err} />}
      {res && !res.error && (
        <section className="card seo-score">
          <ScoreRing score={res.score} size={120} label="Content score" />
          <div>
            <h2 className="card__title">“{res.keyword}” · {res.words} words · density {res.density}%</h2>
            <ul className="seo-checks">{res.checks.map((c) => <li key={c.check} className={c.points === c.max ? 'ok' : c.points > 0 ? 'part' : 'miss'}><b>{c.points}/{c.max}</b> {c.reason}</li>)}</ul>
          </div>
        </section>
      )}
      {loading && <Loading />}{error && <Err message={error} />}
      <section className="card">
        <h2 className="card__title">Tracked pages, weakest first</h2>
        <table className="seo-table"><thead><tr><th>Score</th><th>Page</th><th>Keyword</th><th>Top fixes</th><th /></tr></thead>
          <tbody>{rows.length ? rows.map((t) => (
            <tr key={t.nid}><td><ScoreRing score={t.score} size={44} /></td><td><a href={`/node/${t.nid}/seo`}>{t.title ?? 'Node ' + t.nid}</a></td><td>{t.keyword}</td>
              <td className="seo-dim">{t.checks.filter((c) => c.points < c.max).slice(0, 2).map((c) => c.reason).join(' · ')}</td>
              <td><button className="btn btn--ghost" onClick={() => void score(String(t.nid), t.keyword)}>Rescore</button></td></tr>
          )) : <tr><td colSpan={5} className="seo-dim">No pages scored yet.</td></tr>}</tbody></table>
      </section>
    </SeoShell>
  );
}
