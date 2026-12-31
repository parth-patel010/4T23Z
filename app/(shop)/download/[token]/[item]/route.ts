import { row, run } from '@/lib/db';
import { sendFile, sendPicture } from '@/lib/download';

/** Paid files. The location is private; only the order's own token opens it, and only after payment. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string; item: string }> }) {
  const { token, item } = await params;
  const no = () => new Response('This download is not available.', { status: 404 });
  if (!/^[a-f0-9]{32}$/.test(token) || !/^\d{1,9}$/.test(item)) return no();
  const f = await row<{ id: number; file_path: string; file_name: string; file_link: string; title: string | null; picture: string | null }>(
    "SELECT i.id, p.file_path, p.file_name, p.file_link, s.title, s.image AS picture FROM order_items i JOIN orders o ON o.id=i.order_id JOIN products p ON p.id=i.product_id LEFT JOIN specials s ON s.id=p.special_id WHERE o.token=? AND i.id=? AND i.kind='digital' AND o.payment_status='paid' AND o.status<>'cancelled'",
    [token, Number(item)],
  );
  if (!f) return no();
  const done = () => run('UPDATE order_items SET downloads=downloads+1 WHERE id=?', [f.id]);
  // A CSC Special picture without its own file is sent as a full-size JPG
  return (await sendFile(f, done)) ?? (f.picture ? sendPicture(f.picture, f.title!, done) : no());
}
