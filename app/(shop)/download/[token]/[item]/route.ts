import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { row, run } from '@/lib/db';
import { hasFile, remote, signedUrl } from '@/lib/media';

/** Paid files. The location is private; only the order's own token opens it, and only after payment. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string; item: string }> }) {
  const { token, item } = await params;
  const no = () => new Response('This download is not available.', { status: 404 });
  if (!/^[a-f0-9]{32}$/.test(token) || !/^\d{1,9}$/.test(item)) return no();
  const f = await row<{ id: number; file_path: string; file_name: string; file_link: string }>(
    "SELECT i.id, p.file_path, p.file_name, p.file_link FROM order_items i JOIN orders o ON o.id=i.order_id JOIN products p ON p.id=i.product_id WHERE o.token=? AND i.id=? AND i.kind='digital' AND o.payment_status='paid' AND o.status<>'cancelled'",
    [token, Number(item)],
  );
  if (!f) return no();
  const done = () => run('UPDATE order_items SET downloads=downloads+1 WHERE id=?', [f.id]);
  const stored = /^[a-f0-9]{32}$/.test(f.file_path);
  if (remote && stored && (await hasFile(f.file_path))) {
    await done();
    // Works for 10 minutes. The order page makes a new link each time.
    return new Response(null, { status: 302, headers: { Location: signedUrl('GET', `/f/${f.file_path}`, 600, f.file_name || 'download'), 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
  }
  if (!remote && stored) {
    const file = path.join(process.cwd(), 'storage', 'files', f.file_path);
    const info = await stat(file).catch(() => null);
    if (info) {
      await done();
      const plain = f.file_name.replace(/[^A-Za-z0-9._ -]/g, '_') || 'download';
      return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
        headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(info.size), 'Content-Disposition': `attachment; filename="${plain}"; filename*=UTF-8''${encodeURIComponent(f.file_name)}`, 'Cache-Control': 'private, no-store' },
      });
    }
  }
  if (/^https?:\/\//i.test(f.file_link)) { await done(); return Response.redirect(f.file_link, 302); }
  return no();
}
