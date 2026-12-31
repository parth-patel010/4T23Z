import Image from 'next/image';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { PageShell } from '@/components/bits';
import { UtrForm } from '@/components/forms';
import { Icon } from '@/components/Icon';
import { PayButton } from '@/components/PayOnline';
import { Chat, Copy, Watch } from '@/components/widgets';
import { checkOnline, gateway } from '@/lib/cashfree';
import { getOrder, getOrderItems, getSettings } from '@/lib/data';
import { money, niceDate, PAY_STATUS } from '@/lib/shared';

export const metadata = { title: 'Your order', robots: { index: false, follow: false } };
type Props = { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function OrderPage({ params, searchParams }: Props) {
  const { token } = await params;
  let o = (await getOrder(token)) ?? notFound();
  if (await checkOnline(o)) o = (await getOrder(token)) ?? notFound();
  const back = (await searchParams).online === '1' && !!o.gateway_id; // just returned from the payment page
  const [items, s] = await Promise.all([getOrderItems(o.id), getSettings()]);
  const paid = o.payment_status === 'paid';
  const dead = o.status === 'cancelled';
  const physical = items.some((i) => i.kind === 'physical');
  const steps = physical ? ['Order placed', 'Payment confirmed', 'Shipped', 'Delivered'] : ['Order placed', 'Payment confirmed'];
  const stage = o.status === 'completed' ? 3 : o.status === 'shipped' ? 2 : paid ? 1 : 0;
  const online = gateway && o.total >= 1;
  const upi = s.upi_id;
  const pay = `upi://pay?pa=${encodeURIComponent(upi ?? '')}&pn=${encodeURIComponent(s.upi_name || s.shop_name || '')}&am=${o.total.toFixed(2)}&cu=INR&tn=${o.order_no}`;
  const qr = upi && !paid && !dead ? await QRCode.toString(pay, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#00104f', light: '#ffffff' } }) : '';
  const hello = [`Hello, this is about my order ${o.order_no}.`, '', ...items.map((i) => `${i.name}${i.qty > 1 ? ` x ${i.qty}` : ''}`), `Total: ${money(o.total)}`, `Payment: ${PAY_STATUS[o.payment_status]}`, `Name: ${o.name}`].join('\n');
  return (
    <PageShell>
      {!paid && !dead && (back ? <Watch every={6} /> : o.payment_status === 'submitted' && <Watch every={15} />)}
      <section className="page-top"><div className="wrap"><h1>{paid && !dead && <span className="tick"><Icon n="check" s={34} /></span>}{dead ? 'Order cancelled' : paid ? (o.total ? 'Payment confirmed' : 'Order confirmed') : o.payment_status === 'submitted' ? 'We are checking your payment' : back ? 'Payment not completed yet' : online ? 'Order placed. Now pay' : 'Order placed. Now pay by UPI'}</h1>
        <p>Order <b>{o.order_no}</b>, {niceDate(o.created_at, true)}. Save this page, or use Track order with your mobile number.</p></div></section>
      <section className="band slim"><div className="wrap">
        {!dead && <ol className="prog">{steps.map((x, i) => <li key={x} className={i <= stage ? 'done' : ''}>{x}</li>)}</ol>}
        <div className="wa-bar"><Icon n="whatsapp" s={34} /><p><b>{dead ? 'Questions about this order?' : 'Talk to us about this order'}</b>Your order number and items are already in the message.</p><Chat className="btn big wa-btn" text={hello} tab>Contact on WhatsApp</Chat></div>
        {o.admin_note && <p className="note">{o.admin_note}</p>}
        <div className="co">
          <div>
            {!paid && !dead && online && (
              <div className="panel pay one pay-now"><div><h2>Pay {money(o.total)}</h2>
                <p>{back ? 'If money left your account, wait a moment. This page updates by itself. If not, you can try again.' : 'Pay by UPI, card or net banking on Cashfree’s secure page. Your order is confirmed at once.'}</p>
                <p className="acts"><PayButton token={o.token}>{back ? 'Try again' : `Pay ${money(o.total)} online`}</PayButton></p></div></div>
            )}
            {!paid && !dead && (!online || upi || o.utr) && (
              <div className={`panel pay${upi ? '' : ' one'}`}>
                {o.payment_status === 'rejected' && <p className="note bad full">We could not find a payment with that number. Please check it and send it again.</p>}
                {upi ? <>
                  <div className="qr" role="img" aria-label={`UPI QR code for ${money(o.total)}`} dangerouslySetInnerHTML={{ __html: qr }} />
                  <div><h2>{online ? 'Or scan to pay' : `Pay ${money(o.total)}`}</h2><p>Scan with any UPI app. The amount is already filled in.</p><p>UPI ID <b>{upi}</b> <Copy text={upi} /></p><p><a className="btn big only-touch" href={pay}>Open UPI app</a></p></div>
                </> : <div><h2>Pay {money(o.total)}</h2><p>Message us with your order number and we will send the payment details.</p><p><Chat className="btn big" text={`Hello, I placed order ${o.order_no} for ${money(o.total)}. Please send payment details.`}>Get payment details</Chat></p></div>}
                <UtrForm token={o.token} utr={o.utr} />
              </div>
            )}
            <ul className="cart-list">{items.map((i) => (
              <li key={i.id}><Image src={i.image || '/img/mark.png'} alt="" width={100} height={80} />
                <div><b>{i.name}</b><span>{i.kind === 'digital' ? 'Download' : `${i.qty} ${i.qty > 1 ? 'pieces' : 'piece'}`}</span></div>
                {i.kind === 'digital' && paid && !dead ? (i.ready ? <a className="btn sm" href={`/download/${o.token}/${i.id}`}><Icon n="download" s={18} /> Download</a> : <Chat className="btn sm ghost" text={`Hello, please send the file for order ${o.order_no}: ${i.name}`}>Ask for file</Chat>) : <i />}
                <b className="num">{money(i.price * i.qty)}</b></li>))}</ul>
          </div>
          <aside className="panel sum"><h2>Summary</h2>
            <dl><div><dt>Items</dt><dd>{money(o.subtotal)}</dd></div>{physical && <div><dt>Delivery</dt><dd>{o.delivery > 0 ? money(o.delivery) : 'Free'}</dd></div>}<div className="tot"><dt>Total</dt><dd>{money(o.total)}</dd></div><div><dt>Payment</dt><dd>{PAY_STATUS[o.payment_status]}{paid && o.paid_by === 'online' && ' online'}</dd></div></dl>
            {o.address && <p className="pre"><b>Deliver to</b>{`\n${o.name}\n${o.address}`}</p>}</aside>
        </div>
      </div></section>
    </PageShell>
  );
}
