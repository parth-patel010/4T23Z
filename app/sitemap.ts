import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { getPages, SHOWN } from '@/lib/data';
import { rows } from '@/lib/db';
import { TOOLS } from '@/lib/shared';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL.replace(/\/$/, '');
  const pages = await getPages();
  const products = await rows<{ slug: string }>(`SELECT slug FROM products WHERE ${SHOWN} AND special_id IS NULL`);
  return ['', '/shop', '/services', '/book', '/tools', '/csc-special', '/contact', ...Object.keys(TOOLS).map((t) => `/tools/${t}`), ...products.map((p) => `/product/${p.slug}`), ...pages.map((p) => `/page/${p.slug}`)].map((u) => ({ url: base + u }));
}
