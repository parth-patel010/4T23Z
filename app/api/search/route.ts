import type { NextRequest } from 'next/server';
import { quickSearch } from '@/lib/data';
import { isFree, money } from '@/lib/shared';

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 60);
  if (q.length < 2) return Response.json([]);
  const { products, services } = await quickSearch(q);
  return Response.json([
    ...products.map((p) => ({ name: p.name, note: isFree(p) ? 'Free' : money(p.price), img: p.image || '/img/mark.png', url: `/product/${p.slug}` })),
    ...services.map((s) => ({ name: s.name, note: 'Service', img: `/img/services/${s.type}.webp`, url: `/book?service=${s.slug}` })),
  ]);
}
