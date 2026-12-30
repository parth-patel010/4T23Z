'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { money } from '@/lib/shared';
import { Icon } from './Icon';
import { useShop } from './ShopProvider';

/** Opens after "Buy now": pay online, or order in a WhatsApp chat. */
export function BuyPopup() {
  const { buy, setBuy, setQty, wa, online, orderText, lines } = useShop();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => setBuy(null);
  useEffect(() => {
    if (buy && !ref.current?.open) { ref.current?.showModal(); router.prefetch('/checkout'); }
    if (!buy) ref.current?.close();
  }, [buy, router]);
  // Keep the last product while the popup is closing, so it does not go blank
  const last = useRef(buy);
  if (buy) last.current = buy;
  const b = last.current;
  const others = lines.filter((l) => l.id !== b?.p.id).length;
  const text = b && [orderText, '', b.p.name, `Quantity: ${b.qty}`, `Price: ${money(Math.round(b.p.price * b.qty * 100) / 100)}`, `${location.origin}/product/${b.p.slug}`].join('\n');
  return (
    <dialog className="buy" ref={ref} onClose={close} onClick={(ev) => { if (ev.target === ev.currentTarget) close(); }} aria-labelledby="buy-title">
      {b && (
        <div className="buy-in">
          <div className="buy-head"><h2 id="buy-title">How do you want to buy?</h2><button className="ib" type="button" onClick={close} aria-label="Close"><Icon n="x" /></button></div>
          <p className="buy-item"><Image src={b.p.image || '/img/mark.png'} alt="" width={100} height={80} /><span><b>{b.p.name}</b>{b.qty > 1 && `Quantity ${b.qty}`}</span><b className="num">{money(Math.round(b.p.price * b.qty * 100) / 100)}</b></p>
          <button className="way way-pay" type="button" onClick={() => { setQty(b.p, b.qty); close(); router.push('/checkout'); }}><Icon n="lock" s={28} /><span><b>Pay online</b>{online ? 'UPI, card or net banking' : 'By UPI from any app'}</span><Icon n="right" className="go" /></button>
          <a className="way way-wa" href={wa(text!)} target="_blank" rel="noopener" onClick={close}><Icon n="whatsapp" s={28} /><span><b>Order on WhatsApp</b>Chat with us and order there</span><Icon n="right" className="go" /></a>
          {others > 0 && <p className="hint">Paying online also includes the {others === 1 ? 'other product' : `${others} other products`} in your cart.</p>}
        </div>
      )}
    </dialog>
  );
}
