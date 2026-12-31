'use server';
import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { gateway, mode, startOnline } from '@/lib/cashfree';
import { clearMemo, count, insert, row, rows, run, transaction } from '@/lib/db';
import { getOrder, getSettings, SHOWN } from '@/lib/data';
import { makeNo, text, throttle } from '@/lib/server';
import { cleanMobile, deliveryFor, DELIVERY } from '@/lib/shared';
import type { Booking, Card, Result, Service } from '@/lib/types';

class Problem extends Error {}
const BUSY = 'Too many tries from this connection. Please wait a while and try again.';
const MOBILE = 'Enter a 10-digit Indian mobile number.';

export async function placeOrder(f: FormData): Promise<Result & { token?: string; stale?: boolean }> {
  const fields: Record<string, string> = {};
  const [name, email, address] = [text(f, 'name', 80), text(f, 'email', 160), text(f, 'address', 500)];
  const mobile = cleanMobile(text(f, 'mobile', 20));
  let bag: [number, number][] = [];
  try {
    bag = Object.entries(JSON.parse(text(f, 'bag', 4000)) as Record<string, unknown>).map(([id, q]): [number, number] => [Number(id), Number(q)]).filter(([id, q]) => Number.isInteger(id) && Number.isInteger(q) && id > 0 && q > 0 && q < 100).slice(0, 60);
  } catch { /* handled below */ }
  if (!bag.length) return { error: 'Your cart is empty.' };
  if (name.length < 2) fields.name = 'Please enter your name.';
  if (!mobile) fields.mobile = MOBILE;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'This email does not look right.';

  const items = (await rows<Card>(`SELECT id, kind, name, price, stock FROM products WHERE ${SHOWN} AND id IN (${bag.map(() => '?').join(',')})`, bag.map(([id]) => id)))
    .map((p) => ({ ...p, qty: p.kind === 'digital' ? 1 : bag.find(([id]) => id === p.id)![1] }));
  if (items.length !== bag.length) return { error: 'A product in your cart is no longer available. Please check your cart.', stale: true };
  const physical = items.some((i) => i.kind === 'physical');
  if (physical && (address.length < 15 || !/\b\d{6}\b/.test(address))) fields.address = 'Enter the full address with a 6-digit PIN code.';
  if (Object.keys(fields).length) return { fields };

  const s = await getSettings();
  const subtotal = Math.round(items.reduce((t, i) => t + i.price * i.qty, 0) * 100) / 100;
  const delivery = deliveryFor(subtotal, physical, Number(s.delivery_charge) || 0, Number(s.free_delivery_above) || 0);
  const total = subtotal + delivery;
  if (Math.abs(Number(text(f, 'total', 20)) - total) > 0.005) return { error: 'A price changed while you were shopping. Please check the new total and place the order again.', stale: true };
  if (!(await throttle('order', 10, 60))) return { error: BUSY };

  const token = randomBytes(16).toString('hex');
  try {
    await transaction(async (c) => {
      for (const i of items.filter((x) => x.kind === 'physical' && x.stock !== null).sort((a, b) => a.id - b.id)) {
        const r = await run('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?', [i.qty, i.id, i.qty], c);
        if (!r.affectedRows) throw new Problem(`${i.name} does not have enough stock. Please check your cart.`);
      }
      const id = await insert('orders', { order_no: makeNo('GO'), token, name, mobile, email, address: physical ? address : null, subtotal, delivery, total }, c);
      // Nothing to pay: a product was made free while it was in the cart
      if (total === 0) await run("UPDATE orders SET payment_status='paid', paid_at=NOW(), status=? WHERE id=?", [physical ? 'processing' : 'completed', id], c);
      for (const i of items) await insert('order_items', { order_id: id, product_id: i.id, name: i.name, kind: i.kind, price: i.price, qty: i.qty }, c);
    });
  } catch (x) {
    if (x instanceof Problem) return { error: x.message, stale: true };
    throw x;
  }
  if (physical) clearMemo();
  return { ok: true, token };
}

export type Started = Result & { paid?: boolean; session?: string; mode?: typeof mode };
export async function payOnline(token: string): Promise<Started> {
  const o = await getOrder(String(token));
  if (!gateway || !o || o.status === 'cancelled') return { error: 'This order cannot be paid online.' };
  if (o.payment_status === 'paid') return { ok: true, paid: true };
  if (!(await throttle('pay', 30, 60))) return { error: BUSY };
  try {
    const r = await startOnline(o);
    if (r.paid) revalidatePath(`/order/${o.token}`);
    return r.paid || r.session ? { ok: true, ...r, mode } : { error: 'We could not confirm this payment. Please message us with your order number.' };
  } catch (x) {
    console.error(x instanceof Error ? x.message : x);
    return { error: 'The payment page did not open. Please try again in a minute.' };
  }
}

export async function sendUtr(f: FormData): Promise<Result> {
  const o = await getOrder(text(f, 'token', 32));
  const utr = text(f, 'utr', 40).replace(/\s/g, '').toUpperCase();
  if (!o || o.payment_status === 'paid' || o.status === 'cancelled') return { error: 'This order does not need a payment number.' };
  if (!/^[A-Z0-9]{10,35}$/.test(utr)) return { error: 'Enter the UPI transaction number. It is usually 12 digits.' };
  if (!(await throttle('utr', 15, 60))) return { error: BUSY };
  // Only while still unpaid, in case the shop confirms it at this very moment
  await run("UPDATE orders SET utr=?, payment_status='submitted' WHERE id=? AND payment_status<>'paid' AND status<>'cancelled'", [utr, o.id]);
  revalidatePath(`/order/${o.token}`);
  return { ok: true };
}

export type Booked = Result & { no?: string; service?: string; name?: string; mobile?: string };
export async function bookService(f: FormData): Promise<Booked> {
  const s = await row<Service>('SELECT id, name FROM services WHERE slug=? AND is_active=1', [text(f, 'service', 140)]);
  const [name, mobile, d] = [text(f, 'name', 80), cleanMobile(text(f, 'mobile', 20)), text(f, 'delivery', 10)];
  const fields: Record<string, string> = {};
  if (!s) fields.service = 'Please choose a service.';
  if (name.length < 2) fields.name = 'Please enter your name.';
  if (!mobile) fields.mobile = MOBILE;
  if (!s || Object.keys(fields).length) return { fields };
  if (text(f, 'website') || !(await throttle('booking', 8, 60))) return { error: BUSY };
  const no = makeNo('BK');
  await insert('bookings', { booking_no: no, service_id: s.id, service_name: s.name, name, mobile, extra: text(f, 'extra', 160), delivery: Object.hasOwn(DELIVERY, d) ? d : 'pdf', message: text(f, 'message', 1000) });
  return { ok: true, no, service: s.name, name, mobile };
}

export type Tracked = Result & { order?: string; booking?: Omit<Booking, 'message' | 'extra' | 'id'> };
export async function track(f: FormData): Promise<Tracked> {
  const no = text(f, 'no', 20).replace(/\s/g, '').toUpperCase();
  const mobile = cleanMobile(text(f, 'mobile', 20));
  if (!mobile) return { error: MOBILE };
  if (!(await throttle('track', 20, 15))) return { error: BUSY };
  const o = await row<{ token: string }>('SELECT token FROM orders WHERE order_no=? AND mobile=?', [no, mobile]);
  if (o) return { ok: true, order: o.token };
  const booking = await row<Booking>('SELECT booking_no, service_name, name, mobile, delivery, status, note_to_customer, created_at, updated_at FROM bookings WHERE booking_no=? AND mobile=?', [no, mobile]);
  return booking ? { ok: true, booking } : { error: 'No order or booking matches that number and mobile. Please check both.' };
}

export async function sendMessage(f: FormData): Promise<Result> {
  const [name, mobile, message] = [text(f, 'name', 80), cleanMobile(text(f, 'mobile', 20)), text(f, 'message', 1500)];
  if (!name || !message) return { error: 'Please write your name and a message.' };
  if (!mobile) return { error: MOBILE };
  if (text(f, 'website') || !(await throttle('message', 5, 60))) return { error: BUSY };
  await insert('messages', { name, mobile, message });
  return { ok: true };
}

export async function sendReview(f: FormData): Promise<Result> {
  const [name, body, id] = [text(f, 'name', 80), text(f, 'body', 800), Number(text(f, 'product', 12))];
  if (!name || !body) return { error: 'Please write your name and your review.' };
  if (!Number.isInteger(id) || !(await count('SELECT COUNT(*) FROM products WHERE id=? AND is_active=1', [id]))) return { error: 'This product is not available.' };
  if (text(f, 'website') || !(await throttle('review', 3, 60))) return { error: BUSY };
  await insert('reviews', { product_id: id, name, place: text(f, 'place', 120), rating: Math.min(5, Math.max(1, Math.round(Number(text(f, 'rating', 2))) || 5)), body });
  return { ok: true };
}
