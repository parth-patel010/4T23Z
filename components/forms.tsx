'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { bookService, placeOrder, sendMessage, sendReview, sendUtr, track, type Booked, type Tracked } from '@/app/(shop)/actions';
import { DELIVERY, money, niceDate, SERVICE_TYPES } from '@/lib/shared';
import type { Service, ServiceType } from '@/lib/types';
import { CartLines, Totals } from './Cart';
import { Icon } from './Icon';
import { usePay } from './PayOnline';
import { useShop } from './ShopProvider';
import { Chat, Copy, Go, useSubmit } from './widgets';

const Err = ({ t }: { t?: string }) => (t ? <span className="ferr" role="alert">{t}</span> : null);
const Bad = ({ t }: { t?: string }) => (t ? <p className="note bad full" role="alert">{t}</p> : null);
/** People never see this field; only spam bots fill it. */
const Trap = () => <p className="hp" aria-hidden><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></p>;

function Slip({ rows, foot }: { rows: [string, string, boolean?][]; foot: string }) {
  return (
    <aside className="slip">
      <div className="slip-head"><Image src="/img/mark.png" alt="" width={52} height={43} /><b>Booking slip</b></div>
      <dl>{rows.map(([k, v, empty]) => <div key={k}><dt>{k}</dt><dd className={empty ? 'ph' : ''}>{v}</dd></div>)}</dl>
      <p className="slip-foot">{foot}</p>
    </aside>
  );
}

export function BookingForm({ services, pick = '', today, full = false }: { services: Service[]; pick?: string; today: string; full?: boolean }) {
  const [v, setV] = useState({ service: services.some((s) => s.slug === pick) ? pick : '', name: '', mobile: '', delivery: 'pdf' as keyof typeof DELIVERY });
  const top = useRef<HTMLDivElement>(null);
  const f = useSubmit<Booked>(bookService, (r) => { if (r.ok) top.current?.scrollIntoView({ block: 'center' }); });
  const s = services.find((x) => x.slug === v.service);
  const bind = (k: 'name' | 'mobile') => ({ name: k, id: `b-${k}`, value: v[k], onChange: (ev: { target: { value: string } }) => setV({ ...v, [k]: ev.target.value }) });
  const r = f.res;
  if (r?.ok) return (
    <div className="book done" ref={top}>
      <div role="status">
        <h2>Booking received</h2>
        <p className="lead">We will contact you on {r.mobile} to confirm the price. Keep this booking number.</p>
        <p className="big-no">{r.no} <Copy text={r.no!} /></p>
        <p className="acts"><Chat className="btn big yellow" text={`Hello, my booking number is ${r.no} for ${r.service}. Name: ${r.name}`}>Contact on WhatsApp</Chat><button className="btn big glass" type="button" onClick={() => { setV({ ...v, service: '' }); f.reset(); }}>Book another</button></p>
      </div>
      <Slip foot="No payment is taken until we confirm the price." rows={[['Service', r.service!], ['Name', r.name!], ['Mobile', r.mobile!], ['Delivery', DELIVERY[v.delivery]], ['Date', today]]} />
    </div>
  );
  return (
    <div className={`book${full ? ' on-page' : ''}`} ref={top}>
      <form className="book-form" method="post" onSubmit={f.onSubmit} noValidate>
        <Trap /><Bad t={r?.error} />
        <label className="f full">Service
          <select name="service" id="b-service" value={v.service} onChange={(ev) => setV({ ...v, service: ev.target.value })}>
            <option value="">Choose a service</option>
            {(Object.keys(SERVICE_TYPES) as ServiceType[]).map((k) => <optgroup key={k} label={SERVICE_TYPES[k].label}>{services.filter((x) => x.type === k).map((x) => <option key={x.id} value={x.slug}>{x.name}</option>)}</optgroup>)}
          </select><Err t={r?.fields?.service} /></label>
        <label className="f">Your name<input {...bind('name')} maxLength={80} autoComplete="name" /><Err t={r?.fields?.name} /></label>
        <label className="f">Mobile number<input {...bind('mobile')} inputMode="numeric" autoComplete="tel-national" maxLength={15} placeholder="10 digits" /><Err t={r?.fields?.mobile} /></label>
        {s?.ask_label && <label className="f full">{s.ask_label}<input name="extra" id="b-extra" maxLength={160} /></label>}
        <fieldset className="f full seg"><legend>How should we send it?</legend>
          {Object.entries(DELIVERY).map(([k, l]) => <label key={k}><input type="radio" name="delivery" value={k} checked={v.delivery === k} onChange={() => setV({ ...v, delivery: k as keyof typeof DELIVERY })} /><span>{l}</span></label>)}
        </fieldset>
        <label className="f full">Anything else? <em>Optional</em><textarea name="message" id="b-message" rows={3} maxLength={1000} /></label>
        <p className="hint full"><Icon n="lock" s={18} />Never type an OTP, Aadhaar number, password or card number here.</p>
        <Go busy={f.busy}>Send booking</Go>
      </form>
      <div aria-hidden><Slip foot="You get a booking number after sending. Use it to track the work." rows={[
        ['Service', s?.name ?? 'Choose a service', !s], ['Price', s ? (s.price_from > 0 ? `From ${money(s.price_from)}` : 'Price on request') : 'Shown here', !s],
        ['Name', v.name || 'Your name', !v.name], ['Mobile', v.mobile || 'Your number', !v.mobile], ['Delivery', DELIVERY[v.delivery]], ['Date', today],
      ]} /></div>
    </div>
  );
}

export function CheckoutForm() {
  const { lines, ready, totals: t, clear, refresh, online: on, say } = useShop();
  const { pay } = usePay();
  const online = on && t.total >= 1;
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const f = useSubmit(placeOrder, async (r) => {
    if (r.token) {
      setSent(true); clear();
      if (online) { const e = await pay(r.token); if (!e) return; say(e); }
      router.push(`/order/${r.token}`);
    }
    if (r.stale) void refresh();
  });
  useEffect(() => { void refresh(); }, [refresh]);
  if (sent || !ready) return <div className="wait" role="status"><Icon n="spin" s={30} className="spin" />{sent ? (on ? 'Opening secure payment' : 'Opening your order') : 'Loading your cart'}</div>;
  if (!lines.length) return <Empty />;
  const e = f.res?.fields;
  return (
    <div className="co">
      <form method="post" className="panel fgrid" onSubmit={f.onSubmit} noValidate>
        <input type="hidden" name="bag" value={JSON.stringify(Object.fromEntries(lines.map((l) => [l.id, l.qty])))} /><input type="hidden" name="total" value={t.total} />
        <h2 className="full">Your details</h2><Bad t={f.res?.error} />
        <label className="f">Your name<input name="name" id="c-name" maxLength={80} autoComplete="name" /><Err t={e?.name} /></label>
        <label className="f">Mobile number<input name="mobile" id="c-mobile" inputMode="numeric" maxLength={15} autoComplete="tel-national" placeholder="10 digits" /><Err t={e?.mobile} /></label>
        <label className="f full">Email <em>Optional</em><input type="email" name="email" id="c-email" maxLength={160} autoComplete="email" /><Err t={e?.email} /></label>
        {t.physical && <label className="f full">Delivery address with PIN code<textarea name="address" id="c-address" rows={3} maxLength={500} autoComplete="street-address" /><Err t={e?.address} /></label>}
        <Go busy={f.busy} className="btn big full pay-on">{online ? 'Pay' : 'Place order,'} {money(t.total)}</Go>
        <p className="hint full"><Icon n="lock" s={18} />{online ? 'You pay on Cashfree’s secure page by UPI, card or net banking.' : 'You pay by UPI on the next page.'} We never ask for your UPI PIN or OTP.</p>
      </form>
      <aside className="panel sum"><h2>Your order</h2>
        <ul className="mini">{lines.map((l) => <li key={l.id}><Image src={l.image || '/img/mark.png'} alt="" width={60} height={48} /><span>{l.name}{l.qty > 1 && ` x ${l.qty}`}</span><b>{money(l.line)}</b></li>)}</ul>
        <Totals /><Link className="plain" href="/cart">Change cart</Link></aside>
    </div>
  );
}
const Empty = () => <div className="empty"><h2>Your cart is empty</h2><p>Add a template, a tool or some supplies to begin.</p><p className="acts"><Link className="btn" href="/shop">Go to the shop</Link></p></div>;
export function CartPage() {
  const { lines, ready, refresh } = useShop();
  useEffect(() => { void refresh(); }, [refresh]);
  if (!ready) return <div className="wait" role="status"><Icon n="spin" s={30} className="spin" />Loading your cart</div>;
  return lines.length ? <div className="co"><CartLines /><aside className="panel sum"><h2>Total</h2><Totals /><Link className="btn big" href="/checkout">Continue to checkout</Link><Link className="plain" href="/shop">Keep shopping</Link></aside></div> : <Empty />;
}

export function UtrForm({ token, utr }: { token: string; utr: string }) {
  const { say } = useShop();
  const f = useSubmit(sendUtr, (r) => { if (r.ok) say('Thank you. We are checking your payment.'); });
  return (
    <form method="post" className="full utr" onSubmit={f.onSubmit}><input type="hidden" name="token" value={token} />
      <label className="f">After paying, enter the UPI transaction number (UTR)<input name="utr" id="utr" required maxLength={35} defaultValue={utr} placeholder="12 digits, shown in your UPI app" autoComplete="off" /><Err t={f.res?.error} /></label>
      <Go busy={f.busy} className="btn">{utr ? 'Update number' : 'I have paid'}</Go>
    </form>
  );
}

export function TrackForm({ start }: { start: string }) {
  const router = useRouter();
  const f = useSubmit<Tracked>(track, (r) => { if (r.order) router.push(`/order/${r.order}`); });
  const b = f.res?.booking;
  const at = b ? { new: 0, in_progress: 1, waiting: 1, completed: 2, cancelled: -1 }[b.status] : 0;
  return (
    <div className="co">
      <form method="post" className="panel fgrid" onSubmit={f.onSubmit}><Bad t={f.res?.error} />
        <label className="f">Order or booking number<input name="no" id="t-no" required maxLength={20} defaultValue={start} placeholder="GO… or BK…" autoCapitalize="characters" autoComplete="off" /></label>
        <label className="f">Mobile number<input name="mobile" id="t-mobile" required inputMode="numeric" maxLength={15} placeholder="10 digits" autoComplete="tel-national" /></label>
        <Go busy={f.busy || !!f.res?.order}>Show status</Go>
      </form>
      {b ? (
        <aside className="panel fade" key={b.booking_no + b.status}><h2>{b.service_name}</h2><p>Booking <b>{b.booking_no}</b>, {niceDate(b.created_at)}</p>
          {at < 0 ? <p className="note bad">This booking was cancelled.</p> : <ol className="prog col">{['Received', 'In progress', 'Completed'].map((x, i) => <li key={x} className={i <= at ? 'done' : ''}>{x}</li>)}</ol>}
          {b.status === 'waiting' && <p className="note">We need something from you. Please message us.</p>}
          {b.note_to_customer && <p className="note">{b.note_to_customer}</p>}
          <p><Chat className="btn ghost" text={`Hello, about booking ${b.booking_no}: `}>Message us</Chat></p></aside>
      ) : (
        <aside className="panel tint"><h2>Where is my number?</h2><p>Orders start with <b>GO</b> and bookings start with <b>BK</b>. It was shown right after you ordered or booked.</p><p><Chat className="btn ghost" text="Hello, I lost my order number. My mobile is ">I lost my number</Chat></p></aside>
      )}
    </div>
  );
}

const Thanks = ({ children }: { children: ReactNode }) => <div className="panel thanks fade" role="status"><Icon n="check" s={34} /><div>{children}</div></div>;
export function ContactForm() {
  const f = useSubmit(sendMessage);
  if (f.res?.ok) return <Thanks><h2>Message sent</h2><p>We will reply on your mobile number.</p></Thanks>;
  return (
    <form method="post" className="panel fgrid" onSubmit={f.onSubmit}><h2 className="full">Send a message</h2><Trap /><Bad t={f.res?.error} />
      <label className="f">Your name<input name="name" id="m-name" required maxLength={80} autoComplete="name" /></label>
      <label className="f">Mobile number<input name="mobile" id="m-mobile" required inputMode="numeric" maxLength={15} placeholder="10 digits" autoComplete="tel-national" /></label>
      <label className="f full">Message<textarea name="message" id="m-message" rows={5} required maxLength={1500} /></label>
      <Go busy={f.busy}>Send message</Go></form>
  );
}
export function ReviewForm({ product }: { product: number }) {
  const f = useSubmit(sendReview);
  if (f.res?.ok) return <Thanks><h3>Thank you</h3><p>Your review will appear after we check it.</p></Thanks>;
  return (
    <form method="post" className="panel fgrid" onSubmit={f.onSubmit}><h3 className="full">Write a review</h3><Trap /><Bad t={f.res?.error} /><input type="hidden" name="product" value={product} />
      <label className="f">Your name<input name="name" id="r-name" required maxLength={80} autoComplete="name" /></label>
      <label className="f">City <em>Optional</em><input name="place" id="r-place" maxLength={120} /></label>
      <label className="f full">Rating<select name="rating" id="r-rating">{['5, excellent', '4, good', '3, okay', '2, poor', '1, bad'].map((x) => <option key={x} value={x[0]}>{x}</option>)}</select></label>
      <label className="f full">Review<textarea name="body" id="r-body" rows={3} required maxLength={800} /></label>
      <Go busy={f.busy} className="btn full">Send review</Go></form>
  );
}
