import Link from 'next/link';
import { BookingState, Empty, Head, like, one, Pager, PER, Tools, type Query } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';
import { count, rows } from '@/lib/db';
import { BOOKING_STATUS, DELIVERY, niceDate } from '@/lib/shared';
import type { Booking } from '@/lib/types';

export const metadata = { title: 'Bookings' };
export default async function Bookings({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin();
  const sp = await searchParams, q = one(sp.q), tab = Object.hasOwn(BOOKING_STATUS, one(sp.show)) ? one(sp.show) : '', page = Math.max(1, Math.min(9999, Number.parseInt(one(sp.page)) || 1));
  const p = [...(tab ? [tab] : []), ...(q ? Array<string>(4).fill(like(q)) : [])];
  const where = `WHERE ${tab ? 'status=?' : '1=1'}${q ? ' AND (booking_no LIKE ? OR name LIKE ? OR mobile LIKE ? OR service_name LIKE ?)' : ''}`;
  const [list, total] = await Promise.all([rows<Booking>(`SELECT * FROM bookings ${where} ORDER BY id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, p), count(`SELECT COUNT(*) FROM bookings ${where}`, p)]);
  return (
    <>
      <Head title="Bookings" sub={`${total} ${total === 1 ? 'booking' : 'bookings'}`} />
      <Tools path="/admin/bookings" tabs={[['', 'All'], ['new', 'New'], ...Object.entries(BOOKING_STATUS).slice(1)] as [string, string][]} tab={tab} q={q} hint="Booking number, name or mobile" />
      {list.length ? <div className="box flush"><table className="list"><thead><tr><th>Service</th><th>Customer</th><th>Delivery</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>{list.map((b) => <tr key={b.id}><td className="main"><Link href={`/admin/bookings/${b.id}`}><span><b>{b.service_name}</b>{b.booking_no}</span></Link></td><td data-l="Customer">{b.name}<small>{b.mobile}</small></td><td data-l="Delivery">{DELIVERY[b.delivery]}</td><td data-l="Status"><BookingState s={b.status} /></td><td data-l="Date">{niceDate(b.created_at)}</td></tr>)}</tbody></table></div>
        : <div className="box"><Empty icon="clock" title="No bookings here">{q ? 'Try another word.' : 'Bookings from the website appear here.'}</Empty></div>}
      <Pager path="/admin/bookings" page={page} total={total} keep={{ show: tab, q }} />
    </>
  );
}
