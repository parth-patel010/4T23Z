import { currentAdmin } from '@/lib/auth';
import { MAX_FILE, MAX_IMAGE, saveFile, saveImage, TooBig } from '@/lib/files';

export async function POST(req: Request) {
  const fail = (error: string, status: number) => Response.json({ error }, { status });
  // Sign-in first, then make sure the request comes from our own pages
  if (!(await currentAdmin())) return fail('Please sign in again.', 401);
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return fail('This upload was blocked.', 403);
  const image = new URL(req.url).searchParams.get('kind') === 'image';
  const max = image ? MAX_IMAGE : MAX_FILE;
  const big = `This file is too big. The limit is ${max / 1048576} MB.`;
  if (!req.body) return fail('The file is empty.', 400);
  if (Number(req.headers.get('content-length') ?? 0) > max) return fail(big, 413);
  try {
    return Response.json({ path: image ? await saveImage(req.body) : await saveFile(req.body) });
  } catch (x) {
    if (x instanceof TooBig) return fail(big, 413);
    if (image) return fail('This picture could not be read. Use JPG, PNG or WebP.', 400);
    console.error(x);
    return fail('The file could not be saved. Check the free space on the server.', 500);
  }
}
