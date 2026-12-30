export const PILOT_DOMAIN = 'globalstatus.app';
export const STAGING_HOST = 'globalstatus-cms-stage.fly.dev';

export const DOMAINS = [
  'globalstatus.app',
  'noglobe.app',
  'quietearth.app',
  'sdr-mesh.app',
  'globalsims.app',
  'globalhistory.app',
  'globalbiblehistory.app',
  'globalwarhistory.app',
  'globalbigfootsightings.app',
];

const STAGING_HOSTS = new Set([STAGING_HOST, 'localhost', '127.0.0.1']);

export function hostName(hostHeader) {
  return String(hostHeader || '').split(':')[0].trim().toLowerCase().replace(/^www\./, '');
}

export function domainFromHost(hostHeader) {
  const host = hostName(hostHeader);
  return DOMAINS.includes(host) ? host : null;
}

export function isStagingHost(hostHeader) {
  return STAGING_HOSTS.has(hostName(hostHeader));
}

export function resolveDomain({ host, pathname, searchParams }) {
  const preview = String(searchParams.get('brand_preview') || '').toLowerCase();
  if (preview && isStagingHost(host) && DOMAINS.includes(preview)) return preview;
  const qDomain = String(searchParams.get('domain') || '').toLowerCase();
  if (DOMAINS.includes(qDomain)) return qDomain;
  const m = String(pathname || '').match(/^\/wiki\/domain\/([a-z0-9.-]+)$/);
  if (m && DOMAINS.includes(m[1])) return m[1];
  return PILOT_DOMAIN;
}

export function isWikiPath(pathname) {
  const path = String(pathname || '');
  if (path === '/wiki/domain' || /^\/wiki\/domain\/(?!globalstatus\.app$).+/.test(path)) return false;
  const article = /^\/wiki\/[a-z0-9][a-z0-9-]{0,160}$/.test(path) && path !== '/wiki/domain';
  const listing = path === '/wiki' || path === '/wiki/' || path === '/wiki/domain/globalstatus.app';
  return listing || article;
}

export function isPilotRequest({ host, pathname, searchParams }) {
  if (!isStagingHost(host)) return false;
  if (!isWikiPath(pathname)) return false;
  const preview = String(searchParams.get('brand_preview') || '').toLowerCase();
  if (preview && preview !== PILOT_DOMAIN) return false;
  const path = String(pathname || '');
  if ((path === '/wiki' || path === '/wiki/') && !preview) return false;
  return true;
}

export function hasSessionCookie(cookieHeader) {
  return /(?:^|;\s*)S?SESS[0-9a-f]+=/i.test(String(cookieHeader || ''));
}

export function killSwitchOn(env = process.env, exists = (p) => false) {
  if (String(env.GS_WIKI_ASTRO || '') !== '1') return true;
  if (exists('/data/wiki-front.off') || exists('./wiki-front.off')) return true;
  return false;
}
