import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ['mysql2', 'sharp'],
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
      // Order links contain a private token, so never pass them on to other sites
      { source: '/order/:path*', headers: [{ key: 'Referrer-Policy', value: 'same-origin' }] },
      { source: '/img/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
};

export default config;
