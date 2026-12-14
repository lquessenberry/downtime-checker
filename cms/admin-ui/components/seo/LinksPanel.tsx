'use client';
import { fmt, normalizeRows, type Domain, type Links } from '@/lib/seo';
import { Bars, ScoreRing } from './Charts';
import SeoShell, { Err, Loading } from './SeoShell';
import { useSeo, useQueryParam } from './useSeo';

export default function LinksPanel() {
  const domain = useQueryParam('domain');
  const doms = useSeo<Domain[]>('domains');
  const links = useSeo<Links>('links', domain ? { domain } : {});
  const d = normalizeRows(doms.data ?? [], ['score', 'coverage', 'referring_domains', 'open_pagerank', 'tranco_rank', 'radar_rank', 'cc_harmonic_rank', 'first_seen_year']);
  return (
    <SeoShell active="links/" title="Backlinks and GS Authority">
      {(doms.loading || links.loading) && <Loading />}{(doms.error || links.error) && <Err message={(doms.error ?? links.error) as string} />}
      <section className="card">
        <h2 className="card__title">GS Authority</h2>
        <p className="seo-dim">Our own 0–100 score: referring domains 35%, Open PageRank 25%, Tranco 20%, Common Crawl harmonic rank 10%, domain age 10%. Missing inputs are left out and the rest reweighted; coverage shows how much was backed by data.</p>
        <div className="seo-domains">{d.map((x) => (
          <a className="seo-domain card" key={x.domain} href={`?domain=${x.domain}`}>
            <ScoreRing score={x.score} size={72} /><div><b>{x.domain}</b><br /><span className="seo-dim">coverage {fmt(x.coverage, 2)} · RD {fmt(x.referring_domains)} · OPR {fmt(x.open_pagerank, 2)} · Tranco {fmt(x.tranco_rank)}</span></div></a>
        ))}</div>
      </section>
      {links.data && (
        <section className="card">
          <h2 className="card__title">{links.data.referring_domains} referring domains to {links.data.target || '—'}</h2>
          <Bars rows={links.data.rows.slice(0, 15).map((r) => ({ label: r.source_domain, value: Number(r.links) }))} />
          <table className="seo-table"><thead><tr><th>Source domain</th><th>Links</th><th>From</th><th>GS Authority</th></tr></thead>
            <tbody>{links.data.rows.map((r) => <tr key={r.source_domain}><td>{r.source_domain}</td><td>{r.links}</td><td className="seo-dim">{r.origins}</td><td>{fmt(r.gs_authority)}</td></tr>)}</tbody></table>
          <p className="seo-dim">Sources: Search Console links export (drush gs:seo-links-import), Bing Webmaster inbound links (gs:seo-bing-links), Common Crawl host graph (gs:seo-cc-ranks-import). Free data sees far fewer links than Ahrefs or Moz.</p>
        </section>
      )}
    </SeoShell>
  );
}
