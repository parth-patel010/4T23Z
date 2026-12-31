'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition, useEffect, useRef, useState, ViewTransition, type FormEvent, type ReactNode } from 'react';
import { safeLink } from '@/lib/shared';
import type { Category, Slide } from '@/lib/types';
import { CatPic } from './CatPic';
import { Icon, type IconName } from './Icon';
import { useShop } from './ShopProvider';

export function Hero({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(false);
  const [stopped, setStopped] = useState(false);
  const x0 = useRef<number | null>(null);
  const n = slides.length;
  useEffect(() => {
    if (hold || stopped || n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (!document.hidden) setAt((a) => (a + 1) % n); }, 6500);
    return () => clearInterval(t);
  }, [hold, stopped, n]);
  const go = (i: number) => { setStopped(true); setAt((i + n) % n); };
  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Highlights" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      onTouchStart={(ev) => { x0.current = ev.touches[0].clientX; }} onTouchEnd={(ev) => { const d = ev.changedTouches[0].clientX - (x0.current ?? 0); if (Math.abs(d) > 50) go(at + (d < 0 ? 1 : -1)); }}>
      {slides.map((s, i) => {
        const H = i ? 'h2' : 'h1';
        return (
          <div key={s.id} className={`slide${i === at ? ' on' : ''}`} inert={i !== at}>
            <div className="hero-text">
              {s.hindi && <p className="hero-hi" lang="hi">{s.hindi}</p>}
              <H>{s.title}</H>
              <p className="lead">{s.subtitle}</p>
              <p className="acts">{s.button_text && <Link className="btn big" href={safeLink(s.button_url)}>{s.button_text} <Icon n="right" s={20} /></Link>}<Link className="btn big ghost" href="/services">See services</Link></p>
            </div>
            <div className="hero-pic"><Image src={s.image || '/img/mark.png'} alt="" width={1000} height={1228} sizes="(max-width: 820px) 100vw, 620px" loading={i ? 'lazy' : 'eager'} fetchPriority={i ? 'auto' : 'high'} /></div>
          </div>
        );
      })}
      {n > 1 && <div className="dots">{slides.map((s, i) => <button key={s.id} type="button" aria-label={`Show slide ${i + 1}`} aria-current={i === at ? 'true' : undefined} onClick={() => go(i)} />)}</div>}
    </section>
  );
}

/** Cards are rendered on the server and passed in; this only decides which ones show. */
export function FilterGrid({ cats, cards, title }: { cats: Category[]; title: string; cards: { id: number; cat: number | null; node: ReactNode }[] }) {
  const [cat, setCat] = useState(0);
  const [shown, setShown] = useState(0);
  const pick = (id: number) => { setCat(id); startTransition(() => setShown(id)); };
  return (
    <>
      <div className="head"><h2>{title}</h2>
        <div className="chips" role="group" aria-label="Filter products"><button type="button" aria-pressed={!cat} onClick={() => pick(0)}>All</button>{cats.map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => pick(c.id)}><CatPic c={c} s={19} />{c.name}</button>)}</div>
      </div>
      <ViewTransition key={shown} enter="swap" exit="swap" default="none"><div className="grid">{cards.filter((c) => !shown || c.cat === shown).map((c) => <div className="cell" key={c.id}>{c.node}</div>)}</div></ViewTransition>
    </>
  );
}

export function Gallery({ first, more, name }: { first: ReactNode; more: string[]; name: string }) {
  const [at, setAt] = useState(0);
  return (
    <div className="pd-pics">
      {at === 0 ? first : <Image className="fade" key={at} src={more[at]} alt={`${name}, picture ${at + 1}`} width={1000} height={800} sizes="(max-width: 820px) 94vw, 720px" />}
      {more.length > 1 && <div className="thumbs">{more.map((x, i) => <button key={x} type="button" aria-label={`Picture ${i + 1}`} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)}><Image src={x} alt="" width={92} height={74} /></button>)}</div>}
    </div>
  );
}
export function Copy({ text }: { text: string }) {
  const { say } = useShop();
  return <button type="button" className="copy" onClick={async () => { try { await navigator.clipboard.writeText(text); say('Copied'); } catch { prompt('Copy this:', text); } }}>Copy</button>;
}
export function Share() {
  const { say } = useShop();
  return (
    <button type="button" onClick={async () => {
      const url = location.href;
      try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); say('Link copied'); } } catch { /* closed by the person */ }
    }}><Icon n="share" s={20} /> Share</button>
  );
}
export function Chat({ text, children, className, icon = 'whatsapp', size = 20, tab = false }: { tab?: boolean; text: string; children: ReactNode; className?: string; icon?: IconName | null; size?: number }) {
  const { wa } = useShop();
  return <a className={className} href={wa(text)} {...(tab && { target: '_blank', rel: 'noopener' })}>{icon && <Icon n={icon} s={size} />} {children}</a>;
}
export function ShopFilters({ formats, sorts, format, sort, keep }: { formats: string[]; sorts: [string, string][]; format: string; sort: string; keep: Record<string, string> }) {
  const router = useRouter();
  const go = (k: string, v: string) => router.push('/shop?' + new URLSearchParams(Object.entries({ ...keep, format, sort, [k]: v }).filter(([a, b]) => b && !(a === 'sort' && b === 'popular'))), { scroll: false });
  return (
    <div className="selects">
      {formats.length > 1 || format ? <select aria-label="File format" id="format" value={format} onChange={(ev) => go('format', ev.target.value)}><option value="">Any format</option>{formats.map((f) => <option key={f}>{f}</option>)}</select> : null}
      <select aria-label="Sort by" id="sort" value={sort} onChange={(ev) => go('sort', ev.target.value)}>{sorts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    </div>
  );
}
/** While we check a payment, the order page updates by itself. */
export function Watch({ every }: { every: number }) {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, every * 1000); return () => clearInterval(t); }, [router, every]);
  return null;
}
export type Submit<T> = { busy: boolean; res: T | null; onSubmit: (ev: FormEvent<HTMLFormElement>) => void; reset: () => void };
export function useSubmit<T extends { error?: string }>(action: (f: FormData) => Promise<T>, done?: (r: T, form: HTMLFormElement) => void): Submit<T> {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<T | null>(null);
  return {
    busy, res, reset: () => setRes(null),
    onSubmit: async (ev) => {
      ev.preventDefault();
      if (busy) return;
      const form = ev.currentTarget;
      setBusy(true);
      try { const r = await action(new FormData(form)); setRes(r); done?.(r, form); }
      catch { setRes({ error: 'We could not reach the website. Check your internet and try again.' } as T); }
      finally { setBusy(false); }
    },
  };
}
export const Go = ({ busy, children, className = 'btn big full' }: { busy: boolean; children: ReactNode; className?: string }) => <button className={className} disabled={busy} aria-busy={busy}>{busy && <Icon n="spin" s={20} className="spin" />}{children}</button>;
