// The 9 dev sites and the guard that keeps this suite on dev.* hosts only.
export const SITES = [
  'globalstatus',
  'noglobe',
  'quietearth',
  'globalhistory',
  'globalbiblehistory',
  'globalwarhistory',
  'globalbigfootsightings',
  'globalsims',
  'sdr-mesh',
];

export function baseUrl(site) {
  const override = process.env.GS_DEV_BASE_URL;
  const url = new URL(override || `https://dev.${site}.app`);
  assertDevHost(url);
  if (override && url.hostname !== `dev.${site}.app`) {
    throw new Error(`GS_DEV_BASE_URL ${url.hostname} does not match dev.${site}.app`);
  }
  return url.origin;
}

export function assertDevHost(url) {
  const u = typeof url === 'string' ? new URL(url) : url;
  const ok = u.protocol === 'https:' && /^dev\.(globalstatus|noglobe|quietearth|globalhistory|globalbiblehistory|globalwarhistory|globalbigfootsightings|globalsims|sdr-mesh)\.app$/.test(u.hostname);
  if (!ok) {
    throw new Error(`Refusing to run against ${u.origin}: this suite only runs on the dev.<domain> hosts (never stage or production).`);
  }
}

export function credentials() {
  const user = process.env.GS_DEV_TEST_USER || 'test';
  const password = process.env.GS_DEV_TEST_PASSWORD;
  if (!password) {
    throw new Error('Set GS_DEV_TEST_PASSWORD (and optionally GS_DEV_TEST_USER) in the environment. The password is never stored in the repo.');
  }
  return { user, password };
}
