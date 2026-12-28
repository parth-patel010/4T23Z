import 'server-only';
import { createHmac } from 'node:crypto';

/** The upload server in media-server/. When it is not set, uploads are kept in storage/ next to the site. */
const base = (process.env.MEDIA_URL ?? '').trim().replace(/\/$/, '');
const key = (process.env.MEDIA_KEY ?? '').trim();
export const remote = !!(base && key);
/** Vercel deletes files after each request, so saving there would lose them. */
export const noStorage = !remote && !!process.env.VERCEL;

export const pictureUrl = (name: string) => `${base}/p/${name}`;
/** A link that allows one action on one file, for a limited time. */
export function signedUrl(method: 'GET' | 'PUT' | 'DELETE', where: string, seconds: number, name = ''): string {
  const exp = String(Math.floor(Date.now() / 1000) + seconds);
  const sig = createHmac('sha256', key).update([method, where, exp, name].join('\n')).digest('hex');
  return `${base}${where}?${new URLSearchParams({ exp, sig, ...(name && { name }) })}`;
}
export async function putPicture(name: string, data: Buffer): Promise<void> {
  const r = await fetch(signedUrl('PUT', `/p/${name}`, 120), { method: 'PUT', body: new Uint8Array(data), signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`Upload server answered ${r.status}`);
}
export async function removeRemote(where: string): Promise<void> {
  await fetch(signedUrl('DELETE', where, 120), { method: 'DELETE', signal: AbortSignal.timeout(8_000) }).catch((x) => console.error('Could not remove an old upload', x));
}
export async function hasFile(id: string): Promise<boolean> {
  return fetch(signedUrl('GET', `/f/${id}`, 120), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8_000) }).then((r) => r.ok, () => false);
}
