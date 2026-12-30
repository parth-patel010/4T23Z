import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { count, row, run } from './db';
import { SITE_URL } from './site';
import type { Order } from './types';

/** Online payment by Cashfree. The two keys live only in the server's settings, never in the code or the database. */
const id = process.env.CASHFREE_APP_ID?.trim() ?? '';
const secret = process.env.CASHFREE_SECRET_KEY?.trim() ?? '';
export const gateway = !!(id && secret);
/** Test keys say so in their name, so the mode can never be set wrongly by hand. */
export const mode: 'sandbox' | 'production' = /_test_/.test(secret) || /^TEST/.test(id) ? 'sandbox' : 'production';
const API = mode === 'sandbox' ? 'https://sandbox.cashfree.com/pg' : 'https://api.cashfree.com/pg';

type CfOrder = { order_id: string; order_status: string; order_amount: number; order_currency: string; payment_session_id?: string };
const paise = (n: number) => Math.round(Number(n) * 100);

async function call(path: string, body?: object): Promise<{ status: number; data: CfOrder & { code?: string } }> {
  const r = await fetch(API + path, {
    method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(9000), body: body && JSON.stringify(body),
    headers: { 'x-client-id': id, 'x-client-secret': secret, 'x-api-version': '2025-01-01', Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}
async function find(cfId: string): Promise<CfOrder | null> {
  const { status, data } = await call(`/orders/${encodeURIComponent(cfId)}`);
  if (status === 404) return null;
  if (status !== 200) throw new Error(`Cashfree get order: ${status} ${data.code ?? ''}`);
  return data;
}
async function create(o: Order, cfId: string): Promise<CfOrder> {
  const { status, data } = await call('/orders', {
    order_id: cfId, order_amount: Number(o.total.toFixed(2)), order_currency: 'INR', order_note: `Order ${o.order_no}`,
    customer_details: {
      customer_id: `m_${o.mobile}`, customer_phone: o.mobile,
      ...(/^[A-Za-z][A-Za-z .'-]{2,}$/.test(o.name) && { customer_name: o.name }), ...(o.email && { customer_email: o.email }),
    },
    order_meta: { return_url: `${SITE_URL}/order/${o.token}?online=1`, ...(SITE_URL.startsWith('https://') && { notify_url: `${SITE_URL}/api/cashfree` }) },
  });
  if (status === 200) return data;
  // Two taps at the same moment ask for the same number: use the one that was made first
  const made = status === 409 ? await find(cfId) : null;
  if (made) return made;
  throw new Error(`Cashfree create order: ${status} ${data.code ?? ''}`);
}

/** Marks an order paid, but only when Cashfree itself says this exact amount was received for it. */
async function settle(o: Order, cf: CfOrder): Promise<boolean> {
  if (cf.order_status !== 'PAID' || !cf.order_id.startsWith(`${o.order_no}_`)) return false;
  if (cf.order_currency !== 'INR' || paise(cf.order_amount) !== paise(o.total)) { console.error(`Cashfree amount does not match order ${o.order_no}`); return false; }
  const physical = await count("SELECT COUNT(*) FROM order_items WHERE order_id=? AND kind='physical'", [o.id]);
  // A cancelled order stays cancelled, but the payment is still recorded so the shop can refund it
  await run("UPDATE orders SET payment_status='paid', paid_by='online', gateway_id=?, paid_at=NOW(), status=IF(status='new', ?, status) WHERE id=? AND payment_status<>'paid'", [cf.order_id, physical ? 'processing' : 'completed', o.id]);
  return true;
}

/** Gives the browser a payment page for this order. An open one is used again, so nobody can pay twice by opening two. */
export async function startOnline(o: Order): Promise<{ paid?: boolean; session?: string }> {
  let n = Number(o.gateway_id.split('_')[1]) || 0;
  let cf = n ? await find(o.gateway_id) : null;
  for (let i = 0; i < 4; i++) {
    if (cf) {
      if (cf.order_status === 'PAID') return { paid: await settle(o, cf) };
      if (cf.order_status === 'ACTIVE' && cf.payment_session_id && paise(cf.order_amount) === paise(o.total)) {
        await run("UPDATE orders SET gateway_id=? WHERE id=? AND payment_status<>'paid'", [cf.order_id, o.id]);
        return { session: cf.payment_session_id };
      }
      n++; // it expired: ask for a new one
    } else n ||= 1;
    cf = await create(o, `${o.order_no}_${n}`);
  }
  throw new Error('Cashfree gave no open payment page');
}

/** Asks Cashfree about an unpaid order. True when it is now paid. Never throws: the page must open even if Cashfree is down. */
export async function checkOnline(o: Order, cfId = o.gateway_id): Promise<boolean> {
  if (!gateway || !cfId || o.payment_status === 'paid') return false;
  try {
    const cf = await find(cfId);
    return !!cf && (await settle(o, cf));
  } catch (x) { console.error(x instanceof Error ? x.message : x); return false; }
}

/** Cashfree also tells us directly, so a payment counts even when the customer closes the browser. Returns the HTTP status. */
export async function notified(raw: string, stamp: string, signature: string): Promise<number> {
  if (!gateway) return 404;
  const want = Buffer.from(createHmac('sha256', secret).update(stamp + raw).digest('base64')), got = Buffer.from(signature);
  if (!stamp || want.length !== got.length || !timingSafeEqual(want, got)) return 401;
  let cfId = '';
  try { cfId = String((JSON.parse(raw) as { data?: { order?: { order_id?: string } } }).data?.order?.order_id ?? ''); } catch { return 400; }
  const no = /^(GO\d{6}-[A-Z0-9]{5})_\d{1,3}$/.exec(cfId)?.[1];
  const o = no ? await row<Order>('SELECT * FROM orders WHERE order_no=?', [no]) : null;
  if (!o || o.payment_status === 'paid') return 200; // test messages, other shops on the same account, repeats
  const cf = await find(cfId);
  if (cf) await settle(o, cf);
  return 200;
}
