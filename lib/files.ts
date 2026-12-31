import 'server-only';
import { randomBytes } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import sharp from 'sharp';
import { pictureUrl, putPicture, remote, removeRemote } from './media';
import { WATERMARK } from './watermark';

export const MAX_IMAGE = 15 * 1024 * 1024;
export const MAX_FILE = 500 * 1024 * 1024;
const dir = (d: 'uploads' | 'files') => path.join(process.cwd(), 'storage', d);
export class TooBig extends Error {}
export class BadPicture extends Error {}

export const imageOk = (p: string) => p === '' || /^\/uploads\/[a-f0-9]{24}\.webp$/.test(p) || /^\/img\/(?:[\w-]+\/)?[\w-]+\.(?:webp|png|jpg)$/.test(p);
export const fileOk = (p: string) => p === '' || /^[a-f0-9]{32}$/.test(p);

const limit = (max: number) => {
  let n = 0;
  return new Transform({ transform(chunk: Buffer, _, next) { n += chunk.length; if (n > max) next(new TooBig()); else next(null, chunk); } });
};
/** Decoding and saving again removes anything hidden in the picture, and its location data. */
export async function saveImage(body: ReadableStream, side = 1600): Promise<string> {
  const parts: Buffer[] = [];
  for await (const c of Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]).pipe(limit(MAX_IMAGE))) parts.push(c as Buffer);
  const pic = await sharp(Buffer.concat(parts), { limitInputPixels: 60_000_000 }).rotate().resize(side, side, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer().catch(() => { throw new BadPicture(); });
  return keepPicture(pic);
}
async function keepPicture(pic: Buffer): Promise<string> {
  const name = randomBytes(12).toString('hex') + '.webp';
  if (remote) await putPicture(name, pic);
  else { await mkdir(dir('uploads'), { recursive: true }); await writeFile(path.join(dir('uploads'), name), pic); }
  return '/uploads/' + name;
}
/** The bytes of an uploaded picture, or of one that came with the site. */
export async function readPicture(p: string): Promise<Buffer> {
  const name = path.basename(p);
  if (!p.startsWith('/uploads/')) return readFile(path.join(process.cwd(), 'public', 'img', 'csc', name));
  if (!remote) return readFile(path.join(dir('uploads'), name));
  const r = await fetch(pictureUrl(name), { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Upload server answered ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
/** What visitors see of a paid picture: small, with the shop name across it. */
export async function savePreview(p: string): Promise<string> {
  const { data, info } = await sharp(await readPicture(p)).flatten({ background: '#fff' }).resize(900, 900, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  const mark = await sharp(Buffer.from(WATERMARK, 'base64')).resize(Math.min(300, info.width), Math.min(200, info.height), { fit: 'inside' }).png().toBuffer();
  return keepPicture(await sharp(data).composite([{ input: mark, tile: true }]).webp({ quality: 76 }).toBuffer());
}
export async function saveFile(body: ReadableStream): Promise<string> {
  const name = randomBytes(16).toString('hex');
  await mkdir(dir('files'), { recursive: true });
  const to = path.join(dir('files'), name);
  try { await pipeline(Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]), limit(MAX_FILE), createWriteStream(to, { flags: 'wx', mode: 0o600 })); }
  catch (x) { await unlink(to).catch(() => {}); throw x; }
  return name;
}
export async function removeStored(p: string): Promise<void> {
  const pic = /^\/uploads\/[a-f0-9]{24}\.webp$/.test(p);
  if (!pic && !/^[a-f0-9]{32}$/.test(p)) return;
  if (remote) await removeRemote(pic ? `/p/${p.slice(9)}` : `/f/${p}`);
  else if (pic) await unlink(path.join(dir('uploads'), p.slice(9))).catch(() => {});
  else await unlink(path.join(dir('files'), p)).catch(() => {});
}
