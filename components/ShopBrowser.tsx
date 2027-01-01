'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { Category, ShopItem } from '@/lib/types';
import { ProductCard } from './bits';
import { CatPic } from './CatPic';
import { FilterBar } from './FilterBar';
import { Icon } from './Icon';

const SORTS: Record<string, [string, (a: ShopItem, b: ShopItem) => number]> = {
  popular: ['Recommended', () => 0],
  new: ['Newest', (a, b) => b.id - a.id],
  low: ['Price: low to high', (a, b) => a.price - b.price],
  high: ['Price: high to low', (a, b) => b.price - a.price],
};
const STEP = 24;

/** The address holds the category, search, format and order, so links, Back and sharing work. All filtering happens here, without waiting for the server. */
export function ShopBrowser({ cats, items }: { cats: Category[]; items: ShopItem[] }) {
  const at = useSearchParams(), get = (k: string) => at.get(k) ?? '';
  const cat = cats.find((c) => c.slug === get('cat')), main = cats.find((c) => c.id === cat?.parent_id) ?? cat;
  const mains = cats.filter((c) => !c.parent_id), subs = main ? cats.filter((c) => c.parent_id === main.id) : [];
  const sort = Object.hasOwn(SORTS, get('sort')) ? get('sort') : 'popular', format = get('format'), urlQ = get('q').slice(0, 60);
  const [q, setQ] = useState(urlQ);
  const [more, setMore] = useState(false); // format and order, behind a button on phones
  const [extra, setExtra] = useState({ on: '', n: 0 });

  const href = (o: Record<string, string>) => {
    const s = new URLSearchParams(Object.entries({ cat: cat?.slug ?? '', q: q.trim(), format, sort: sort === 'popular' ? '' : sort, ...o }).filter(([, v]) => v)).toString();
    return s ? `/shop?${s}` : '/shop';
  };
  const sent = useRef(urlQ);
  const go = (o: Record<string, string>) => { sent.current = o.q ?? q.trim(); if ('q' in o) setQ(o.q); history.pushState(null, '', href(o)); };
  // The search in the header, or Back, changed the words
  useEffect(() => { if (urlQ !== sent.current) { sent.current = urlQ; setQ(urlQ); } }, [urlQ]);
  useEffect(() => {
    if (q.trim() === sent.current) return;
    const t = setTimeout(() => { sent.current = q.trim(); history.replaceState(null, '', href({})); }, 350);
    return () => clearTimeout(t);
  });

  const text = useMemo(() => {
    const name = new Map(cats.map((c) => [c.id, c.name]));
    return new Map(items.map((p) => [p.id, `${p.name} ${p.name_hi} ${p.short_desc} ${p.format} ${name.get(p.category_id ?? 0) ?? ''}`.toLowerCase()]));
  }, [cats, items]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.filter((p) => words.every((w) => text.get(p.id)!.includes(w)));
  const inside = (c?: Category) => (p: ShopItem) => !c || p.category_id === c.id || (!c.parent_id && cats.some((x) => x.id === p.category_id && x.parent_id === c.id));
  const here = found.filter(inside(cat));
  const formats = [...new Set(here.map((p) => p.format).filter(Boolean))].sort();
  const list = here.filter((p) => !format || p.format === format).sort(SORTS[sort][1]);
  const key = `${cat?.id ?? 0}|${words.join(' ')}|${format}|${sort}`, max = STEP + (extra.on === key ? extra.n : 0);

  const chip = (c: Category | undefined, label: string, on: boolean, pic = false) => (
    <a key={c?.id ?? 0} href={href({ cat: c?.slug ?? '', format: '' })} aria-current={on ? 'true' : undefined}
      onClick={(ev: MouseEvent) => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); if (cat !== c || format) go({ cat: c?.slug ?? '', format: '' }); }}>
      {pic && c && <CatPic c={c} s={18} />}{label} <i>{found.filter(inside(c)).length}</i></a>
  );
  return (
    <>
      <section className="page-top low"><div className="wrap"><h1>{cat?.name ?? 'Shop'}</h1><p>{cat?.tagline || main?.tagline || 'Templates, software and printing supplies'}</p></div></section>
      <section className="band slim"><div className="wrap">
        <FilterBar on={cat?.slug ?? ''}>
          <div className={`bar-top${more ? ' more-on' : ''}`}>
            <label className="find"><Icon n="search" s={20} /><input type="search" id="find" value={q} maxLength={60} onChange={(ev) => setQ(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') ev.currentTarget.blur(); }} placeholder={cat ? `Search in ${cat.name}` : 'Search products'} aria-label="Search products" autoComplete="off" enterKeyHint="search" /></label>
            <button type="button" className="ib line bar-more" aria-expanded={more} aria-label="Format and order" onClick={() => setMore(!more)}><Icon n="sliders" s={21} />{(format || sort !== 'popular') && <b />}</button>
            <div className="selects">
              {(formats.length > 1 || format) && <select aria-label="File format" id="format" value={format} onChange={(ev) => go({ format: ev.target.value })}><option value="">Any format</option>{[...new Set([...formats, ...(format ? [format] : [])])].map((f) => <option key={f}>{f}</option>)}</select>}
              <select aria-label="Sort by" id="sort" value={sort} onChange={(ev) => go({ sort: ev.target.value === 'popular' ? '' : ev.target.value })}>{Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
            </div>
          </div>
          <nav className="chips" aria-label="Categories">{chip(undefined, 'All', !cat)}{mains.map((c) => chip(c, c.name, main === c, true))}</nav>
          {main && subs.length > 0 && <nav className="chips subs" aria-label={`Sub-categories of ${main.name}`}>{chip(main, `All ${main.name}`, cat === main)}{subs.map((c) => chip(c, c.name, cat === c))}</nav>}
        </FilterBar>
        <p className="sr" role="status">{list.length} {list.length === 1 ? 'product' : 'products'}</p>
        {list.length ? <div className="grid fade" key={`${cat?.id ?? 0}${format}${sort}`}>{list.slice(0, max).map((p, i) => <ProductCard key={p.id} p={p} eager={i < 4} />)}</div>
          : <div className="empty"><h2>{words.length ? `Nothing found for “${q.trim()}”` : cat ? `New items are coming soon in ${cat.name}` : 'Nothing here yet'}</h2>
            <p>{words.length && cat && found.length ? `${found.length === 1 ? '1 product matches' : `${found.length} products match`} in other categories.` : 'Try another category, or ask us to design it for you.'}</p>
            <p className="acts">{words.length && cat && found.length ? <button type="button" className="btn" onClick={() => go({ cat: '', format: '' })}>Search everywhere</button> : <button type="button" className="btn" onClick={() => go({ cat: '', format: '', q: '' })}>Show everything</button>}<a className="btn ghost" href="/book">Book a design</a></p></div>}
        {list.length > max && <p className="more"><button type="button" className="btn ghost big" onClick={() => setExtra({ on: key, n: max })}>Show more products</button></p>}
      </div></section>
    </>
  );
}
