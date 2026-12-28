import type { NextRequest } from 'next/server';
import { getCards } from '@/lib/data';

export async function GET(req: NextRequest) {
  const ids = [...new Set((req.nextUrl.searchParams.get('ids') ?? '').split(',').filter((x) => /^\d{1,9}$/.test(x)).map(Number))].slice(0, 60);
  return Response.json(await getCards(ids), { headers: { 'Cache-Control': 'no-store' } });
}
