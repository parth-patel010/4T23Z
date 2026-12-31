'use server';
import { revalidatePath } from 'next/cache';
import { checkPassword, currentAdmin, endSession, hashPassword, startSession } from '@/lib/auth';
import { clearMemo, count, insert, row, rows, run, transaction, update } from '@/lib/db';
import { entity, SETTINGS } from '@/lib/entities';
import { fileOk, imageOk, removeStored, savePreview } from '@/lib/files';
import { ip, pick, text, throttle, uniqueSlug } from '@/lib/server';
import { BOOKING_STATUS, cleanMobile, ORDER_STATUS, isColor } from '@/lib/shared';
import type { Order, Product, Result } from '@/lib/types';

const OUT: Result = { error: 'You are signed out. Please sign in again.' };
/** Show the change everywhere at once: shop, admin, and pages already open in this browser. */
const refresh = () => { clearMemo(); revalidatePath('/', 'layout'); };
const amount = (v: string) => (/^\d{1,7}(\.\d{1,2})?$/.test(v) ? Number(v) : NaN);
const whole = (v: string) => (/^-?\d{1,6}$/.test(v) ? Number(v) : NaN);

export async function login(f: FormData): Promise<Result> {
  const email = text(f, 'email', 160).toLowerCase();
  const pw = f.get('password');
  if (!email || typeof pw !== 'string' || !pw || pw.length > 200) return { error: 'Enter your email and password.' };
  if (!(await throttle('login-ip', 12, 15)) || !(await throttle('login', 20, 15, email))) return { error: 'Too many tries. Please wait 15 minutes.' };
  const a = await row<{ id: number; password_hash: string }>('SELECT id, password_hash FROM admins WHERE email=?', [email]);
  if (!(await checkPassword(pw, a?.password_hash)) || !a) return { error: 'The email or password is not right.' };
  await run("DELETE FROM throttle WHERE (kind='login' AND who=?) OR (kind='login-ip' AND who=?)", [email, await ip()]);
  await run('UPDATE admins SET last_login_at=NOW() WHERE id=?', [a.id]);
  await startSession(a.id);
  return { ok: true };
}
export async function logout(): Promise<Result> { await endSession(); return { ok: true }; }

export async function saveProduct(f: FormData): Promise<Result & { id?: number }> {
  if (!(await currentAdmin())) return OUT;
  const id = Number(text(f, 'id', 10)) || 0;
  const old = id ? await row<Product>('SELECT * FROM products WHERE id=? AND special_id IS NULL', [id]) : null;
  if (id && !old) return { error: 'This product was deleted.' };
  const kind = text(f, 'kind') === 'physical' ? 'physical' : 'digital';
  const [mrp, price, stock, sort, cat] = [amount(text(f, 'mrp') || '0'), text(f, 'pay') === 'free' ? 0 : amount(text(f, 'price')), text(f, 'stock', 8), whole(text(f, 'sort_order', 8) || '0'), Number(text(f, 'category_id', 10)) || null];
  const [name, image, file, link, demo] = [text(f, 'name', 160), text(f, 'image'), text(f, 'file_path'), text(f, 'file_link', 500), text(f, 'demo_url')];
  const pics = f.getAll('pics').filter((x): x is string => typeof x === 'string' && x !== '').slice(0, 8);
  const fields: Record<string, string> = {};
  if (!name) fields.name = 'Give the product a name.';
  if (Number.isNaN(price) || (text(f, 'pay') === 'paid' && price < 1)) fields.price = 'Enter a price, for example 149.';
  if (kind === 'digital' && price === 0 && !file && !link && f.has('is_active')) fields.file_link = 'Upload the file or add a link first. People download a free product straight away.';
  if (Number.isNaN(mrp)) fields.mrp = 'Enter a price or leave it empty.';
  else if (mrp > 0 && mrp < price) fields.mrp = 'The old price should be more than the selling price.';
  if (kind === 'physical' && stock !== '' && !(whole(stock) >= 0)) fields.stock = 'Enter a number, or leave it empty for no limit.';
  if (Number.isNaN(sort)) fields.sort_order = 'Enter a whole number.';
  if (link && !/^https?:\/\/\S+$/i.test(link)) fields.file_link = 'The link should start with https://';
  if (demo && !/^(https?:\/\/|\/)\S+$/i.test(demo)) fields.demo_url = 'The link should start with https://';
  if (!imageOk(image) || !pics.every(imageOk) || !fileOk(file)) return { error: 'Please choose the file again.' };
  if (Object.keys(fields).length) return { fields, error: 'Please check the marked boxes.' };
  if (cat && !(await count('SELECT COUNT(*) FROM categories WHERE id=?', [cat]))) return { error: 'This category was deleted. Choose another.' };
  const data = {
    category_id: cat, kind, name, name_hi: text(f, 'name_hi', 160), format: text(f, 'format', 20).toUpperCase(), short_desc: text(f, 'short_desc'), description: text(f, 'description', 20000), includes: text(f, 'includes', 4000),
    mrp, price, stock: kind === 'digital' || stock === '' ? null : whole(stock), image, demo_url: demo, file_path: kind === 'digital' ? file : '', file_name: kind === 'digital' && file ? text(f, 'file_name') : '', file_link: kind === 'digital' ? link : '',
    is_featured: f.has('is_featured') ? 1 : 0, is_active: f.has('is_active') ? 1 : 0, sort_order: sort,
  };
  const before = id ? (await rows<{ path: string }>('SELECT path FROM product_images WHERE product_id=?', [id])).map((r) => r.path) : [];
  const slug = old?.slug ?? (await uniqueSlug('products', name));
  const pid = await transaction(async (c) => {
    if (id) await update('products', data, id, c);
    const n = id || (await insert('products', { ...data, slug }, c));
    await run('DELETE FROM product_images WHERE product_id=?', [n], c);
    for (const [i, path] of pics.entries()) await insert('product_images', { product_id: n, path, sort_order: i }, c);
    return n;
  });
  // Clean up files that nothing uses any more
  if (old?.file_path && old.file_path !== data.file_path) await removeStored(old.file_path);
  for (const p of new Set([old?.image ?? '', ...before])) if (p && p !== image && !pics.includes(p)) await removePicture(p);
  refresh();
  return { ok: true, id: pid };
}
async function removePicture(p: string) {
  if (!(await count('SELECT (SELECT COUNT(*) FROM products WHERE image=?) + (SELECT COUNT(*) FROM product_images WHERE path=?) + (SELECT COUNT(*) FROM slides WHERE image=?) + (SELECT COUNT(*) FROM categories WHERE image=?) + (SELECT COUNT(*) FROM specials WHERE image=?)', [p, p, p, p, p]))) await removeStored(p);
}
export async function deleteProduct(id: number): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  const p = await row<Product>('SELECT * FROM products WHERE id=? AND special_id IS NULL', [Number(id)]);
  if (!p) return { ok: true };
  if (await count('SELECT COUNT(*) FROM order_items WHERE product_id=?', [p.id])) return { error: 'Customers have ordered this product. Hide it instead, so they keep their download.' };
  const pics = (await rows<{ path: string }>('SELECT path FROM product_images WHERE product_id=?', [p.id])).map((r) => r.path);
  await run('DELETE FROM products WHERE id=?', [p.id]);
  await removeStored(p.file_path);
  for (const x of [p.image, ...pics]) await removePicture(x);
  refresh();
  return { ok: true };
}
export async function toggle(table: string, id: number, key: 'is_active' | 'is_featured'): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  if (!(table === 'products' ? key === 'is_active' || key === 'is_featured' : entity(table) && key === 'is_active')) return { error: 'This cannot be changed.' };
  if (table === 'products' && key === 'is_active' && (await count("SELECT COUNT(*) FROM products WHERE id=? AND is_active=0 AND kind='digital' AND price=0 AND file_path='' AND file_link=''", [Number(id)]))) return { error: 'This product is free but has no file. Open it and upload the file first.' };
  await run(`UPDATE \`${table}\` SET \`${key}\`=1-\`${key}\` WHERE id=?`, [Number(id)]);
  if (table === 'specials') await run('UPDATE products p JOIN specials s ON s.id=p.special_id SET p.is_active=(s.is_active=1 AND s.price>0) WHERE s.id=?', [Number(id)]);
  refresh();
  return { ok: true };
}

export async function saveEntity(f: FormData): Promise<Result & { id?: number }> {
  if (!(await currentAdmin())) return OUT;
  const key = text(f, 'entity', 20), e = entity(key), id = Number(text(f, 'id', 10)) || 0;
  if (!e || (!id && e.noAdd)) return { error: 'This cannot be saved.' };
  const old = id ? await row<Record<string, string>>(`SELECT * FROM \`${key}\` WHERE id=?`, [id]) : null;
  if (id && !old) return { error: `This ${e.one} was deleted.` };
  const data: Record<string, string | number | null> = {}, fields: Record<string, string> = {};
  for (const x of e.fields) {
    if (x.type === 'show') continue;
    const v = text(f, x.key, x.max ?? 255);
    if (x.required && !v) fields[x.key] = 'Please fill this.';
    if (x.type === 'price') { data[x.key] = text(f, 'pay') === 'paid' ? amount(v) : 0; if (Number.isNaN(data[x.key]) || (text(f, 'pay') === 'paid' && Number(data[x.key]) < 1)) fields[x.key] = 'Enter a price, for example 49.'; }
    else if (x.type === 'file') { if (!fileOk(v)) fields[x.key] = 'Please choose the file again.'; data.file_path = v; data.file_name = v ? text(f, 'file_name') : ''; }
    else if (x.type === 'money') { data[x.key] = amount(v || '0'); if (Number.isNaN(data[x.key])) fields[x.key] = 'Enter a price, for example 149.'; }
    else if (x.type === 'parent') {
      const to = Number(v) || null;
      data[x.key] = to;
      if (to && (to === id || !(await count('SELECT COUNT(*) FROM categories WHERE id=? AND parent_id IS NULL', [to])))) fields[x.key] = 'Choose a main category.';
      else if (to && id && (await count('SELECT COUNT(*) FROM categories WHERE parent_id=?', [id]))) fields[x.key] = 'This category has its own sub-categories, so it has to stay a main category.';
    }
    else if (x.type === 'select') { if (!x.options!.some(([o]) => o === v)) fields[x.key] = 'Choose one.'; data[x.key] = v; }
    else if (x.type === 'image') { if (!imageOk(v)) fields[x.key] = 'Please choose the picture again.'; data[x.key] = v; }
    else data[x.key] = v;
  }
  if (key === 'slides' && data.button_url && !/^(https?:\/\/|\/(?!\/))\S*$/i.test(String(data.button_url))) fields.button_url = 'Start with / for your own page, or https://';
  const sort = whole(text(f, 'sort_order', 8) || '0');
  if (Number.isNaN(sort)) fields.sort_order = 'Enter a whole number.';
  if (Object.keys(fields).length) return { fields, error: 'Please check the marked boxes.' };
  Object.assign(data, { sort_order: sort, is_active: f.has('is_active') ? 1 : 0 });
  // Made first: if it fails, nothing is saved and the original stays private
  const sold = key === 'specials' && id ? await row<Sold>('SELECT id, image FROM products WHERE special_id=?', [id]) : null;
  let preview = sold?.image ?? '';
  if (key === 'specials' && Number(data.price) > 0 && (!sold || old!.image !== data.image)) {
    try { preview = await savePreview(String(data.image)); } catch (x) { console.error(x); return { error: 'The preview picture could not be made. Please try again in a minute.' }; }
  }
  let n = id;
  if (id) await update(key, data, id);
  else { if (e.slug) data.slug = await uniqueSlug(e.slug, String(data[e.name])); n = await insert(key, data); }
  if (key === 'specials') await sellSpecial(n, data, sold, preview);
  if (old?.image && old.image !== data.image) await removePicture(old.image);
  if (old?.file_path && old.file_path !== data.file_path) await removeStored(old.file_path);
  refresh();
  return { ok: true, id: n };
}
type Sold = { id: number; image: string };
/** Keeps a hidden shop product for each paid CSC Special picture, so the cart, payment and order page work for it too. */
async function sellSpecial(id: number, s: Record<string, string | number | null>, sold: Sold | null, preview: string) {
  const price = Number(s.price);
  if (!price && !sold) return;
  const ext = /\.([a-z0-9]{1,8})$/i.exec(String(s.file_name))?.[1].toUpperCase() ?? 'JPG';
  const data = {
    name: String(s.title), name_hi: String(s.title_hi), format: ext, image: preview, file_path: String(s.file_path), file_name: String(s.file_name), is_active: s.is_active && price ? 1 : 0, ...(price && { price }),
    short_desc: `Full-size ${ext} without the watermark.`, description: `You get the clean, full-size ${ext} file, ready to print or share. Download it from your order page after payment.`,
  };
  if (sold) await update('products', data, sold.id);
  else await insert('products', { ...data, special_id: id, slug: await uniqueSlug('products', data.name) });
  if (sold && sold.image !== preview) await removePicture(sold.image);
}
export async function deleteEntity(key: string, id: number): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  if (!entity(key)) return { error: 'This cannot be deleted.' };
  if (key === 'categories' && (await count('SELECT COUNT(*) FROM categories WHERE parent_id=?', [Number(id)]))) return { error: 'This category has sub-categories. Move or delete them first.' };
  const old = await row<{ image?: string; file_path?: string }>(`SELECT * FROM \`${key}\` WHERE id=?`, [Number(id)]);
  const sold = key === 'specials' ? await row<Sold>('SELECT id, image FROM products WHERE special_id=?', [Number(id)]) : null;
  if (sold) {
    if (await count('SELECT COUNT(*) FROM order_items WHERE product_id=?', [sold.id])) return { error: 'Customers have ordered this picture. Hide it instead, so they keep their download.' };
    await run('DELETE FROM products WHERE id=?', [sold.id]);
    await removePicture(sold.image);
  }
  await run(`DELETE FROM \`${key}\` WHERE id=?`, [Number(id)]);
  if (old?.image) await removePicture(old.image);
  if (old?.file_path) await removeStored(old.file_path);
  refresh();
  return { ok: true };
}

export async function setPayment(id: number, ok: boolean): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  const o = await row<Order>('SELECT * FROM orders WHERE id=?', [Number(id)]);
  if (!o || o.status === 'cancelled') return { error: 'This order is cancelled.' };
  if (o.payment_status === 'paid' && o.paid_by === 'online') return { error: 'Cashfree confirmed this payment. To return it, make a refund in Cashfree.' };
  if (ok) {
    const physical = await count("SELECT COUNT(*) FROM order_items WHERE order_id=? AND kind='physical'", [o.id]);
    await run("UPDATE orders SET payment_status='paid', paid_at=COALESCE(paid_at, NOW()), status=IF(status='new', ?, status) WHERE id=?", [physical ? 'processing' : 'completed', o.id]);
  } else await run("UPDATE orders SET payment_status='rejected', paid_at=NULL WHERE id=?", [o.id]);
  refresh();
  return { ok: true };
}
export async function saveOrder(f: FormData): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  const id = Number(text(f, 'id', 10)), status = pick(text(f, 'status', 20), ORDER_STATUS, 'new'), note = text(f, 'admin_note');
  const r = await transaction(async (c): Promise<Result> => {
    const o = await row<Order>('SELECT * FROM orders WHERE id=? FOR UPDATE', [id], c);
    if (!o) return { error: 'This order was not found.' };
    if (o.status === 'cancelled' && status !== 'cancelled') return { error: 'A cancelled order cannot be opened again, because its stock was returned.' };
    if ((status === 'shipped' || status === 'completed') && o.payment_status !== 'paid') return { error: 'Confirm the payment first.' };
    if (status === 'cancelled' && o.status !== 'cancelled') await run("UPDATE products p JOIN order_items i ON i.product_id=p.id SET p.stock=p.stock+i.qty WHERE i.order_id=? AND i.kind='physical' AND p.stock IS NOT NULL", [id], c);
    await update('orders', { status, admin_note: note }, id, c);
    return { ok: true };
  });
  if (r.ok) refresh();
  return r;
}
export async function saveBooking(f: FormData): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  await update('bookings', { status: pick(text(f, 'status', 20), BOOKING_STATUS, 'new'), note_to_customer: text(f, 'note_to_customer') }, Number(text(f, 'id', 10)));
  refresh();
  return { ok: true };
}
export async function readMessage(id: number): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  await run('UPDATE messages SET is_read=1-is_read WHERE id=?', [Number(id)]);
  refresh();
  return { ok: true };
}
export async function deleteMessage(id: number): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  await run('DELETE FROM messages WHERE id=?', [Number(id)]);
  refresh();
  return { ok: true };
}

export async function saveSettings(f: FormData): Promise<Result> {
  if (!(await currentAdmin())) return OUT;
  const fields: Record<string, string> = {}, out: [string, string][] = [];
  for (const s of SETTINGS.flatMap((g) => g.fields)) {
    let v = text(f, s.key, s.area ? 600 : 255);
    if (v && s.kind === 'phone') { const m = cleanMobile(v); if (s.key === 'whatsapp' && !m) fields[s.key] = 'Enter a 10-digit mobile number.'; v = m || v; }
    if (v && s.kind === 'upi' && !/^[\w.-]{2,}@[a-z][a-z0-9.]+$/i.test(v)) fields[s.key] = 'This does not look like a UPI ID. Example: name@bank';
    if (s.kind === 'money') { v ||= '0'; if (Number.isNaN(amount(v))) fields[s.key] = 'Enter an amount, for example 60.'; }
    if (v && s.kind === 'count' && !/^\d{1,8}$/.test(v)) fields[s.key] = 'Enter a whole number, for example 500.';
    if (v && s.kind === 'url' && !/^https?:\/\/\S+$/i.test(v)) fields[s.key] = 'The link should start with https://';
    if (v && s.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fields[s.key] = 'This email does not look right.';
    if (v && s.kind === 'color' && !isColor(v)) fields[s.key] = 'Choose a colour again.';
    out.push([s.key, v]);
  }
  if (Object.keys(fields).length) return { fields, error: 'Nothing was saved. Please check the marked boxes.' };
  await transaction(async (c) => { for (const [k, v] of out) await run('INSERT INTO settings (skey, svalue) VALUES (?, ?) ON DUPLICATE KEY UPDATE svalue=VALUES(svalue)', [k, v], c); });
  refresh();
  return { ok: true };
}
export async function changePassword(f: FormData): Promise<Result> {
  const a = await currentAdmin();
  if (!a) return OUT;
  const [now, next, again] = ['now', 'next', 'again'].map((k) => String(f.get(k) ?? ''));
  if (!(await throttle('password', 10, 15, String(a.id)))) return { error: 'Too many tries. Please wait 15 minutes.' };
  const me = await row<{ password_hash: string }>('SELECT password_hash FROM admins WHERE id=?', [a.id]);
  if (now.length > 200 || !(await checkPassword(now, me?.password_hash))) return { fields: { now: 'This is not your current password.' } };
  if (next.length < 8 || next.length > 200) return { fields: { next: 'Use 8 characters or more.' } };
  if (next !== again) return { fields: { again: 'The two passwords are different.' } };
  await run('UPDATE admins SET password_hash=? WHERE id=?', [await hashPassword(next), a.id]);
  // Sign out every other device
  await run('DELETE FROM sessions WHERE admin_id=?', [a.id]);
  await startSession(a.id);
  return { ok: true };
}
