'use client';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Special } from '@/lib/types';
import { Icon } from './Icon';

const Download = ({ p, className }: { p: Special; className: string }) => <a className={className} href={`/csc-special/${p.id}`} download rel="nofollow" aria-label={`Download ${p.title}`}><Icon n="download" s={19} />Download</a>;

/** Picture cards with a large view. `bare` leaves out the search and filters, for the home page. */
export function Specials({ list, bare = false }: { list: Special[]; bare?: boolean }) {
  const [topic, setTopic] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Special | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  const topics = useMemo(() => [...new Set(list.map((p) => p.topic).filter(Boolean))], [list]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = list.filter((p) => (!topic || p.topic === topic) && words.every((w) => `${p.title} ${p.title_hi} ${p.topic}`.toLowerCase().includes(w)));
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);
  return (
    <>
      {!bare && <div className="filters">
        <div className="chips" role="group" aria-label="Filter pictures">{['', ...topics].map((t) => <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t || 'All'}</button>)}</div>
        <label className="find"><Icon n="search" s={20} /><input type="search" id="find" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="PAN, Aadhaar, rate list…" aria-label="Search pictures" autoComplete="off" /></label>
      </div>}
      <div className={`specs${bare ? ' bare' : ''}`}>{shown.map((p, i) => (
        <article className="spec" id={bare ? undefined : `p${p.id}`} key={p.id}>
          <button type="button" className="spec-pic" onClick={() => setOpen(p)} aria-label={`See ${p.title} large`}><Image src={p.image} alt="" width={600} height={800} sizes="(max-width: 820px) 46vw, 290px" loading={i < 4 && !bare ? 'eager' : 'lazy'} /><span><Icon n="eye" s={20} /></span></button>
          <h3>{p.title}</h3>{p.title_hi && <p className="hi" lang="hi">{p.title_hi}</p>}
          <Download p={p} className="btn sm" />
        </article>
      ))}</div>
      {!shown.length && <div className="empty"><h2>No picture found</h2><p>Try a shorter word or choose All.</p></div>}
      {open && <dialog className="buy look" ref={box} aria-label={open.title} onClose={() => setOpen(null)} onClick={(ev) => { if (ev.target === ev.currentTarget) box.current?.close(); }}>
        <div className="buy-in"><div className="buy-head"><h2>{open.title}</h2><button className="ib" type="button" aria-label="Close" onClick={() => box.current?.close()}><Icon n="x" /></button></div>
          <Image src={open.image} alt={open.title_hi || open.title} width={1000} height={1414} sizes="(max-width: 560px) 92vw, 460px" /><Download p={open} className="btn big" /></div>
      </dialog>}
    </>
  );
}
