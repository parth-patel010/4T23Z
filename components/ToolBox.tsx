'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { make, open, type Opts, type Out, type Pic } from '@/lib/image-tools';
import { Icon } from './Icon';

const START: Record<string, Opts> = {
  compress: { kb: '50' }, resize: { w: '600', h: '800', fit: 'cover' }, convert: { type: 'image/jpeg' }, pdf: { page: 'a4' },
  passport: { size: '35x45', sheet: '210x297', zoom: '1', y: '0.3' }, pan: { pan: '213x213x30' },
};

export function ToolBox({ tool }: { tool: string }) {
  const many = tool !== 'passport' && tool !== 'pan';
  const [pics, setPics] = useState<Pic[]>([]);
  const [o, setO] = useState<Opts>(START[tool]);
  const [outs, setOuts] = useState<Out[]>([]);
  const [bad, setBad] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  useEffect(() => {
    if (!pics.length) return;
    let old = false;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const made = await make(tool, pics, o);
        if (old) { made.forEach((m) => URL.revokeObjectURL(m.url)); return; }
        urls.current.forEach((u) => URL.revokeObjectURL(u));
        urls.current = made.map((m) => m.url);
        setOuts(made); setBad('');
      } catch (x) { if (!old) { setOuts([]); setBad(x instanceof Error ? x.message : 'This photo could not be used.'); } }
      finally { if (!old) setBusy(false); }
    }, 160);
    return () => { old = true; clearTimeout(t); };
  }, [tool, pics, o]);

  const load = async (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, many ? 40 : 1);
    if (!files.length) return;
    try { const next = await open(files); setPics(next); setBad(''); } catch (x) { setPics([]); setOuts([]); setBad((x as Error).message); }
  };
  const set = (k: string) => ({ id: `o-${k}`, value: o[k], onChange: (ev: { target: { value: string } }) => setO({ ...o, [k]: ev.target.value }) });
  const Sel = (k: string, label: string, list: [string, string][], full = true): ReactNode => <label className={`f${full ? ' full' : ''}`}>{label}<select {...set(k)}>{list.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;

  return (
    <div className="panel" id="tool">
      <label className={`dropz${over ? ' over' : ''}`} onDragOver={(ev) => { ev.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(ev) => { ev.preventDefault(); setOver(false); void load(ev.dataTransfer.files); }}>
        <input type="file" id="file" accept="image/*" multiple={many} onChange={(ev) => { void load(ev.target.files); ev.target.value = ''; }} />
        <Icon n="image" s={40} />
        <b>{pics.length ? (pics.length === 1 ? pics[0].f.name : `${pics.length} photos chosen`) : `Choose ${tool === 'pdf' ? 'photos' : 'a photo'}`}</b>
        <span>{pics.length ? 'Choose again to change' : `or drop ${tool === 'pdf' ? 'them' : 'it'} here`}</span>
      </label>
      <div className="opts fgrid">
        {tool === 'compress' && <><label className="f">Keep under (KB)<input type="number" min={5} max={5000} {...set('kb')} /></label><div className="f">Common limits<div className="chips">{['20', '50', '100', '200'].map((k) => <button key={k} type="button" aria-pressed={o.kb === k} onClick={() => setO({ kb: k })}>{k} KB</button>)}</div></div></>}
        {tool === 'resize' && <><label className="f">Width (px)<input type="number" min={1} max={8000} {...set('w')} /></label><label className="f">Height (px)<input type="number" min={1} max={8000} {...set('h')} /></label>{Sel('fit', 'Fit', [['cover', 'Fill and crop the edges'], ['contain', 'Show the whole photo on white'], ['stretch', 'Stretch to fit']])}</>}
        {tool === 'convert' && Sel('type', 'Change to', [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']])}
        {tool === 'pdf' && Sel('page', 'Page size', [['a4', 'A4'], ['fit', 'Same as the photo']])}
        {tool === 'passport' && <>{Sel('size', 'Photo size', [['35x45', 'India passport, 35 x 45 mm'], ['51x51', 'US visa, 51 x 51 mm'], ['25x35', 'Stamp size, 25 x 35 mm']], false)}{Sel('sheet', 'Sheet', [['210x297', 'A4'], ['152x102', '4 x 6 inch']], false)}<label className="f">Zoom<input type="range" min="1" max="3" step="0.01" {...set('zoom')} /></label><label className="f">Move up or down<input type="range" min="0" max="1" step="0.01" {...set('y')} /></label></>}
        {tool === 'pan' && <>{Sel('pan', 'Make', [['213x213x30', 'UTI photo, 213 x 213 px, under 30 KB'], ['400x200x60', 'UTI signature, 400 x 200 px, under 60 KB'], ['197x276x50', 'Protean (NSDL) photo, 197 x 276 px, under 50 KB'], ['354x157x50', 'Protean (NSDL) signature, 354 x 157 px, under 50 KB']])}<p className="hint full"><Icon n="help" s={18} />Portals change these limits sometimes. Check the size written on your form.</p></>}
      </div>
      <div className={`outs${busy ? ' busy' : ''}`} aria-live="polite">
        {bad && <p className="note bad" style={{ gridColumn: '1/-1' }}>{bad}</p>}
        {outs.map((x) => <div className={`out${tool === 'pdf' ? ' wide' : ''}`} key={x.url}>
          {/* eslint-disable-next-line @next/next/no-img-element -- made in this browser */}
          <img src={x.preview ?? x.url} alt="" /><p>{x.text}</p><a className="btn" href={x.url} download={x.name}>Download {x.name.split('.').pop()!.toUpperCase()}</a></div>)}
      </div>
    </div>
  );
}
