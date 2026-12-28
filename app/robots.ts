import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: ['/admin', '/order/', '/download/', '/api/', '/cart', '/checkout'] }, sitemap: `${(process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')}/sitemap.xml` };
}
