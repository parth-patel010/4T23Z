import { ViewTransition, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { isFree, money, off } from '@/lib/shared';
import type { Card, Review, Settings } from '@/lib/types';
import { CardButtons } from './Cart';

/** Wraps every page so that moving between pages is animated. */
export const PageShell = ({ children }: { children: ReactNode }) => <ViewTransition enter="page-in" exit="page-out" default="none"><main id="main">{children}</main></ViewTransition>;
/** The same picture on the card and on the product page: the browser moves one into the other. */
export const Morph = ({ id, children }: { id: number; children: ReactNode }) => <ViewTransition name={`product-${id}`} share="morph" default="none">{children}</ViewTransition>;

export const Price = ({ p }: { p: { kind: string; mrp: number; price: number } }) => <span className="price"><b>{isFree(p) ? 'Free' : money(p.price)}</b>{off(p) > 0 && <s aria-label={`Old price ${money(p.mrp)}`}>{money(p.mrp)}</s>}</span>;

export function ProductCard({ p, eager = false }: { p: Card; eager?: boolean }) {
  const href = `/product/${p.slug}`;
  return (
    <article className="card">
      <Link className="card-pic" href={href} tabIndex={-1} aria-hidden>
        <Morph id={p.id}><Image src={p.image || '/img/mark.png'} alt="" width={1000} height={800} sizes="(max-width: 820px) 46vw, (max-width: 1120px) 31vw, 300px" loading={eager ? 'eager' : 'lazy'} /></Morph>
        {off(p) > 0 && <span className="tag"><i>{off(p)}% off</i></span>}
      </Link>
      <div className="card-body">
        {p.format && <span className="fmt">{p.format}</span>}
        <h3><Link href={href}>{p.name}</Link></h3>
        {p.name_hi && <p className="hi" lang="hi">{p.name_hi}</p>}
        <Price p={p} />
        <CardButtons p={p} />
      </div>
    </article>
  );
}
export const Stars = ({ n }: { n: number }) => <p className="stars" role="img" aria-label={`${n} out of 5`}>{'★'.repeat(n)}<i>{'★'.repeat(5 - n)}</i></p>;
export const ReviewCard = ({ r }: { r: Review }) => (
  <figure><Stars n={r.rating} /><blockquote>{r.body}</blockquote><figcaption><b>{r.name}</b>{[r.place, r.product].filter(Boolean).join(', ')}</figcaption></figure>
);
/** Plain text to paragraphs: "## " makes a heading, "- " makes a list. No HTML is accepted. */
/** Who runs the shop. Payment companies look for this on the footer, contact and policy pages. */
export function Business({ s, short = false }: { s: Settings; short?: boolean }) {
  const phone = s.phone || s.whatsapp;
  const link = /^https?:\/\//i.test(s.website ?? '');
  return (
    <dl className="biz">
      <div className="biz-name"><dt>Business name</dt><dd>{s.legal_name || s.shop_name || 'Garg Online'}</dd></div>
      {s.owner && <div><dt>Owned &amp; Operated by</dt><dd><b>{s.owner}</b></dd></div>}
      {s.website && <div><dt>Website</dt><dd>{link ? <a href={s.website}>{s.website}</a> : s.website}</dd></div>}
      {!short && s.address && <div><dt>Business Address</dt><dd>{s.address}</dd></div>}
      {!short && s.email && <div><dt>Email</dt><dd><a href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
      {!short && phone && <div><dt>Contact</dt><dd><a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></dd></div>}
    </dl>
  );
}

export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let para: string[] = [], list: string[] = [];
  const flush = () => {
    if (para.length) out.push(<p key={out.length}>{para.map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</p>);
    if (list.length) out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{l}</li>)}</ul>);
    para = []; list = [];
  };
  for (const l of text.split(/\r?\n/)) {
    if (!l.trim()) flush();
    else if (l.startsWith('## ')) { flush(); out.push(<h2 key={out.length}>{l.slice(3)}</h2>); }
    else if (l.startsWith('- ')) { if (para.length) flush(); list.push(l.slice(2)); }
    else { if (list.length) flush(); para.push(l); }
  }
  flush();
  return <>{out}</>;
}
