'use client';
import { useEffect, useSyncExternalStore } from 'react';

type Now = { live: number; visits: number };
let now: Now | null = null;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const KEY = 'garg-visit';
let mine = '';
function visit(): string {
  if (mine) return mine;
  try { mine = sessionStorage.getItem(KEY) ?? ''; } catch { /* private mode */ }
  if (!mine) {
    mine = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem(KEY, mine); } catch { /* private mode */ }
  }
  return mine;
}
/** Tells the server this page is open. The number is random and made new for each visit. */
export function Ping() {
  useEffect(() => {
    const send = async () => {
      if (document.hidden) return;
      try { const r = await fetch('/api/visit', { method: 'POST', body: visit() }); if (r.ok) { now = (await r.json()) as Now; subs.forEach((f) => f()); } } catch { /* offline */ }
    };
    void send();
    const t = setInterval(send, 45_000);
    document.addEventListener('visibilitychange', send);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', send); };
  }, []);
  return null;
}
/** Starts with the number from the server, then follows the real count. */
export function LiveNumber({ k, start }: { k: keyof Now; start: number }) {
  const n = useSyncExternalStore(subscribe, () => now, () => null)?.[k] ?? start;
  return <span className="num-in" key={n}>{n.toLocaleString('en-IN')}</span>;
}
