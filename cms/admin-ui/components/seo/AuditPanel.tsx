'use client';
import { useEffect, useMemo, useState } from 'react';
import { normalizeRows, type AuditPage, type AuditRun } from '@/lib/seo';
import { Bars } from './Charts';
import SeoShell, { Err, Loading } from './SeoShell';
import { useSeo } from './useSeo';

export default function AuditPanel() {
  const runs = useSeo<AuditRun[]>('audit-runs');
  const [run, setRun] = useState('');
  useEffect(() => { if (!run && runs.data?.length) setRun(runs.data[0].run_id); }, [runs.data, run]);
  const pages = useSeo<AuditPage[]>('audit-pages', { run });
  const [level, setLevel] = useState<'all' | 'error' | 'warning' | 'notice'>('all');
  const list = normalizeRows(pages.data ?? [], ['status', 'errors', 'warnings']);
  const byCode = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of list) for (const i of p.issues) if (level === 'all' || i.level === level) c[i.code] = (c[i.code] ?? 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  }, [list, level]);
  const runRows = normalizeRows(runs.data ?? [], ['pages', 'errors', 'warnings']);
  return (
    <SeoShell active="audit/" title="Site audit">
      <section className="card seo-filters">
        <label>Run <select className="input" value={run} onChange={(e) => setRun(e.target.value)}>{runRows.map((r) => <option key={r.run_id} value={r.run_id}>{r.run_id} · {r.pages} pages · {r.errors} errors</option>)}</select></label>
        <label>Level <select className="input" value={level} onChange={(e) => setLevel(e.target.value as typeof level)}><option value="all">All</option><option value="error">Errors</option><option value="warning">Warnings</option><option value="notice">Notices</option></select></label>
        <span className="seo-dim">Start a run with <code>drush gs:seo-audit globalstatus.app --psi</code>. The crawler obeys robots.txt and waits between requests.</span>
      </section>
      {(runs.loading || pages.loading) && <Loading />}{(runs.error || pages.error) && <Err message={(runs.error ?? pages.error) as string} />}
      {run && (
        <div className="seo-grid2">
          <section className="card"><h2 className="card__title">Issues by type</h2><Bars rows={byCode} /></section>
          <section className="card"><h2 className="card__title">Run trend</h2>
            <Bars rows={runRows.slice(0, 8).reverse().map((r) => ({ label: r.run_id.slice(0, 8), value: r.errors ?? 0, tone: 'hard' }))} />
            <p className="seo-dim">Errors per run, oldest to newest.</p></section>
        </div>
      )}
      <section className="card">
        <table className="seo-table"><thead><tr><th>URL</th><th>HTTP</th><th>Issues</th></tr></thead>
          <tbody>{list.map((p) => {
            const issues = p.issues.filter((i) => level === 'all' || i.level === level);
            if (!issues.length) return null;
            return (<tr key={p.url}><td className="seo-url"><a href={p.url} target="_blank" rel="noreferrer">{p.url}</a></td><td>{p.status}</td>
              <td><ul className="seo-issues">{issues.map((i, n) => <li key={n} className={`lvl-${i.level}`}>{i.message}</li>)}</ul></td></tr>);
          })}</tbody></table>
      </section>
    </SeoShell>
  );
}
