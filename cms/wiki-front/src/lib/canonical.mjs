const TRACKING = /^(utm_[a-z0-9_]+|fbclid|gclid|gbraid|wbraid|mc_cid|mc_eid|igshid|si|_hsenc|_hsmi|mkt_tok)$/i;

export function canonicalPath(pathname, searchParams) {
  const url = new URL(pathname + (searchParams ? `?${searchParams}` : ''), 'https://globalstatus.app');
  const keep = new URLSearchParams();
  for (const [key, value] of url.searchParams.entries()) {
    if (TRACKING.test(key)) continue;
    if (key === 'brand_preview' || key === 'type' || key === 'q' || key === 'domain') {
      keep.set(key, value);
    }
  }
  const qs = keep.toString();
  const path = url.pathname.replace(/\/+$/, '') || '/';
  return path + (qs ? `?${qs}` : '');
}

export function canonicalUrl(origin, pathname, searchParams) {
  const path = canonicalPath(pathname, searchParams);
  return origin.replace(/\/+$/, '') + path;
}

export function stripTrackingSearch(search) {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const key of [...params.keys()]) {
    if (TRACKING.test(key)) params.delete(key);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
