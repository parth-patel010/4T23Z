'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { SERVICE_TYPES } from '@/lib/shared';
import type { Category, Service, ServiceType } from '@/lib/types';
import { CatPic } from './CatPic';
import { Icon } from './Icon';
import { useShop } from './ShopProvider';

const TYPES = Object.entries(SERVICE_TYPES) as [ServiceType, (typeof SERVICE_TYPES)[ServiceType]][];

export function Header({ cats, types, docs, shop }: { cats: Category[]; types: ServiceType[]; docs: Service[]; shop: string }) {
  const path = usePathname();
  const { count, setDrawer } = useShop();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [sub, setSub] = useState(''); // the group opened in the phone menu
  const [shut, setShut] = useState(false); // closes the hover menu after a click
  const groups: { name: string; url: string; items: { url: string; name: string; note: string; pic: ReactNode; subs?: Category[] }[] }[] = [
    { name: 'Shop', url: '/shop', items: cats.filter((c) => !c.parent_id).map((c) => ({ url: `/shop?cat=${c.slug}`, name: c.name, note: c.tagline, pic: <CatPic c={c} s={21} />, subs: cats.filter((x) => x.parent_id === c.id) })) },
    { name: 'Services', url: '/services', items: [...TYPES.filter(([k]) => k !== 'document' && types.includes(k)).map(([k, t]) => ({ url: `/services#${k}`, name: t.label, note: t.blurb, pic: <Icon n={t.icon} s={21} /> })), { url: '/book', name: 'Book a service', note: 'Fill the form and track the work online.', pic: <Icon n="check" s={21} /> }] },
    ...(docs.length ? [{ name: 'Documents', url: '/services#document', items: docs.slice(0, 7).map((d) => ({ url: `/book?service=${d.slug}`, name: d.name, note: '', pic: <Icon n="doc" s={21} /> })) }] : []),
  ];
  const on = (p: string) => (path === p || path.startsWith(p + '/') ? { 'aria-current': 'page' as const } : {});
  const leave = () => { setMenu(false); setShut(true); (document.activeElement as HTMLElement | null)?.blur(); };
  useEffect(() => {
    document.body.classList.toggle('lock', menu);
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setMenu(false); };
    addEventListener('keydown', esc);
    return () => { removeEventListener('keydown', esc); document.body.classList.remove('lock'); };
  }, [menu]);

  return (
    <header className="top">
      <div className="wrap top-row">
        <Link className="logo" href="/" prefetch><Image src="/img/logo.png" alt={`${shop}, home`} width={900} height={221} sizes="410px" loading="eager" /></Link>
        <nav className={`nav${menu ? ' on' : ''}${shut ? ' shut' : ''}`} id="nav" aria-label="Main" onPointerLeave={() => setShut(false)} onFocus={(ev) => { if (ev.target.matches(':focus-visible')) setShut(false); }} onClick={(ev) => { if ((ev.target as HTMLElement).closest('a')) leave(); }}>
          <button className="nav-find" type="button" onClick={() => { setMenu(false); setSearch(true); }}><Icon n="search" s={20} />Search products</button>
          <Link href="/" prefetch {...(path === '/' ? { 'aria-current': 'page' as const } : {})}>Home</Link>
          <Link className="nav-csc" href="/csc-special"><Icon n="spark" s={20} />CSC Special</Link>
          {groups.map((g) => (
            <div className={`nav-item${sub === g.name ? ' open' : ''}`} key={g.name}>
              <Link href={g.url} prefetch {...on(g.url)}>{g.name} <Icon n="down" s={16} /></Link>
              <button type="button" className="nav-more" aria-label={`${g.name}: show more`} aria-expanded={sub === g.name} onClick={() => setSub(sub === g.name ? '' : g.name)}><Icon n="down" s={20} /></button>
              <div className="drop"><div>{g.items.map((x) => <Fragment key={x.url}><Link href={x.url}><i>{x.pic}</i><span><b>{x.name}</b>{x.note}</span></Link>{!!x.subs?.length && <p className="drop-sub">{x.subs.map((c) => <Link key={c.id} href={`/shop?cat=${c.slug}`}>{c.name}</Link>)}</p>}</Fragment>)}</div></div>
            </div>
          ))}
          <Link href="/tools" prefetch {...on('/tools')}>Free tools</Link>
          <Link href="/track" prefetch {...on('/track')}>Track order</Link>
          <Link href="/contact" prefetch {...on('/contact')}>Contact</Link>
        </nav>
        <div className="top-act">
          <button className="ib find-b" type="button" onClick={() => setSearch(true)} aria-label="Search products"><Icon n="search" /></button>
          <button className="ib" type="button" onClick={() => setDrawer(true)} aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}><Icon n="cart" />{count > 0 && <span className="count" key={count}>{count}</span>}</button>
          <Link className="csc" href="/csc-special" prefetch {...on('/csc-special')}><Icon n="spark" s={20} />CSC<span> Special</span></Link>
          <button className="ib burger" type="button" aria-label="Menu" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}><Icon n={menu ? 'x' : 'menu'} /></button>
        </div>
      </div>
      {menu && <div className="veil" onClick={() => setMenu(false)} />}
      {search && <Search close={() => setSearch(false)} />}
    </header>
  );
}

type Hit = { name: string; note: string; img: string; url: string };
function Search({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setHits(null); return; }
    const stop = new AbortController();
    const t = setTimeout(async () => {
      try { setHits((await (await fetch('/api/search?q=' + encodeURIComponent(term), { signal: stop.signal })).json()) as Hit[]); } catch { /* Enter still works */ }
    }, 160);
    return () => { clearTimeout(t); stop.abort(); };
  }, [q]);
  const go = (ev: FormEvent) => { ev.preventDefault(); if (q.trim()) { close(); router.push('/shop?q=' + encodeURIComponent(q.trim())); } };
  return (
    <dialog className="search" ref={ref} onClose={close} onClick={(ev) => { if (ev.target === ev.currentTarget) close(); }} aria-label="Search">
      <form onSubmit={go} role="search">
        <Icon n="search" />
        <input type="search" id="q" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Wedding card, mug, PVC card…" autoComplete="off" aria-label="Search products and services" autoFocus />
        <button className="ib" type="button" onClick={close} aria-label="Close search"><Icon n="x" /></button>
      </form>
      <div className="hits" aria-live="polite">
        {hits?.map((h) => <Link key={h.url} href={h.url} onClick={close}><Image src={h.img} alt="" width={62} height={50} />{h.name}<span>{h.note}</span></Link>)}
        {hits?.length === 0 && <p>Nothing found. Try a shorter word.</p>}
      </div>
    </dialog>
  );
}

export function Dock() {
  const path = usePathname();
  const { wa } = useShop();
  const on = (p: string) => (path === p || (p !== '/' && path.startsWith(p)) ? { 'aria-current': 'page' as const } : {});
  return (
    <>
      <nav className="dock" aria-label="Quick links">
        <Link href="/" {...on('/')}><Icon n="home" />Home</Link>
        <Link href="/shop" {...on('/shop')}><Icon n="grid" />Shop</Link>
        <Link href="/book" {...on('/book')}><Icon n="pen" />Book</Link>
        <Link href="/track" {...on('/track')}><Icon n="truck" />Track</Link>
        <a href={wa('Hello, I need help with ')}><Icon n="whatsapp" />Chat</a>
      </nav>
      <a className="wa" href={wa('Hello, I need help with ')} aria-label="Chat with us"><Icon n="whatsapp" s={28} /></a>
    </>
  );
}
