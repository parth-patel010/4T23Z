'use client';
import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { deliveryFor, soldOut, waLink } from '@/lib/shared';
import type { Card } from '@/lib/types';

type Bag = Record<string, number>;
export type Line = Card & { qty: number; line: number };
type Toast = { id: number; msg: string; cart?: boolean };
type Buy = { p: Card; qty: number };
type Shop = {
  lines: Line[]; ready: boolean; count: number; totals: { sub: number; delivery: number; total: number; physical: boolean };
  add: (p: Card, qty?: number) => void; setQty: (p: Card, qty: number) => void; remove: (id: number) => void; clear: () => void; refresh: () => Promise<void>;
  drawer: boolean; setDrawer: (v: boolean) => void; buy: Buy | null; setBuy: (b: Buy | null) => void; online: boolean; orderText: string; say: (msg: string) => void; wa: (text?: string) => string;
};
const Ctx = createContext<Shop | null>(null);
export const useShop = () => useContext(Ctx)!;

/* The cart lives in this browser. Prices always come from the server. */
const KEY = 'garg-cart';
const subs = new Set<() => void>();
let memory: string | null = null;
const read = () => { if (memory === null) { try { memory = localStorage.getItem(KEY) ?? '{}'; } catch { memory = '{}'; } } return memory; };
const write = (b: Bag) => { memory = JSON.stringify(b); try { localStorage.setItem(KEY, memory); } catch { /* private mode: keep it in memory */ } subs.forEach((f) => f()); };
const subscribe = (f: () => void) => {
  const other = (ev: StorageEvent) => { if (ev.key === KEY) { memory = null; f(); } };
  subs.add(f); addEventListener('storage', other);
  return () => { subs.delete(f); removeEventListener('storage', other); };
};
const parse = (raw: string): Bag => {
  try { return Object.fromEntries(Object.entries(JSON.parse(raw) as Bag).filter(([k, v]) => /^\d+$/.test(k) && Number.isInteger(v) && v > 0)); } catch { return {}; }
};
const max = (p: Card) => (p.kind === 'digital' ? 1 : Math.min(99, p.stock ?? 99));

export function ShopProvider({ children, whatsapp, orderText, online, charge, freeAbove }: { children: ReactNode; whatsapp: string; orderText: string; online: boolean; charge: number; freeAbove: number }) {
  const raw = useSyncExternalStore(subscribe, read, () => '{}');
  const bag = useMemo(() => parse(raw), [raw]);
  const [cards, setCards] = useState<Record<string, Card>>({});
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [buy, setBuy] = useState<Buy | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const refresh = useCallback(async () => {
    const now = parse(read());
    const ids = Object.keys(now);
    if (!ids.length) { setReady(true); return; }
    try {
      const r = await fetch('/api/cart?ids=' + ids.join(','));
      if (!r.ok) throw new Error();
      const list = (await r.json()) as Card[];
      setCards((c) => ({ ...c, ...Object.fromEntries(list.map((p) => [p.id, p])) }));
      // Drop products that are gone, and lower quantities that are no longer in stock
      const latest = parse(read());
      const next: Bag = {};
      for (const [id, q] of Object.entries(latest)) {
        const p = list.find((x) => String(x.id) === id);
        if (!p && !ids.includes(id)) next[id] = q;
        else if (p && !soldOut(p)) next[id] = Math.min(q, max(p));
      }
      if (JSON.stringify(next) !== JSON.stringify(latest)) write(next);
      setReady(true);
    } catch { /* offline: keep what we have */ }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const show = useCallback((msg: string, cart = false) => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), msg, cart });
    timer.current = setTimeout(() => setToast(null), 3800);
  }, []);
  const value = useMemo<Shop>(() => {
    const lines = Object.entries(bag).flatMap(([id, qty]) => (cards[id] ? [{ ...cards[id], qty, line: Math.round(cards[id].price * qty * 100) / 100 }] : []));
    const sub = Math.round(lines.reduce((s, l) => s + l.line, 0) * 100) / 100;
    const physical = lines.some((l) => l.kind === 'physical');
    const delivery = deliveryFor(sub, physical, charge, freeAbove);
    const setQty = (p: Card, qty: number) => { setCards((c) => ({ ...c, [p.id]: p })); write({ ...parse(read()), [p.id]: Math.max(1, Math.min(max(p), Math.floor(qty) || 1)) }); };
    return {
      lines, ready, count: Object.keys(bag).length, totals: { sub, delivery, total: sub + delivery, physical }, drawer, setDrawer, buy, setBuy, online, orderText, refresh, setQty,
      add: (p, qty = 1) => setQty(p, (parse(read())[p.id] ?? 0) + qty),
      remove: (id) => { const b = parse(read()); delete b[id]; write(b); },
      clear: () => write({}),
      say: (m) => show(m),
      wa: (text) => waLink(whatsapp, text),
    };
  }, [bag, cards, ready, drawer, buy, online, orderText, refresh, show, charge, freeAbove, whatsapp]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className={`toast${toast ? ' on' : ''}`} role="status" aria-live="polite">{toast?.msg}{toast?.cart && <Link href="/cart">View cart</Link>}</div>
    </Ctx.Provider>
  );
}
