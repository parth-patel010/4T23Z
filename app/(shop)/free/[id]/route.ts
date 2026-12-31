import { SHOWN } from '@/lib/data';
import { row } from '@/lib/db';
import { sendFile } from '@/lib/download';

/** Shop products with the price "Free". Anything with a price is sent only by a paid order. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = /^\d{1,9}$/.test(id) ? await row<{ file_path: string; file_name: string; file_link: string }>(`SELECT file_path, file_name, file_link FROM products WHERE id=? AND ${SHOWN} AND kind='digital' AND price=0`, [Number(id)]) : null;
  return (p && (await sendFile(p))) ?? new Response('This download is not available right now. Please message us on WhatsApp.', { status: 404 });
}
