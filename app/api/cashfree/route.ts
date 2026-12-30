import { notified } from '@/lib/cashfree';

/** Cashfree sends a signed message here after each payment. Anything but 200 makes it try again later. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 100_000) return new Response(null, { status: 413 });
  try {
    return new Response(null, { status: await notified(raw, req.headers.get('x-webhook-timestamp') ?? '', req.headers.get('x-webhook-signature') ?? '') });
  } catch (x) {
    console.error(x instanceof Error ? x.message : x);
    return new Response(null, { status: 500 });
  }
}
