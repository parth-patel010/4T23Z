import Link from 'next/link';
import { BookingState, Empty, Head, Pay } from '@/components/admin/parts';
import { SalesChart, type Day } from '@/components/admin/ui';
import { Icon } from '@/components/Icon';
import { requireAdmin } from '@/lib/auth';
import { row, rows } from '@/lib/db';
import { getSettings } from '@/lib/data';
import { money, niceDate } from '@/lib/shared';
import type { Booking, Order } from '@/lib/types';

/** Round the top of the scale up to 1, 2, 4, 5 or 10 times a power of ten, so the marks are clean numbers. */
function scale(max: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(max, 100)));
  return p * [1, 2, 4, 5, 10].find((m) => m * p >= max)!;
}
export default async function Dashboard() {
  const me = await requireAdmin();
  const [n, sales, orders, bookings, low, s] = await Promise.all([
    row<Record<string, number> & { now: string }>(`SELECT NOW() AS now,
      (SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status='paid' AND status<>'cancelled' AND DATE(paid_at)=CURDATE()) AS today,
      (SELECT COALESCE(SUM(total),0) FROM orders WHERE payment_status='paid' AND status<>'cancelled' AND paid_at>=DATE_FORMAT(NOW(),'%Y-%m-01')) AS month,
      (SELECT COUNT(*) FROM orders WHERE payment_status='submitted' AND status<>'cancelled') AS checking,
      (SELECT COUNT(*) FROM bookings WHERE status='new') AS fresh,
      (SELECT COUNT(*) FROM products WHERE is_active=1 AND special_id IS NULL) AS products,
      (SELECT COUNT(*) FROM products WHERE is_active=1 AND special_id IS NULL AND kind='digital' AND file_path='' AND file_link='') AS nofile`),
    rows<{ d: string; v: number; n: number }>("SELECT DATE(paid_at) AS d, SUM(total) AS v, COUNT(*) AS n FROM orders WHERE payment_status='paid' AND status<>'cancelled' AND paid_at >= CURDATE() - INTERVAL 13 DAY GROUP BY DATE(paid_at)"),
    rows<Order>('SELECT * FROM orders ORDER BY id DESC LIMIT 6'),
    rows<Booking>('SELECT * FROM bookings ORDER BY id DESC LIMIT 6'),
    rows<{ id: number; name: string; stock: number }>('SELECT id, name, stock FROM products WHERE is_active=1 AND stock IS NOT NULL AND stock<=3 ORDER BY stock LIMIT 5'),
    getSettings(),
  ]);
  const t = n!;
  const by = new Map(sales.map((x) => [x.d, x]));
  const days: Day[] = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.parse(t.now.slice(0, 10)) - (13 - i) * 86400_000).toISOString().slice(0, 10);
    return { d, label: niceDate(d).slice(0, -5), v: by.get(d)?.v ?? 0, orders: by.get(d)?.n ?? 0 };
  });
  const top = scale(Math.max(...days.map((d) => d.v)));
  const todo = [
    { done: !!s.whatsapp, t: 'Add your WhatsApp number', d: 'Chat buttons need it.', u: '/admin/settings#s-whatsapp' },
    { done: !!s.upi_id, t: 'Add your UPI ID', d: 'Orders then show a QR code for the exact amount.', u: '/admin/settings#s-upi_id' },
    { done: t.nofile === 0, t: 'Upload product files', d: `${t.nofile} download ${t.nofile === 1 ? 'product has' : 'products have'} no file yet.`, u: '/admin/products?show=nofile' },
  ].filter((x) => !x.done);
  return (
    <>
      <Head title={`Hello, ${me.name.split(' ')[0]}`} sub={niceDate(t.now)}><Link className="btn" href="/admin/products/new"><Icon n="plus" s={19} />Add product</Link></Head>
      {todo.length > 0 && <section className="setup"><h2>Finish setting up</h2><ul>{todo.map((x) => <li key={x.t}><Link href={x.u}><span><b>{x.t}</b>{x.d}</span><Icon n="right" s={20} /></Link></li>)}</ul></section>}
      <ul className="kpis">
        <li><Link href="/admin/orders?show=check"><span>Payments to check</span><b>{t.checking}</b></Link></li>
        <li><Link href="/admin/bookings?show=new"><span>New bookings</span><b>{t.fresh}</b></Link></li>
        <li><div><span>Sales today</span><b>{money(t.today)}</b></div></li>
        <li><div><span>Sales this month</span><b>{money(t.month)}</b></div></li>
      </ul>
      <section className="box"><h2>Paid sales, last 14 days</h2>
        <SalesChart days={days} top={top} ticks={[0, 0.5, 1].map((k) => ({ v: top * k, t: money(top * k) }))} /></section>
      <div className="two">
        <section className="box"><div className="bh"><h2>Latest orders</h2><Link href="/admin/orders">All orders</Link></div>
          {orders.length ? <ul className="mini">{orders.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`}><span><b>{o.name}</b>{o.order_no}, {niceDate(o.created_at)}</span><span className="r"><b>{money(o.total)}</b>{o.status === 'cancelled' ? <span className="pill grey">Cancelled</span> : <Pay s={o.payment_status} />}</span></Link></li>)}</ul> : <Empty icon="cart" title="No orders yet">New orders appear here.</Empty>}</section>
        <section className="box"><div className="bh"><h2>Latest bookings</h2><Link href="/admin/bookings">All bookings</Link></div>
          {bookings.length ? <ul className="mini">{bookings.map((b) => <li key={b.id}><Link href={`/admin/bookings/${b.id}`}><span><b>{b.service_name}</b>{b.name}, {niceDate(b.created_at)}</span><BookingState s={b.status} /></Link></li>)}</ul> : <Empty icon="clock" title="No bookings yet">New bookings appear here.</Empty>}</section>
      </div>
      {low.length > 0 && <section className="box"><h2>Low stock</h2><ul className="mini">{low.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`}><b>{p.name}</b><span className={`pill ${p.stock < 1 ? 'bad' : 'warn'}`}>{p.stock < 1 ? 'Sold out' : `${p.stock} left`}</span></Link></li>)}</ul></section>}
    </>
  );
}
