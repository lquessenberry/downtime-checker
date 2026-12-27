export const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'x-robots-tag': 'noindex',
};

export function withSecurityHeaders(headers = {}) {
  return { ...headers, ...SECURITY_HEADERS };
}
