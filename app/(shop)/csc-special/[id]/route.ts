import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { row, run } from '@/lib/db';
import { imageOk } from '@/lib/files';
import { pictureUrl, remote } from '@/lib/media';

/** Gives the picture as a JPG, which every phone, printer and design program opens. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = /^\d{1,9}$/.test(id) ? await row<{ title: string; image: string }>('SELECT title, image FROM specials WHERE id=? AND is_active=1', [Number(id)]) : null;
  if (!p?.image || !imageOk(p.image)) return new Response('This picture is no longer available.', { status: 404 });
  const name = p.image.split('/').pop()!;
  let jpg: Buffer;
  try {
    const up = p.image.startsWith('/uploads/');
    let src: Buffer;
    if (up && remote) {
      const r = await fetch(pictureUrl(name), { signal: AbortSignal.timeout(15_000) });
      if (!r.ok) throw new Error(`Upload server answered ${r.status}`);
      src = Buffer.from(await r.arrayBuffer());
    } else src = await readFile(up ? path.join(process.cwd(), 'storage', 'uploads', name) : path.join(process.cwd(), 'public', 'img', 'csc', name));
    jpg = await sharp(src).flatten({ background: '#fff' }).jpeg({ quality: 92 }).toBuffer();
  } catch (x) {
    console.error(x);
    return new Response('The picture could not be opened. Please try again in a minute.', { status: 502 });
  }
  await run('UPDATE specials SET downloads=downloads+1 WHERE id=?', [Number(id)]);
  const file = p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'picture';
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg', 'Content-Disposition': `attachment; filename="${file}.jpg"`, 'Cache-Control': 'no-store' } });
}
