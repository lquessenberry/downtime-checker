// Client for gs_seo's admin JSON API. Same origin only: the Drupal session
// cookie authenticates, and POSTs carry the CSRF token from /session/token.
import { ApiError, csrfToken } from './api';

export const SEO_API = '/admin/gs/api/seo/';

export type Num = number | null;
export interface Point { day: string; value: number }
export interface MetricSummary { last_28d: Num; previous_28d: Num; change_pct: Num; mode: 'sum' | 'latest' }
export interface RankRow { keyword: string; clicks: number; impressions: number; ctr: number; position: Num; previous_position: Num; change: Num }
export interface Dashboard {
  since: string;
  summary: Record<string, MetricSummary>;
  series: Record<string, Point[]>;
  conversion: { search_clicks_28d: Num; signups_28d: Num; subscriptions_28d: Num; signups_per_100_clicks: Num; note: string };
  top_keywords: RankRow[];
  latest_audit: { run_id: string; pages: number; errors: number; warnings: number } | null;
  targets: { n: number; avg_score: Num };
}
export interface KeywordRow {
  keyword: string; seed?: string; sources: string[] | string; intent: string; difficulty: number; confidence: string;
  demand: Num; demand_source: string; gsc_clicks: Num; gsc_impressions: Num; gsc_position: Num;
  cpc_low: Num; cpc_high: Num; competition: string | null; persona: string; list_name?: string;
}
export interface ResearchResult {
  seed: string; count: number; blocked: Record<string, string> | string; not_connected: Record<string, string>;
  difficulty_formula: string; keywords: KeywordRow[]; wikipedia: { article?: string; monthly?: number; error?: string };
}
export interface Ranks { latest_day: string | null; window?: string; keywords: RankRow[]; note?: string }
export interface AuditRun { run_id: string; pages: number; errors: number; warnings: number; created: number }
export interface Issue { level: 'error' | 'warning' | 'notice'; code: string; message: string }
export interface AuditPage { url: string; status: number; errors: number; warnings: number; issues: Issue[] }
export interface Check { check: string; points: number; max: number; reason: string }
export interface Target { nid: number; title: string | null; keyword: string; score: Num; checks: Check[]; changed: number }
export interface AdGroup { ad_group: string; keywords: string[]; match_types: string[]; cpc_low: Num; cpc_high: Num; competition: string | null; est_daily_budget: Num; cpc_source: string }
export interface Ppc { list: string; cpc_source: string; guardrail: string; ad_groups: AdGroup[]; error?: string }
export interface Domain { domain: string; score: Num; coverage: Num; referring_domains: Num; open_pagerank: Num; tranco_rank: Num; radar_rank: Num; cc_harmonic_rank: Num; first_seen_year: Num }
export interface Links { target: string; referring_domains: number; rows: Array<{ source_domain: string; links: number; origins: string; gs_authority: Num }> }

/** Drupal's PDO returns numbers as strings; make them numbers again. */
export function num(v: unknown): Num {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function normalizeRows<T extends object>(rows: T[], keys: Array<keyof T>): T[] {
  return rows.map((r) => {
    const o = { ...r } as Record<string, unknown>;
    for (const k of keys) o[k as string] = num(o[k as string]);
    return o as unknown as T;
  });
}

export function fmt(v: Num, digits = 0): string {
  if (v === null) return '—';
  return v.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function fmtChange(pct: Num, lowerIsBetter = false): { text: string; tone: 'up' | 'down' | 'flat' } {
  if (pct === null) return { text: '—', tone: 'flat' };
  const good = lowerIsBetter ? pct < 0 : pct > 0;
  return { text: (pct > 0 ? '+' : '') + pct.toFixed(1) + '%', tone: pct === 0 ? 'flat' : good ? 'up' : 'down' };
}

/** Difficulty band labels, matching docs/seo-toolkit.md. */
export function kdBand(kd: number): { label: string; tone: 'easy' | 'mid' | 'hard' } {
  if (kd < 35) return { label: 'Easy', tone: 'easy' };
  if (kd < 60) return { label: 'Possible', tone: 'mid' };
  return { label: 'Hard', tone: 'hard' };
}

export async function seoGet<T>(op: string, params: Record<string, string | number> = {}, fetchImpl: typeof fetch = fetch): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const r = await fetchImpl(SEO_API + op + (qs ? '?' + qs : ''), { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (r.status === 401 || r.status === 403) throw new ApiError(r.status, 'Sign in to the CMS as an administrator with the "administer gs seo" permission.');
  if (!r.ok) throw new ApiError(r.status, `The CMS answered ${r.status}.`);
  return (await r.json()) as T;
}

export async function seoPost<T>(op: string, body: unknown, fetchImpl: typeof fetch = fetch): Promise<T> {
  const send = async (token: string) => fetchImpl(SEO_API + op, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify(body),
  });
  let r = await send(await csrfToken(fetchImpl));
  if (r.status === 403) r = await send(await csrfToken(fetchImpl, true));
  if (r.status === 403) throw new ApiError(403, 'The CMS refused the request. Your session may have ended; sign in again.');
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new ApiError(r.status, j.error ?? `The CMS answered ${r.status}.`);
  return j;
}

/** Search-console style CTR curve check: expected CTR by position (rough public benchmarks). */
export function expectedCtr(position: number): number {
  const curve = [0.28, 0.15, 0.1, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018];
  if (position < 1) return curve[0];
  return position <= 10 ? curve[Math.round(position) - 1] : 0.01;
}
