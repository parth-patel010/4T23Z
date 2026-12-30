'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { payOnline } from '@/app/(shop)/actions';
import { Icon } from './Icon';
import { useShop } from './ShopProvider';

type Cashfree = { checkout: (o: { paymentSessionId: string; redirectTarget: '_self' }) => Promise<{ error?: { message?: string } } | undefined> };
declare global { interface Window { Cashfree?: (o: { mode: string }) => Cashfree } }

/** Cashfree's own script, loaded only when somebody pays. Card and UPI details are typed on their page, never on ours. */
const sdk = () => new Promise<void>((ok, no) => {
  if (window.Cashfree) return ok();
  const s = document.createElement('script');
  s.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
  s.onload = () => (window.Cashfree ? ok() : no(new Error('sdk')));
  s.onerror = () => { s.remove(); no(new Error('sdk')); };
  document.head.append(s);
});

/** Opens the payment page for an order. Gives back a message when it could not. */
export function usePay() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // Coming back with the browser's Back button can show this page exactly as it was left
  useEffect(() => { const f = (ev: PageTransitionEvent) => { if (ev.persisted) location.reload(); }; addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []);
  const pay = useCallback(async (token: string): Promise<string> => {
    setBusy(true);
    const page = `/order/${token}`;
    try {
      const [r] = await Promise.all([payOnline(token), sdk()]);
      if (r.paid) { router.push(page); router.refresh(); setBusy(false); return ''; }
      if (!r.session) { setBusy(false); return r.error ?? 'The payment page did not open. Please try again.'; }
      if (location.pathname !== page) history.replaceState(null, '', page); // Back from the payment page leads to the order
      const out = await window.Cashfree!({ mode: r.mode! }).checkout({ paymentSessionId: r.session, redirectTarget: '_self' });
      if (!out?.error) return '';
      console.error(out.error.message);
    } catch { /* told below */ }
    setBusy(false);
    return 'The payment page did not open. Check your internet and try again.';
  }, [router]);
  return { busy, pay };
}

export function PayButton({ token, children }: { token: string; children: React.ReactNode }) {
  const { say } = useShop();
  const { busy, pay } = usePay();
  return <button type="button" className="btn big pay-on" disabled={busy} aria-busy={busy} onClick={async () => { const e = await pay(token); if (e) say(e); }}>{busy ? <Icon n="spin" s={20} className="spin" /> : <Icon n="lock" s={20} />}{busy ? 'Opening secure payment' : children}</button>;
}
