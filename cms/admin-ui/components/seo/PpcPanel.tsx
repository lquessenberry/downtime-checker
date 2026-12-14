'use client';
import { useState } from 'react';
import { fmt, normalizeRows, type Ppc } from '@/lib/seo';
import { Bars } from './Charts';
import SeoShell, { Err, Loading } from './SeoShell';
import { useSeo } from './useSeo';

export default function PpcPanel() {
  const lists = useSeo<Record<string, number>>('lists');
  const [list, setList] = useState('');
  const [clicks, setClicks] = useState(5);
  const active = list || Object.keys(lists.data ?? {})[0] || '';
  const plan = useSeo<Ppc>('ppc', { list: active, clicks });
  const groups = normalizeRows(plan.data?.ad_groups ?? [], ['cpc_low', 'cpc_high', 'est_daily_budget']);
  const total = groups.reduce((s, g) => s + (g.est_daily_budget ?? 0), 0);
  const priced = groups.filter((g) => g.cpc_high !== null).length;
  return (
    <SeoShell active="ppc/" title="PPC planner">
      <p className="alert seo-guard">Planning only. Nothing here creates a campaign or spends money. Any ad spend needs Lee’s approval.</p>
      <section className="card seo-filters">
        <label>List <select className="input" value={active} onChange={(e) => setList(e.target.value)}>{Object.entries(lists.data ?? {}).map(([l, n]) => <option key={l} value={l}>{l} ({n})</option>)}</select></label>
        <label>Planned clicks a day per ad group <input className="input seo-narrow" type="number" min={1} value={clicks} onChange={(e) => setClicks(Math.max(1, Number(e.target.value) || 1))} /></label>
        <span className="seo-dim">CPC source: {plan.data?.cpc_source ?? '—'}</span>
      </section>
      {(plan.loading || lists.loading) && <Loading />}{(plan.error || plan.data?.error) && <Err message={(plan.error ?? plan.data?.error) as string} />}
      {groups.length > 0 && (
        <>
          <section className="seo-kpis">
            <div className="seo-kpi card"><div className="seo-kpi__label">Ad groups</div><div className="seo-kpi__value">{groups.length}</div></div>
            <div className="seo-kpi card"><div className="seo-kpi__label">Groups with real CPC</div><div className="seo-kpi__value">{priced}</div></div>
            <div className="seo-kpi card"><div className="seo-kpi__label">Est. daily budget</div><div className="seo-kpi__value">{priced ? '$' + fmt(total, 2) : 'blank'}</div><div className="seo-dim">{priced ? 'high CPC × planned clicks' : 'needs Keyword Planner'}</div></div>
          </section>
          <section className="card"><h2 className="card__title">Keywords per ad group</h2><Bars rows={groups.slice(0, 15).map((g) => ({ label: g.ad_group, value: g.keywords.length }))} /></section>
          <section className="card">
            <table className="seo-table"><thead><tr><th>Ad group</th><th>Keywords</th><th>Match</th><th>CPC</th><th>Competition</th><th>Est. $/day</th></tr></thead>
              <tbody>{groups.map((g) => (
                <tr key={g.ad_group}><td><b>{g.ad_group}</b></td><td className="seo-dim">{g.keywords.join(', ')}</td><td>{g.match_types.join(', ')}</td>
                  <td>{g.cpc_high === null ? <span className="seo-dim">blank</span> : `$${fmt(g.cpc_low, 2)}–$${fmt(g.cpc_high, 2)}`}</td><td>{g.competition ?? '—'}</td><td>{g.est_daily_budget === null ? '—' : '$' + fmt(g.est_daily_budget, 2)}</td></tr>
              ))}</tbody></table>
          </section>
        </>
      )}
    </SeoShell>
  );
}
