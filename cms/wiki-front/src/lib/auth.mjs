import crypto from 'node:crypto';

export function configuredSecret(env = process.env) {
  return String(env.GS_WIKI_FRONT_SECRET || '');
}

export function secretsMatch(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (!expected || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function requestSecret(req) {
  return String(req.headers['x-gs-wiki-front-secret'] || '');
}

export function authorizeInternal(req, env = process.env) {
  const expected = configuredSecret(env);
  if (!expected) {
    return false;
  }
  return secretsMatch(requestSecret(req), expected);
}
