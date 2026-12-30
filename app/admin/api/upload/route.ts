import { randomBytes } from 'node:crypto';
import { currentAdmin } from '@/lib/auth';
import { BadPicture, MAX_FILE, MAX_IMAGE, saveFile, saveImage, TooBig } from '@/lib/files';
import { noStorage, remote, signedUrl } from '@/lib/media';

export async function POST(req: Request) {
  const fail = (error: string, status: number) => Response.json({ error }, { status });
  // Sign-in first, then make sure the request comes from our own pages
  if (!(await currentAdmin())) return fail('Please sign in again.', 401);
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return fail('This upload was blocked.', 403);
  const q = new URL(req.url).searchParams;
  const image = q.get('kind') === 'image';
  if (noStorage) return fail('Uploads are not connected yet. Add MEDIA_URL and MEDIA_KEY to the website settings.', 503);
  // Product files can be large, so the browser sends them straight to the upload server with a signed link
  if (!image && q.has('where')) {
    if (!remote) return Response.json({});
    const path = randomBytes(16).toString('hex');
    return Response.json({ path, url: signedUrl('PUT', `/f/${path}`, 600) });
  }
  const max = image ? MAX_IMAGE : MAX_FILE;
  const big = `This file is too big. The limit is ${max / 1048576} MB.`;
  if (!req.body) return fail('The file is empty.', 400);
  if (Number(req.headers.get('content-length') ?? 0) > max) return fail(big, 413);
  try {
    return Response.json({ path: image ? await saveImage(req.body, q.has('large') ? 2800 : 1600) : await saveFile(req.body) });
  } catch (x) {
    if (x instanceof TooBig) return fail(big, 413);
    if (x instanceof BadPicture) return fail('This picture could not be read. Use JPG, PNG or WebP.', 400);
    console.error(x);
    return fail(remote ? 'The upload server did not answer. Try again in a minute.' : 'The file could not be saved. Check the free space on the server.', 500);
  }
}
