import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pictureUrl, remote } from '@/lib/media';

const picture = (b: ArrayBuffer | Uint8Array<ArrayBuffer>) => new Response(b, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' } });

/** Pictures added in the admin panel. They are always re-saved as WebP on upload. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{24}\.webp$/.test(name)) return new Response('Not found', { status: 404 });
  try {
    if (remote) {
      const r = await fetch(pictureUrl(name), { signal: AbortSignal.timeout(10_000) });
      if (r.status === 404) return new Response('Not found', { status: 404 });
      if (!r.ok) throw new Error();
      return picture(await r.arrayBuffer());
    }
    return picture(new Uint8Array(await readFile(path.join(process.cwd(), 'storage', 'uploads', name))));
  } catch {
    // Not kept by browsers, so a picture comes back once the upload server does
    return new Response('Not found', { status: remote ? 502 : 404, headers: { 'Cache-Control': 'no-store' } });
  }
}
