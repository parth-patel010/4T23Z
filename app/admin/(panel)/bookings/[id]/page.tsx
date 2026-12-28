import { notFound } from 'next/navigation';
import { BookingUpdate } from '@/components/admin/forms';
import { BookingState, Head } from '@/components/admin/parts';
import { Icon } from '@/components/Icon';
import { requireAdmin } from '@/lib/auth';
import { row } from '@/lib/db';
import { DELIVERY, niceDate, waLink } from '@/lib/shared';
import type { Booking } from '@/lib/types';

export const metadata = { title: 'Booking' };
export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const b = (/^\d{1,9}$/.test(id) && (await row<Booking & { ask: string | null }>('SELECT b.*, s.ask_label AS ask FROM bookings b LEFT JOIN services s ON s.id=b.service_id WHERE b.id=?', [Number(id)]))) || notFound();
  return (
    <>
      <Head title={b.service_name} back={['/admin/bookings', 'Bookings']} sub={<>{b.booking_no}, {niceDate(b.created_at, true)} <BookingState s={b.status} /></>} />
      <div className="split"><section className="box"><h2>Details</h2>
        <dl className="facts"><div><dt>Customer</dt><dd><b>{b.name}</b></dd></div><div><dt>Mobile</dt><dd><a href={`tel:+91${b.mobile}`}>{b.mobile}</a></dd></div><div><dt>Delivery</dt><dd>{DELIVERY[b.delivery]}</dd></div>{b.extra && <div><dt>{b.ask || 'Extra detail'}</dt><dd>{b.extra}</dd></div>}</dl>
        {b.message && <><h3>Message</h3><p className="pre">{b.message}</p></>}
        <div className="acts"><a className="btn ghost" target="_blank" rel="noopener" href={waLink(b.mobile, `Hello ${b.name}, about your booking ${b.booking_no} (${b.service_name}) at Garg Online.`)}><Icon n="whatsapp" s={20} />Message on WhatsApp</a></div></section>
        <BookingUpdate b={b} /></div>
    </>
  );
}
