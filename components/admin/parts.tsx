import Link from 'next/link';
import type { ReactNode } from 'react';
import { BOOKING_STATUS, ORDER_STATUS, PAY_STATUS } from '@/lib/shared';
import type { BookingStatus, OrderStatus, PayStatus } from '@/lib/types';
import { Icon, type IconName } from '../Icon';

export const Head = ({ title, sub, back, children }: { title: string; sub?: ReactNode; back?: [string, string]; children?: ReactNode }) => (
  <header className="ph"><div>{back && <Link className="back" href={back[0]}><Icon n="left" s={18} />{back[1]}</Link>}<h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="ph-act">{children}</div>}</header>
);
export const Empty = ({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) => <div className="empty"><Icon n={icon} s={36} /><b>{title}</b>{children && <p>{children}</p>}</div>;

const PAY_TONE: Record<PayStatus, string> = { pending: 'grey', submitted: 'warn', paid: 'good', rejected: 'bad' };
const TONE: Record<OrderStatus | BookingStatus, string> = { new: 'warn', processing: 'info', in_progress: 'info', waiting: 'warn', shipped: 'info', completed: 'good', cancelled: 'grey' };
export const Pay = ({ s }: { s: PayStatus }) => <span className={`pill ${PAY_TONE[s]}`}>{s === 'submitted' ? 'Check payment' : PAY_STATUS[s]}</span>;
export const OrderState = ({ s }: { s: OrderStatus }) => <span className={`pill ${TONE[s]}`}>{ORDER_STATUS[s]}</span>;
export const BookingState = ({ s }: { s: BookingStatus }) => <span className={`pill ${TONE[s]}`}>{s === 'new' ? 'New' : BOOKING_STATUS[s]}</span>;

export type Query = Record<string, string | string[] | undefined>;
export const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
export const like = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`;
const href = (path: string, o: Record<string, string | number>) => { const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v !== 0).map(([k, v]) => [k, String(v)])).toString(); return p ? `${path}?${p}` : path; };

/** Tabs and a search box above a list. */
export function Tools({ path, tabs, tab, q, hint }: { path: string; tabs: [string, string][]; tab: string; q: string; hint: string }) {
  return (
    <div className="tools">
      {tabs.length > 0 && <nav className="tabs" aria-label="Filter">{tabs.map(([k, l]) => <Link key={k} href={href(path, { show: k, q })} aria-current={tab === k ? 'page' : undefined}>{l}</Link>)}</nav>}
      <form className="find" action={path} role="search">{tab && <input type="hidden" name="show" value={tab} />}<Icon n="search" s={19} /><input type="search" name="q" id="q" defaultValue={q} key={q} placeholder={hint} aria-label={hint} /></form>
    </div>
  );
}
export const PER = 30;
export function Pager({ path, page, total, keep }: { path: string; page: number; total: number; keep: Record<string, string> }) {
  const last = Math.ceil(total / PER);
  if (last < 2) return null;
  return <nav className="pager" aria-label="Pages">{page > 1 ? <Link href={href(path, { ...keep, page: page - 1 })}><Icon n="left" s={18} />Newer</Link> : <span />}<b>Page {page} of {last}</b>{page < last ? <Link href={href(path, { ...keep, page: page + 1 })}>Older<Icon n="right" s={18} /></Link> : <span />}</nav>;
}
