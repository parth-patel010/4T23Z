import type { MetadataRoute } from 'next';
import { getPages } from '@/lib/data';
import { rows } from '@/lib/db';
import { TOOLS } from '@/lib/shared';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const pages = await getPages();
  const products = await rows<{ slug: string }>('SELECT slug FROM products WHERE is_active=1');
  return ['', '/shop', '/services', '/book', '/tools', '/contact', ...Object.keys(TOOLS).map((t) => `/tools/${t}`), ...products.map((p) => `/product/${p.slug}`), ...pages.map((p) => `/page/${p.slug}`)].map((u) => ({ url: base + u }));
}
