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

/** Tell the Drupal host page (and through it the app preview) about changes. */
export function postToHost(msg: Record<string, unknown>): void {
  if (typeof window === 'undefined' || window.parent === window) return;
  window.parent.postMessage({ v: 1, ...msg }, window.location.origin);
}
