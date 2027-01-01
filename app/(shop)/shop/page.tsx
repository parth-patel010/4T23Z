import type { Metadata } from 'next';
import { PageShell } from '@/components/bits';
import { ShopBrowser } from '@/components/ShopBrowser';
import { getCategories, getShop } from '@/lib/data';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [sp, cats] = await Promise.all([searchParams, getCategories()]);
  const cat = cats.find((c) => c.slug === sp.cat), q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 60) : '';
  return { title: q ? `Results for “${q}”` : (cat?.name ?? 'Shop'), description: cat?.tagline, robots: q ? { index: false } : undefined };
}
export default async function Shop() {
  const [cats, items] = await Promise.all([getCategories(), getShop()]);
  return <PageShell><ShopBrowser cats={cats} items={items} /></PageShell>;
}
