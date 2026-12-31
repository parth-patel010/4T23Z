import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ['mysql2', 'sharp'],
  // These read the sample pictures themselves
  outputFileTracingIncludes: Object.fromEntries(['/csc-special/[id]', '/download/[token]/[item]', '/admin/[entity]/[id]'].map((r) => [r, ['./public/img/csc/*']])),
  images: { minimumCacheTTL: 2678400 },
  experimental: { staleTimes: { dynamic: 30 } },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      { source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
};

export default config;
