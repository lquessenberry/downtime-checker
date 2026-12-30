import { isStagingHost } from './domain.mjs';

export const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
};

export function robotsTag(hostHeader = '', privatePage = false) {
  if (privatePage || isStagingHost(hostHeader) || process.env.GS_PUBLIC_INDEX !== '1') {
    return 'noindex';
  }
  return 'index, follow';
}

export function withSecurityHeaders(headers = {}, hostHeader = '', privatePage = false) {
  return {
    ...headers,
    ...SECURITY_HEADERS,
    'x-robots-tag': headers['x-robots-tag'] || robotsTag(hostHeader, privatePage),
  };
}
