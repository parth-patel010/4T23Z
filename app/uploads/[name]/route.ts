import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** Pictures added in the admin panel. They are always re-saved as WebP on upload. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-f0-9]{24}\.webp$/.test(name)) return new Response('Not found', { status: 404 });
  try {
    const f = await readFile(path.join(process.cwd(), 'storage', 'uploads', name));
    return new Response(new Uint8Array(f), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
