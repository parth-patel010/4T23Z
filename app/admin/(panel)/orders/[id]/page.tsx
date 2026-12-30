import Image from 'next/image';
import { notFound } from 'next/navigation';
import { OrderForm } from '@/components/admin/forms';
import { Head, OrderState, Pay } from '@/components/admin/parts';
import { PaymentButtons } from '@/components/admin/ui';
import { Icon } from '@/components/Icon';
import { requireAdmin } from '@/lib/auth';
import { checkOnline } from '@/lib/cashfree';
import { getOrderItems } from '@/lib/data';
import { row, rows } from '@/lib/db';
import { money, niceDate, waLink } from '@/lib/shared';
import type { Order } from '@/lib/types';

export const metadata = { title: 'Order' };
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const get = () => row<Order>('SELECT * FROM orders WHERE id=?', [Number(id)]);
  let o = (/^\d{1,9}$/.test(id) && (await get())) || notFound();
  if (await checkOnline(o)) o = (await get()) ?? o;
  const [items, same] = await Promise.all([getOrderItems(o.id), o.utr ? rows<{ id: number; order_no: string }>('SELECT id, order_no FROM orders WHERE utr=? AND id<>? LIMIT 3', [o.utr, o.id]) : []]);
  const paid = o.payment_status === 'paid', dead = o.status === 'cancelled', online = paid && o.paid_by === 'online';
  return (
    <>
      <Head title={o.order_no} back={['/admin/orders', 'Orders']} sub={<>{niceDate(o.created_at, true)} <OrderState s={o.status} /></>}>
        <a className="btn ghost" href={`/order/${o.token}`} target="_blank"><Icon n="eye" s={19} />Customer view</a></Head>
      <div className="split"><div className="col">
        <section className={`box${o.payment_status === 'submitted' && !dead ? ' hot' : ''}`}><div className="bh"><h2>Payment</h2><Pay s={o.payment_status} /></div>
          <dl className="facts"><div><dt>Amount</dt><dd><b className="big">{money(o.total)}</b></dd></div>{(o.utr || !o.gateway_id) && <div><dt>UTR number</dt><dd><b className="big">{o.utr || 'Not sent yet'}</b></dd></div>}{o.gateway_id && <div><dt>Cashfree order</dt><dd>{o.gateway_id}</dd></div>}{o.paid_at && <div><dt>Confirmed</dt><dd>{niceDate(o.paid_at, true)}</dd></div>}</dl>
          {same.length > 0 && <p className="note bad">The same UTR number was used for {same.map((x) => x.order_no).join(', ')}. Check it carefully.</p>}
          {online && <p className="fh">Cashfree confirmed this payment. {dead ? 'The order is cancelled, so refund it in the Cashfree dashboard.' : 'To return the money, make a refund in the Cashfree dashboard.'}</p>}
          {!paid && !dead && o.gateway_id && !o.utr && <p className="fh">The customer opened the online payment page but has not paid. This changes by itself when they do.</p>}
          {!dead && !online && <><p className="fh">{paid ? 'Downloads are open for this customer.' : 'Look for this UTR number and amount in your bank or UPI app. Downloads open after you confirm.'}</p><div className="acts"><PaymentButtons id={o.id} total={money(o.total)} paid={paid} /></div></>}</section>
        <section className="box"><h2>Items</h2>
          <ul className="items">{items.map((i) => <li key={i.id}><Image src={i.image || '/img/mark.png'} alt="" width={60} height={48} /><span><b>{i.name}</b>{i.kind === 'digital' ? (i.ready ? `Download, opened ${i.downloads} ${i.downloads === 1 ? 'time' : 'times'}` : 'Download, no file added yet') : `${i.qty} x ${money(i.price)}, by courier`}</span><b>{money(i.price * i.qty)}</b></li>)}</ul>
          <dl className="sum"><div><dt>Items</dt><dd>{money(o.subtotal)}</dd></div><div><dt>Delivery</dt><dd>{o.delivery ? money(o.delivery) : 'Free'}</dd></div><div><dt>Total</dt><dd>{money(o.total)}</dd></div></dl></section>
      </div><div className="col">
        <section className="box"><h2>Customer</h2><p><b>{o.name}</b></p><p><a href={`tel:+91${o.mobile}`}>{o.mobile}</a></p>{o.email && <p><a href={`mailto:${o.email}`}>{o.email}</a></p>}{o.address && <p className="pre">{o.address}</p>}
          <a className="btn ghost wide" target="_blank" rel="noopener" href={waLink(o.mobile, `Hello ${o.name}, about your order ${o.order_no} from Garg Online.`)}><Icon n="whatsapp" s={20} />Message on WhatsApp</a></section>
        <OrderForm o={o} /></div></div>
    </>
  );
}
