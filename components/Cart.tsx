'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { isFree, money, soldOut } from '@/lib/shared';
import type { Card } from '@/lib/types';
import { Icon } from './Icon';
import { useShop } from './ShopProvider';

export function CartLines({ small = false }: { small?: boolean }) {
  const { lines, setQty, remove, setDrawer } = useShop();
  return (
    <ul className={`cart-list${small ? ' small' : ''}`}>
      {lines.map((p) => (
        <li key={p.id}>
          <Image src={p.image || '/img/mark.png'} alt="" width={100} height={80} />
          <div><Link href={`/product/${p.slug}`} onClick={() => setDrawer(false)}><b>{p.name}</b></Link><span>{p.kind === 'digital' ? 'Download' : 'Courier delivery'}{p.format && `, ${p.format}`}</span></div>
          {p.kind === 'physical' ? (
            <div className="step" role="group" aria-label={`Quantity of ${p.name}`}>
              <button type="button" onClick={() => (p.qty > 1 ? setQty(p, p.qty - 1) : remove(p.id))} aria-label="One less">−</button><b aria-live="polite">{p.qty}</b>
              <button type="button" onClick={() => setQty(p, p.qty + 1)} disabled={p.qty >= Math.min(99, p.stock ?? 99)} aria-label="One more">+</button>
            </div>
          ) : <i />}
          <b className="num">{money(p.line)}</b>
          <button className="ib" type="button" onClick={() => remove(p.id)} aria-label={`Remove ${p.name}`}><Icon n="trash" s={20} /></button>
        </li>
      ))}
    </ul>
  );
}
export function Totals() {
  const { totals: t } = useShop();
  return (
    <dl>
      <div><dt>Items</dt><dd>{money(t.sub)}</dd></div>
      {t.physical && <div><dt>Delivery</dt><dd>{t.delivery ? money(t.delivery) : 'Free'}</dd></div>}
      <div className="tot"><dt>To pay</dt><dd>{money(t.total)}</dd></div>
    </dl>
  );
}
export function CartDrawer() {
  const { drawer, setDrawer, lines, ready, refresh } = useShop();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (drawer && !ref.current?.open) { ref.current?.showModal(); void refresh(); }
    if (!drawer) ref.current?.close();
  }, [drawer, refresh]);
  return (
    <dialog className="drawer" ref={ref} onClose={() => setDrawer(false)} onClick={(ev) => { if (ev.target === ev.currentTarget) setDrawer(false); }} aria-label="Your cart">
      <div className="drawer-in">
        <div className="drawer-head"><h2>Your cart</h2><button className="ib" type="button" onClick={() => setDrawer(false)} aria-label="Close cart"><Icon n="x" /></button></div>
        {lines.length ? (
          <>
            <div className="drawer-list"><CartLines small /></div>
            <div className="sum"><Totals /><Link className="btn big" href="/checkout" prefetch onClick={() => setDrawer(false)}>Continue to checkout</Link></div>
          </>
        ) : ready && <div className="empty"><h3>Your cart is empty</h3><p>Add a template, a tool or some supplies.</p><p className="acts"><Link className="btn" href="/shop" onClick={() => setDrawer(false)}>Go to the shop</Link></p></div>}
      </div>
    </dialog>
  );
}
export function CardButtons({ p }: { p: Card }) {
  const { add, setBuy, setDrawer, lines } = useShop();
  if (isFree(p)) return <div className="card-act"><a className="btn" href={`/free/${p.id}`} rel="nofollow" aria-label={`Download ${p.name} free`}><Icon n="download" s={19} />Download free</a></div>;
  if (soldOut(p)) return <p className="sold">Out of stock</p>;
  return (
    <div className="card-act">
      <button className="btn buy-now" type="button" aria-haspopup="dialog" onClick={() => setBuy({ p, qty: lines.find((l) => l.id === p.id)?.qty ?? 1 })}>Buy now</button>
      <button className="ib line" type="button" onClick={() => { add(p); setDrawer(true); }} aria-label={`Add ${p.name} to cart`}><Icon n="cart" /></button>
    </div>
  );
}
export function BuyBox({ p }: { p: Card }) {
  const { add, setBuy, setDrawer } = useShop();
  const qty = useRef<HTMLInputElement>(null);
  const n = () => Math.max(1, Math.min(p.stock ?? 99, 99, Math.floor(Number(qty.current?.value)) || 1));
  if (isFree(p)) return <div className="pd-buy"><a className="btn big" href={`/free/${p.id}`} rel="nofollow"><Icon n="download" s={20} />Download free</a></div>;
  if (soldOut(p)) return <p className="note bad">Out of stock right now. Message us to know when it is back.</p>;
  return (
    <div className="pd-buy">
      {p.kind === 'physical' && <label className="qty">Quantity<input ref={qty} id="qty" type="number" inputMode="numeric" defaultValue={1} min={1} max={p.stock ?? 99} /></label>}
      <button className="btn big buy-now" type="button" aria-haspopup="dialog" onClick={() => setBuy({ p, qty: n() })}>Buy now</button>
      <button className="btn big ghost" type="button" onClick={() => { add(p, n()); setDrawer(true); }}><Icon n="cart" s={20} /> Add to cart</button>
    </div>
  );
}
