const TRACKING = /^(utm_[a-z0-9_]+|fbclid|gclid|gbraid|wbraid|mc_cid|mc_eid|igshid|si|_hsenc|_hsmi|mkt_tok)$/i;
const CACHEABLE_QUERY = new Set(['type', 'brand_preview', 'domain']);

export function canonicalPath(pathname, searchParams) {
  const url = new URL(pathname + (searchParams ? `?${searchParams}` : ''), 'https://globalstatus-cms-stage.fly.dev');
  const keep = new URLSearchParams();
  for (const [key, value] of url.searchParams.entries()) {
    if (TRACKING.test(key)) continue;
    if (CACHEABLE_QUERY.has(key) || key === 'q') {
      keep.set(key, value);
    }
  }
  const qs = keep.toString();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  return path + (qs ? `?${qs}` : '');
}

export function publicOrigin(hostHeader) {
  const host = String(hostHeader || 'globalstatus-cms-stage.fly.dev').split(':')[0].trim().toLowerCase();
  return `https://${host || 'globalstatus-cms-stage.fly.dev'}`;
}

export function canonicalUrl(hostHeader, pathname, searchParams) {
  return publicOrigin(hostHeader) + canonicalPath(pathname, searchParams);
}

export function stripTrackingSearch(search) {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const key of [...params.keys()]) {
    if (TRACKING.test(key)) params.delete(key);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function isCacheableSearch(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  if (params.has('q')) return false;
  for (const key of params.keys()) {
    if (TRACKING.test(key)) continue;
    if (!CACHEABLE_QUERY.has(key)) return false;
  }
  return true;
}
