import { row, run } from '@/lib/db';
import { LIVE } from '@/lib/data';
import { throttle } from '@/lib/server';

/** An open page reports here so the home page can show how many people are really online. */
export async function POST(req: Request) {
  const id = (await req.text()).slice(0, 40);
  const bot = /bot|crawl|spider|lighthouse/i.test(req.headers.get('user-agent') ?? '');
  if (/^[a-f0-9]{32}$/.test(id) && !bot && !(await run('UPDATE visits SET seen_at=NOW() WHERE id=?', [id])).affectedRows && (await throttle('visit', 60, 60)))
    await run('INSERT INTO visits (id, seen_at) VALUES (?, NOW()) ON DUPLICATE KEY UPDATE seen_at=NOW()', [id]);
  const n = await row<{ live: number; visits: number }>(`SELECT (${LIVE}) AS live, (SELECT COUNT(*) FROM visits) AS visits`);
  return Response.json({ live: Number(n!.live), visits: Number(n!.visits) }, { headers: { 'Cache-Control': 'no-store' } });
}
