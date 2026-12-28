import Link from 'next/link';
import { Empty, Head, like, one, OrderState, Pager, Pay, PER, Tools, type Query } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';
import { count, rows } from '@/lib/db';
import { money, niceDate } from '@/lib/shared';
import type { Order } from '@/lib/types';

export const metadata = { title: 'Orders' };
const SHOW: Record<string, [string, string]> = { '': ['All', '1=1'], check: ['Check payment', "o.payment_status='submitted' AND o.status<>'cancelled'"], send: ['To send', "o.payment_status='paid' AND o.status IN ('new','processing')"], unpaid: ['Not paid', "o.payment_status IN ('pending','rejected') AND o.status<>'cancelled'"], done: ['Completed', "o.status='completed'"], cancelled: ['Cancelled', "o.status='cancelled'"] };
export default async function Orders({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin();
  const sp = await searchParams, q = one(sp.q), tab = Object.hasOwn(SHOW, one(sp.show)) ? one(sp.show) : '', page = Math.max(1, Math.min(9999, Number.parseInt(one(sp.page)) || 1));
  const where = `WHERE ${SHOW[tab][1]}${q ? ' AND (o.order_no LIKE ? OR o.name LIKE ? OR o.mobile LIKE ? OR o.utr LIKE ?)' : ''}`, p = q ? Array<string>(4).fill(like(q)) : [];
  const [list, total] = await Promise.all([
    rows<Order & { items: string }>(`SELECT o.*, (SELECT GROUP_CONCAT(i.name SEPARATOR ', ') FROM order_items i WHERE i.order_id=o.id) AS items FROM orders o ${where} ORDER BY o.id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, p),
    count(`SELECT COUNT(*) FROM orders o ${where}`, p),
  ]);
  return (
    <>
      <Head title="Orders" sub={`${total} ${total === 1 ? 'order' : 'orders'}`} />
      <Tools path="/admin/orders" tabs={Object.entries(SHOW).map(([k, v]) => [k, v[0]])} tab={tab} q={q} hint="Order number, name, mobile or UTR" />
      {list.length ? <div className="box flush"><table className="list"><thead><tr><th>Order</th><th>Customer</th><th className="r">Total</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{list.map((o) => <tr key={o.id}>
          <td className="main"><Link href={`/admin/orders/${o.id}`}><span><b>{o.order_no}</b><span className="cut">{o.items}</span></span></Link></td>
          <td data-l="Customer">{o.name}<small>{o.mobile}</small></td><td className="r" data-l="Total"><b>{money(o.total)}</b></td>
          <td data-l="Payment"><Pay s={o.payment_status} /></td><td data-l="Status"><OrderState s={o.status} /></td><td data-l="Date">{niceDate(o.created_at)}</td></tr>)}</tbody></table></div>
        : <div className="box"><Empty icon="cart" title="No orders here">{q ? 'Try another word.' : 'Orders from the website appear here.'}</Empty></div>}
      <Pager path="/admin/orders" page={page} total={total} keep={{ show: tab, q }} />
    </>
  );
}
