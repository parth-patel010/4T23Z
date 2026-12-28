import 'server-only';
import { randomBytes } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import sharp from 'sharp';

export const MAX_IMAGE = 15 * 1024 * 1024;
export const MAX_FILE = 500 * 1024 * 1024;
const dir = (d: 'uploads' | 'files') => path.join(process.cwd(), 'storage', d);
export class TooBig extends Error {}

export const imageOk = (p: string) => p === '' || /^\/uploads\/[a-f0-9]{24}\.webp$/.test(p) || /^\/img\/(?:[\w-]+\/)?[\w-]+\.(?:webp|png|jpg)$/.test(p);
export const fileOk = (p: string) => p === '' || /^[a-f0-9]{32}$/.test(p);

const limit = (max: number) => {
  let n = 0;
  return new Transform({ transform(chunk: Buffer, _, next) { n += chunk.length; if (n > max) next(new TooBig()); else next(null, chunk); } });
};
/** Decoding and saving again removes anything hidden in the picture, and its location data. */
export async function saveImage(body: ReadableStream): Promise<string> {
  const parts: Buffer[] = [];
  for await (const c of Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]).pipe(limit(MAX_IMAGE))) parts.push(c as Buffer);
  const name = randomBytes(12).toString('hex') + '.webp';
  await mkdir(dir('uploads'), { recursive: true });
  await sharp(Buffer.concat(parts), { limitInputPixels: 60_000_000 }).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toFile(path.join(dir('uploads'), name));
  return '/uploads/' + name;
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
  if (/^\/uploads\/[a-f0-9]{24}\.webp$/.test(p)) await unlink(path.join(dir('uploads'), p.slice(9))).catch(() => {});
  else if (/^[a-f0-9]{32}$/.test(p)) await unlink(path.join(dir('files'), p)).catch(() => {});
}
