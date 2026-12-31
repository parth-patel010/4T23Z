import { row, run } from '@/lib/db';
import { sendFile, sendPicture } from '@/lib/download';
import { imageOk } from '@/lib/files';

/** Free downloads only. Paid pictures are sent by the order page after payment. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = /^\d{1,9}$/.test(id) ? await row<{ title: string; image: string; price: number; file_path: string; file_name: string }>('SELECT title, image, price, file_path, file_name FROM specials WHERE id=? AND is_active=1', [Number(id)]) : null;
  if (!p?.image || !imageOk(p.image)) return new Response('This picture is no longer available.', { status: 404 });
  if (p.price > 0) return new Response(null, { status: 303, headers: { Location: `/csc-special#p${id}`, 'Cache-Control': 'no-store' } });
  const done = () => run('UPDATE specials SET downloads=downloads+1 WHERE id=?', [Number(id)]);
  return (await sendFile(p, done)) ?? sendPicture(p.image, p.title, done);
}
