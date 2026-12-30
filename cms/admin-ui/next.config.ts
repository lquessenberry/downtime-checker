import type { NextConfig } from 'next';

// Static export only: the CMS serves the files from web/admin-ui/ (FrankenPHP),
// so there is no Node server in production and no new Fly app.
const nextConfig: NextConfig = {
  output: 'export',
  basePath: '/admin-ui',
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
