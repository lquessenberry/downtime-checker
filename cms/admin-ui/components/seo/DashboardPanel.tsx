'use client';
import { fmt, fmtChange, type Dashboard } from '@/lib/seo';
import { LineChart, Sparkline } from './Charts';
import SeoShell, { Err, Loading } from './SeoShell';
import { useSeo } from './useSeo';

const KPIS: Array<[string, string, boolean, number]> = [
  ['gsc_clicks', 'Google clicks', false, 0], ['gsc_impressions', 'Google impressions', false, 0], ['gsc_ctr', 'CTR', false, 3], ['gsc_position', 'Avg position', true, 1],
  ['bing_clicks', 'Bing clicks', false, 0], ['signups', 'CMS signups', false, 0], ['subscriptions', 'Subscriptions', false, 0], ['referring_domains', 'Referring domains', false, 0],
  ['cwv_lcp_p75_ms', 'LCP p75 ms', true, 0], ['cwv_inp_p75_ms', 'INP p75 ms', true, 0], ['cwv_cls_p75', 'CLS p75', true, 3], ['gs_authority', 'GS Authority', false, 0],
];

export default function DashboardPanel() {
  const { data, error, loading } = useSeo<Dashboard>('dashboard', { days: 120 });
  const s = (m: string) => data?.series[m] ?? [];
  return (
    <SeoShell active="" title="Measurement dashboard">
      {loading && <Loading />}
      {error && <Err message={error} />}
      {data && (
        <>
          <section className="seo-kpis">
            {KPIS.map(([m, label, lower, digits]) => {
              const sum = data.summary[m];
              const ch = fmtChange(sum?.change_pct ?? null, lower);
              return (
                <div className="seo-kpi card" key={m}>
                  <div className="seo-kpi__label">{label}</div>
                  <div className="seo-kpi__value">{fmt(sum?.last_28d ?? null, digits)}</div>
                  <div className={`seo-kpi__change ${ch.tone}`}>{ch.text} <span className="seo-dim">vs prior 28d</span></div>
                  <Sparkline points={s(m)} />
                </div>
              );
            })}
          </section>
          <div className="seo-grid2">
            <section className="card"><h2 className="card__title">Search clicks</h2>
              <LineChart series={[{ name: 'Google', points: s('gsc_clicks') }, { name: 'Bing', points: s('bing_clicks') }, { name: 'Search-referred pageviews', points: s('pageviews_search_referred') }]} /></section>
            <section className="card"><h2 className="card__title">Impressions</h2>
              <LineChart series={[{ name: 'Google', points: s('gsc_impressions') }, { name: 'Bing', points: s('bing_impressions') }]} /></section>
            <section className="card"><h2 className="card__title">Average position (lower is better)</h2>
              <LineChart series={[{ name: 'Google', points: s('gsc_position') }]} invert /></section>
            <section className="card"><h2 className="card__title">Conversions from our own data</h2>
              <LineChart series={[{ name: 'Signups', points: s('signups') }, { name: 'Subscriptions', points: s('subscriptions') }, { name: 'GA4 key events', points: s('ga4_key_events') }]} />
              <p className="seo-dim">Signups per 100 search clicks (28d): <b>{fmt(data.conversion.signups_per_100_clicks, 2)}</b>. {data.conversion.note}</p></section>
            <section className="card"><h2 className="card__title">Core Web Vitals (p75, CrUX)</h2>
              <LineChart series={[{ name: 'LCP ms', points: s('cwv_lcp_p75_ms') }, { name: 'INP ms', points: s('cwv_inp_p75_ms') }]} /></section>
            <section className="card"><h2 className="card__title">Index and authority</h2>
              <LineChart series={[{ name: 'Bing indexed', points: s('bing_in_index') }, { name: 'Indexable (audit)', points: s('audit_indexable_pages') }, { name: 'Referring domains', points: s('referring_domains') }, { name: 'GS Authority', points: s('gs_authority') }]} /></section>
          </div>
          <section className="card">
            <h2 className="card__title">Top keywords this week</h2>
            <table className="seo-table"><thead><tr><th>Keyword</th><th>Clicks</th><th>Impr.</th><th>Position</th><th>Change</th></tr></thead>
              <tbody>{data.top_keywords.length ? data.top_keywords.map((k) => (
                <tr key={k.keyword}><td>{k.keyword}</td><td>{fmt(k.clicks)}</td><td>{fmt(k.impressions)}</td><td>{fmt(k.position, 1)}</td>
                  <td className={k.change === null ? '' : k.change > 0 ? 'up' : k.change < 0 ? 'down' : ''}>{k.change === null ? '—' : (k.change > 0 ? '▲ ' : k.change < 0 ? '▼ ' : '') + Math.abs(k.change)}</td></tr>
              )) : <tr><td colSpan={5} className="seo-dim">No rank data yet. Connect Search Console and run drush gs:seo-rank-sync.</td></tr>}</tbody></table>
          </section>
          <p className="seo-dim">History since {data.since}. Latest audit: {data.latest_audit ? `${data.latest_audit.pages} pages, ${data.latest_audit.errors} errors, ${data.latest_audit.warnings} warnings` : 'none'}. Content scores tracked: {fmt(data.targets?.n ?? null)} (avg {fmt(data.targets?.avg_score ?? null)}).</p>
        </>
      )}
    </SeoShell>
  );
}
