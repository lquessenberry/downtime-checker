import type { PanelData } from './types';

// Same-origin calls only. The Drupal session cookie authenticates; writes add
// the CSRF token from /session/token (phase 2).

export const DATA_URL = '/admin/gs/api/nuke-panel?_format=json';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function loadPanel(fetchImpl: typeof fetch = fetch): Promise<PanelData> {
  const r = await fetchImpl(DATA_URL, { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (r.status === 403 || r.status === 401) throw new ApiError(r.status, 'You need to be signed in as an administrator to use this panel.');
  if (!r.ok) throw new ApiError(r.status, `The CMS answered ${r.status}.`);
  return (await r.json()) as PanelData;
}

export const SAVE_URL = '/admin/gs/api/nuke-panel';

let csrf: string | null = null;
export async function csrfToken(fetchImpl: typeof fetch = fetch, fresh = false): Promise<string> {
  if (csrf && !fresh) return csrf;
  const r = await fetchImpl('/session/token', { credentials: 'same-origin', cache: 'no-store' });
  if (!r.ok) throw new ApiError(r.status, 'Could not get a security token from the CMS.');
  csrf = (await r.text()).trim();
  return csrf;
}

export interface SavePayload {
  settings?: Record<string, unknown>;
  labels?: Record<string, string>;
  weapons?: Array<{ id: number; yield_kt?: number | null; burst?: string; burst_height_m?: number | null }>;
  note: string;
}
export interface SaveResult extends PanelData { saved: { settings: boolean; labels: boolean; weapons: Array<{ id: number; revision: number }> }; note: string }
export class SaveError extends ApiError {
  constructor(status: number, message: string, public problems: Array<{ field: string; message: string }> = []) { super(status, message); }
}

export async function savePanel(body: SavePayload, fetchImpl: typeof fetch = fetch): Promise<SaveResult> {
  const send = async (token: string) => fetchImpl(SAVE_URL, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify(body),
  });
  let r = await send(await csrfToken(fetchImpl));
  // A stale token (new session) gets one retry with a fresh one.
  if (r.status === 403) r = await send(await csrfToken(fetchImpl, true));
  if (r.ok) return (await r.json()) as SaveResult;
  let problems: Array<{ field: string; message: string }> = [];
  try { problems = ((await r.json()) as { errors?: typeof problems }).errors ?? []; } catch { /* not JSON */ }
  if (r.status === 403) throw new SaveError(403, 'The CMS refused the save. Your session may have ended; sign in again.', problems);
  throw new SaveError(r.status, problems.length ? 'The CMS did not accept these changes.' : `The CMS answered ${r.status}.`, problems);
}

/** Only what changed, in the shape the save endpoint takes. */
export function diffPayload(base: PanelData, settings: PanelData['settings'], labels: PanelData['labels'], weapons: PanelData['weapons'], note: string): SavePayload {
  const out: SavePayload = { note };
  const s: Record<string, unknown> = {};
  for (const k of Object.keys(settings) as Array<keyof typeof settings>) if (settings[k] !== base.settings[k]) s[k] = settings[k];
  if (Object.keys(s).length) out.settings = s;
  const l: Record<string, string> = {};
  for (const row of labels) { const o = base.labels.find((x) => x.key === row.key); if (!o || o.value !== row.value) l[row.key] = row.value; }
  if (Object.keys(l).length) out.labels = l;
  const w: NonNullable<SavePayload['weapons']> = [];
  for (const x of weapons) {
    const o = base.weapons.find((y) => y.id === x.id);
    if (!o) continue;
    const ch: NonNullable<SavePayload['weapons']>[number] = { id: x.id };
    if (x.yield_kt !== o.yield_kt) ch.yield_kt = x.yield_kt;
    if (x.burst !== o.burst) ch.burst = x.burst;
    if (x.burst_height_m !== o.burst_height_m) ch.burst_height_m = x.burst_height_m;
    if (Object.keys(ch).length > 1) w.push(ch);
  }
  if (w.length) out.weapons = w;
  return out;
}

/** Tell the Drupal host page (and through it the app preview) about changes. */
export function postToHost(msg: Record<string, unknown>): void {
  if (typeof window === 'undefined' || window.parent === window) return;
  window.parent.postMessage({ v: 1, ...msg }, window.location.origin);
}
