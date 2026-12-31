import 'server-only';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import sharp from 'sharp';
import { readPicture } from './files';
import { hasFile, remote, signedUrl } from './media';

type File = { file_path: string; file_name: string; file_link?: string };
/** Sends a private file, or null when there is none. The caller decides who may have it. `done` counts the download. */
export async function sendFile(f: File, done?: () => Promise<unknown>): Promise<Response | null> {
  if (/^[a-f0-9]{32}$/.test(f.file_path)) {
    if (remote) {
      if (await hasFile(f.file_path)) {
        await done?.();
        // Works for 10 minutes. Each click makes a new link.
        return new Response(null, { status: 302, headers: { Location: signedUrl('GET', `/f/${f.file_path}`, 600, f.file_name || 'download'), 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
      }
    } else {
      const file = path.join(process.cwd(), 'storage', 'files', f.file_path);
      const info = await stat(file).catch(() => null);
      if (info) {
        await done?.();
        const plain = f.file_name.replace(/[^A-Za-z0-9._ -]/g, '_') || 'download';
        return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
          headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(info.size), 'Content-Disposition': `attachment; filename="${plain}"; filename*=UTF-8''${encodeURIComponent(f.file_name || 'download')}`, 'Cache-Control': 'private, no-store' },
        });
      }
    }
  }
  if (f.file_link && /^https?:\/\//i.test(f.file_link)) { await done?.(); return new Response(null, { status: 302, headers: { Location: f.file_link, 'Cache-Control': 'private, no-store' } }); }
  return null;
}
/** Gives a picture as a JPG, which every phone, printer and design program opens. */
export async function sendPicture(image: string, title: string, done?: () => Promise<unknown>): Promise<Response> {
  let jpg: Buffer;
  try { jpg = await sharp(await readPicture(image)).flatten({ background: '#fff' }).jpeg({ quality: 92 }).toBuffer(); }
  catch (x) { console.error(x); return new Response('The picture could not be opened. Please try again in a minute.', { status: 502 }); }
  await done?.();
  const file = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'picture';
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg', 'Content-Disposition': `attachment; filename="${file}.jpg"`, 'Cache-Control': 'private, no-store' } });
}
