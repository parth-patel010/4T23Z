'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { deleteEntity, deleteMessage, deleteProduct, login, logout, readMessage, setPayment, toggle } from '@/app/admin/actions';
import type { Result } from '@/lib/types';
import { Icon, type IconName } from '../Icon';
import { Go, useSubmit } from '../widgets';

type Say = { msg: string; bad?: boolean };
export const say = (msg: string, bad = false) => dispatchEvent(new CustomEvent<Say>('say', { detail: { msg, bad } }));
export function Toasts() {
  const [t, setT] = useState<Say | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (ev: Event) => { clearTimeout(timer); const d = (ev as CustomEvent<Say>).detail; setT(d); timer = setTimeout(() => setT(null), d.bad ? 7000 : 3200); };
    addEventListener('say', on);
    return () => { removeEventListener('say', on); clearTimeout(timer); };
  }, []);
  return <div className={`toast${t ? ' on' : ''}${t?.bad ? ' bad' : ''}`} role="status" aria-live="polite">{t?.msg}</div>;
}

const NAV: [string, string, IconName, ('orders' | 'bookings' | 'messages' | 'reviews')?][][] = [
  [['/admin', 'Dashboard', 'home'], ['/admin/orders', 'Orders', 'cart', 'orders'], ['/admin/bookings', 'Bookings', 'clock', 'bookings'], ['/admin/messages', 'Messages', 'chat', 'messages']],
  [['/admin/products', 'Products', 'box'], ['/admin/categories', 'Categories', 'grid'], ['/admin/specials', 'CSC Special', 'spark'], ['/admin/services', 'Services', 'pen'], ['/admin/reviews', 'Reviews', 'star', 'reviews']],
  [['/admin/slides', 'Home slides', 'image'], ['/admin/faqs', 'Questions', 'help'], ['/admin/pages', 'Pages', 'doc'], ['/admin/settings', 'Settings', 'gear']],
];
export function Shell({ name, counts, children }: { name: string; counts: Record<string, number>; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 60_000); return () => clearInterval(t); }, [router]);
  return (
    <div className="shell">
      <aside className={`side${open ? ' on' : ''}`} id="side" onClick={(ev) => { if ((ev.target as HTMLElement).closest('a')) setOpen(false); }}>
        <Link className="side-logo" href="/admin"><Image src="/img/logo.png" alt="Garg Online admin" width={900} height={221} sizes="340px" loading="eager" /></Link>
        <nav aria-label="Admin">{NAV.map((g, i) => <ul key={i}>{g.map(([u, l, ic, c]) => <li key={u}><Link href={u} prefetch aria-current={(u === '/admin' ? path === u : path.startsWith(u)) ? 'page' : undefined}><Icon n={ic} s={20} />{l}{c && counts[c] > 0 && <b aria-label={`${counts[c]} to check`}>{counts[c]}</b>}</Link></li>)}</ul>)}</nav>
        <div className="side-end"><a href="/" target="_blank"><Icon n="globe" s={20} />View website</a><Link href="/admin/account" aria-current={path === '/admin/account' ? 'page' : undefined}><Icon n="user" s={20} />{name}</Link>
          <button type="button" onClick={async () => { await logout(); location.href = '/admin/login'; }}><Icon n="out" s={20} />Sign out</button></div>
      </aside>
      {open && <div className="veil" onClick={() => setOpen(false)} />}
      <div className="bar"><button className="ib" type="button" aria-label="Menu" aria-expanded={open} aria-controls="side" onClick={() => setOpen(!open)}><Icon n="menu" /></button><b>Garg Online</b></div>
      <main id="main">{children}</main>
    </div>
  );
}
export function LoginForm() {
  const f = useSubmit(login, (r) => { if (r.ok) location.href = '/admin'; });
  return (
    <form method="post" onSubmit={f.onSubmit}>
      {f.res?.error && <p className="note bad" role="alert">{f.res.error}</p>}
      <label className="f">Email<input type="email" name="email" id="email" required autoComplete="username" autoFocus /></label>
      <label className="f">Password<input type="password" name="password" id="password" required autoComplete="current-password" /></label>
      <Go busy={f.busy || !!f.res?.ok} className="btn wide">Sign in</Go>
    </form>
  );
}

/** A button that runs one action, asks first when needed, and shows the result. */
function Act({ run, done, ask, children, className = 'btn', to, label }: { run: () => Promise<Result>; done: string; ask?: string; children: ReactNode; className?: string; to?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return <button type="button" className={className} aria-label={label} disabled={busy} onClick={async () => {
    if (ask && !confirm(ask)) return;
    setBusy(true);
    try { const r = await run(); if (r.error) say(r.error, true); else { say(done); if (to) router.push(to); } } catch { say('Could not reach the website. Try again.', true); }
    setBusy(false);
  }}>{children}</button>;
}
export const DeleteProduct = ({ id, name }: { id: number; name: string }) => <Act className="btn danger" run={() => deleteProduct(id)} done="Product deleted" ask={`Delete “${name}”? This cannot be undone.`} to="/admin/products"><Icon n="trash" s={19} />Delete</Act>;
export const DeleteEntity = ({ kind, id, name, one }: { kind: string; id: number; name: string; one: string }) => <Act className="btn danger" run={() => deleteEntity(kind, id)} done="Deleted" ask={`Delete this ${one}: “${name}”? This cannot be undone.`} to={`/admin/${kind}`}><Icon n="trash" s={19} />Delete</Act>;
export const MessageButtons = ({ id, read }: { id: number; read: boolean }) => <div className="row-act"><Act className="btn sm ghost" run={() => readMessage(id)} done={read ? 'Marked as new' : 'Marked as done'}>{read ? 'Mark as new' : 'Mark as done'}</Act><Act className="ib" label="Delete message" run={() => deleteMessage(id)} done="Message deleted" ask="Delete this message?"><Icon n="trash" s={19} /></Act></div>;
export const PaymentButtons = ({ id, total, paid }: { id: number; total: string; paid: boolean }) => paid
  ? <Act className="btn ghost" run={() => setPayment(id, false)} done="Marked as not paid" ask="Mark this payment as not received? Downloads will lock again.">Payment was not received</Act>
  : <><Act className="btn ok" run={() => setPayment(id, true)} done="Payment confirmed" ask={`Have you seen ${total} in your bank or UPI app?`}><Icon n="check" s={19} />Confirm payment</Act><Act className="btn ghost" run={() => setPayment(id, false)} done="Customer will be asked to check the number">Not found</Act></>;
export function Switch({ table, id, on, field = 'is_active', label }: { table: string; id: number; on: boolean; field?: 'is_active' | 'is_featured'; label: string }) {
  const [v, setV] = useState(on);
  useEffect(() => setV(on), [on]);
  return <button type="button" role="switch" className="switch" aria-checked={v} aria-label={label} onClick={async () => { setV(!v); try { const r = await toggle(table, id, field); if (r.error) { setV(v); say(r.error, true); } } catch { setV(v); say('Could not save. Try again.', true); } }} />;
}

/** Large photos are made smaller first: the shop shows 1600 px at most, and some hosts refuse uploads over 4 MB. */
async function shrink(f: File, side: number): Promise<Blob> {
  if (f.size < 3_000_000) return f;
  try {
    const b = await createImageBitmap(f);
    const s = Math.min(1, side / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * s); c.height = Math.round(b.height * s);
    c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
    b.close();
    // Browsers that cannot write WebP give a PNG, which keeps see-through areas but can be large
    const as = (t: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, t, 0.9));
    const w = await as('image/webp');
    return (w && w.size < 4_000_000 ? w : await as('image/jpeg')) ?? f;
  } catch { return f; } // the server explains what is wrong with it
}
/** Uploads with a progress bar. Pictures go to the site, which re-saves them; product files go straight to where they are kept. */
export function useUpload(kind: 'image' | 'file', large = false) {
  const [pct, setPct] = useState(-1);
  const up = async (f: File) => {
    let to: { url?: string; path?: string; error?: string } = {};
    if (kind === 'file') {
      try { to = await (await fetch('/admin/api/upload?kind=file&where=1', { method: 'POST' })).json(); } catch { to.error = 'The upload did not start. Check your internet.'; }
      if (to.error) { say(to.error, true); return null; }
    }
    return send(kind === 'image' ? await shrink(f, large ? 2800 : 2000) : f, to);
  };
  const send = (f: Blob, to: { url?: string; path?: string }) => new Promise<string | null>((ok) => {
    const x = new XMLHttpRequest();
    x.open(to.url ? 'PUT' : 'POST', to.url ?? `/admin/api/upload?kind=${kind}${large ? '&large=1' : ''}`);
    x.upload.onprogress = (ev) => setPct(Math.round((ev.loaded / ev.total) * 100));
    const end = (p: string | null, msg?: string) => { setPct(-1); if (msg) say(msg, true); ok(p); };
    x.onload = () => { try { const r = JSON.parse(x.responseText) as { path?: string; error?: string }; end(r.error ? null : to.path ?? r.path ?? null, r.error); } catch { end(null, 'The upload did not finish. The file may be too big for your server.'); } };
    x.onerror = () => end(null, 'The upload stopped. Check your internet.');
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    setPct(0);
    x.send(f);
  });
  return { pct, busy: pct >= 0, up };
}
export function Drop({ label, sub, accept, busy, pct, onFile, many = false }: { label: string; sub: string; accept?: string; busy: boolean; pct: number; onFile: (f: File[]) => void; many?: boolean }) {
  const [over, setOver] = useState(false);
  return (
    <label className={`up${over ? ' over' : ''}`} onDragOver={(ev) => { ev.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(ev) => { ev.preventDefault(); setOver(false); if (!busy && ev.dataTransfer.files.length) onFile([...ev.dataTransfer.files]); }}>
      <input type="file" accept={accept} disabled={busy} multiple={many} onChange={(ev) => { if (ev.target.files?.length) onFile([...ev.target.files]); ev.target.value = ''; }} />
      <Icon n="download" s={24} /><b>{busy ? (pct < 100 ? `Uploading ${pct}%` : 'Saving…') : label}</b><span>{sub}</span>
      {busy && <i style={{ width: `${pct}%` }} />}
    </label>
  );
}
export function ImageField({ name, start, onChange, hint, tall = false, large = false }: { name: string; start: string; onChange?: (p: string) => void; hint?: string; tall?: boolean; large?: boolean }) {
  const [src, setSrc] = useState(start);
  const { pct, busy, up } = useUpload('image', large);
  const set = (p: string) => { setSrc(p); onChange?.(p); };
  return (
    <div className={`imgf${tall ? ' tall' : ''}`}>
      <input type="hidden" name={name} value={src} />
      {src && <div className="imgf-pic"><Image src={src} alt="" width={500} height={400} sizes="320px" /><button type="button" className="ib" aria-label="Remove picture" onClick={() => set('')}><Icon n="x" s={18} /></button></div>}
      <Drop label={src ? 'Change picture' : 'Add a picture'} sub={hint ?? 'Drop it here or click. JPG, PNG or WebP.'} accept="image/*" busy={busy} pct={pct} onFile={async ([f]) => { const p = await up(f); if (p) set(p); }} />
    </div>
  );
}
/** One private file, sent only by the site's own download links. */
export function FileField({ start, label, sub, onChange, onBusy }: { start: { path: string; name: string }; label: string; sub: string; onChange: () => void; onBusy?: (b: boolean) => void }) {
  const [file, setFile] = useState(start);
  const { pct, busy, up } = useUpload('file');
  const set = (path: string, name: string) => { setFile({ path, name }); onChange(); };
  return (
    <div className="full">
      <input type="hidden" name="file_path" value={file.path} /><input type="hidden" name="file_name" value={file.name} />
      {file.path && <p className="filed"><Icon n="doc" s={20} /><b>{file.name || 'Uploaded file'}</b><button type="button" onClick={() => set('', '')}>Remove</button></p>}
      <Drop label={file.path ? 'Change file' : label} sub={sub} busy={busy} pct={pct} onFile={async ([x]) => { onBusy?.(true); const r = await up(x); onBusy?.(false); if (r) set(r, x.name); }} />
    </div>
  );
}
export function FreePaid({ paid, onPick }: { paid: boolean; onPick: (paid: boolean) => void }) {
  return (
    <fieldset className="seg full"><legend className="sr">Free or paid</legend>
      {([['free', 'Free', 'download'], ['paid', 'Paid', 'lock']] as const).map(([k, l, n]) => <label key={k}><input type="radio" name="pay" value={k} checked={paid === (k === 'paid')} onChange={() => onPick(k === 'paid')} /><span><Icon n={n} s={20} />{l}</span></label>)}</fieldset>
  );
}
export function PriceField({ start, err, hint }: { start: number; err?: string; hint?: string }) {
  const [paid, setPaid] = useState(start > 0);
  return (
    <div className="fgrid full"><FreePaid paid={paid} onPick={setPaid} />
      {paid ? <><label className="f">Price (₹)<input name="price" inputMode="decimal" defaultValue={start || ''} placeholder="49" /><Err t={err} /></label><p className="fh full">{hint}</p></> : <p className="fh full">Anyone can download it at once, without an order.</p>}
    </div>
  );
}
export const Err = ({ t }: { t?: string }) => (t ? <span className="ferr" role="alert">{t}</span> : null);
/** Warn before losing typed changes. */
export function useDirty(): [(v: boolean) => void] {
  const dirty = useRef(false);
  useEffect(() => { const f = (ev: BeforeUnloadEvent) => { if (dirty.current) ev.preventDefault(); }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, []);
  return [(v) => { dirty.current = v; }];
}

export type Day = { d: string; label: string; v: number; orders: number };
export function SalesChart({ days, top, ticks }: { days: Day[]; top: number; ticks: { v: number; t: string }[] }) {
  const [at, setAt] = useState<number | null>(null);
  const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
  return (
    <figure className="chart">
      <div className="plot" onPointerLeave={() => setAt(null)}>
        {ticks.map((t) => <div className="tick" key={t.v} style={{ bottom: `${(t.v / top) * 100}%` }}><span>{t.t}</span></div>)}
        <div className="bars">{days.map((d, i) => (
          <button type="button" key={d.d} aria-label={`${d.label}: ${inr(d.v)} from ${d.orders} ${d.orders === 1 ? 'order' : 'orders'}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className={at === i ? 'on' : ''}>
            <i style={{ height: `${(d.v / top) * 100}%` }} />
            {at === i && <span className={`tip${i > days.length - 4 ? ' left' : i < 2 ? ' right' : ''}`} style={{ bottom: `calc(${(d.v / top) * 100}% + 10px)` }}><b>{inr(d.v)}</b>{d.label}, {d.orders} {d.orders === 1 ? 'order' : 'orders'}</span>}
          </button>))}</div>
      </div>
      <div className="xs" aria-hidden>{days.map((d, i) => <span key={d.d}>{i % 3 === 1 ? d.label : ''}</span>)}</div>
      <details><summary>Show as a table</summary><table><thead><tr><th>Day</th><th className="r">Sales</th><th className="r">Orders</th></tr></thead><tbody>{days.map((d) => <tr key={d.d}><td>{d.label}</td><td className="r">{inr(d.v)}</td><td className="r">{d.orders}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
