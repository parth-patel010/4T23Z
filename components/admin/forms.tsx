'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { changePassword, saveBooking, saveEntity, saveOrder, saveProduct, saveSettings } from '@/app/admin/actions';
import { SETTINGS, type Entity, type Setting } from '@/lib/entities';
import { BOOKING_STATUS, isColor, money, off, ORDER_STATUS, textOn } from '@/lib/shared';
import type { Booking, Category, Order, Product, Result, Settings } from '@/lib/types';
import { Icon } from '../Icon';
import { Go, useSubmit } from '../widgets';
import { DeleteEntity, DeleteProduct, Drop, Err, FileField, FreePaid, ImageField, PriceField, say, useDirty, useUpload } from './ui';

const told = (r: Result, ok = 'Saved') => (r.ok ? say(ok) : say(r.error ?? 'Please check the marked boxes.', true));

export function ProductForm({ p, pics: start, cats, url }: { p: Product | null; pics: string[]; cats: Category[]; url: string }) {
  const router = useRouter();
  const [dirty] = useDirty();
  const [v, setV] = useState({ name: p?.name ?? '', name_hi: p?.name_hi ?? '', format: p?.format ?? '', mrp: p?.mrp ? String(p.mrp) : '', price: p?.price ? String(p.price) : '', image: p?.image ?? '', kind: p?.kind ?? 'digital' });
  const [pics, setPics] = useState(start);
  const [paid, setPaid] = useState(!p || p.price > 0);
  const [sending, setSending] = useState(false);
  const img = useUpload('image');
  const free = v.kind === 'digital' && !paid;
  const f = useSubmit(saveProduct, (r) => { told(r, p ? 'Saved' : 'Product added'); if (r.ok) { dirty(false); if (!p) router.push('/admin/products'); } });
  const e = f.res?.ok ? undefined : f.res?.fields;
  const bind = (k: keyof typeof v) => ({ name: k, id: `p-${k}`, value: v[k], onChange: (ev: { target: { value: string } }) => setV({ ...v, [k]: ev.target.value }) });
  const [price, mrp] = free ? [0, 0] : [Number(v.price) || 0, Number(v.mrp) || 0];
  const cut = off({ price, mrp });
  return (
    <form method="post" className="edit" onSubmit={f.onSubmit} onChange={() => dirty(true)} noValidate>
      <input type="hidden" name="id" value={p?.id ?? 0} />
      <div className="col">
        <section className="box fgrid"><h2>Basics</h2>
          <label className="f full">Product name<input {...bind('name')} maxLength={160} autoFocus={!p} /><Err t={e?.name} /></label>
          <label className="f">Hindi name <em>Optional</em><input {...bind('name_hi')} maxLength={160} lang="hi" /></label>
          <label className="f">Category<select name="category_id" defaultValue={p?.category_id ?? cats[0]?.id ?? ''}><option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.parent_id ? `\u2003${c.name}` : c.name}</option>)}</select></label>
          <label className="f full">Short description<input name="short_desc" defaultValue={p?.short_desc} maxLength={255} /></label>
          <label className="f full">Full description<textarea name="description" defaultValue={p?.description ?? ''} rows={5} /></label>
          <label className="f full">What the buyer gets<textarea name="includes" defaultValue={p?.includes ?? ''} rows={4} placeholder="One point on each line" /></label></section>
        <section className="box"><h2>Pictures</h2>
          <ImageField name="image" start={v.image} onChange={(x) => { setV((o) => ({ ...o, image: x })); dirty(true); }} hint="Main picture. 1000 x 800 px looks best." />
          <h3>More pictures</h3>
          <div className="pics">{pics.map((x) => <div key={x}><input type="hidden" name="pics" value={x} /><Image src={x} alt="" width={110} height={88} /><button type="button" className="ib" aria-label="Remove picture" onClick={() => { setPics(pics.filter((y) => y !== x)); dirty(true); }}><Icon n="x" s={16} /></button></div>)}
            {pics.length < 8 && <Drop label="Add" sub="Up to 8" accept="image/*" many busy={img.busy} pct={img.pct} onFile={async (list) => { for (const one of list.slice(0, 8 - pics.length)) { const r = await img.up(one); if (r) { setPics((o) => [...o, r]); dirty(true); } } }} />}</div></section>
        <section className="box fgrid"><h2>How it is delivered</h2>
          <fieldset className="seg full"><legend className="sr">Product type</legend>
            {(['digital', 'physical'] as const).map((k) => <label key={k}><input type="radio" name="kind" value={k} checked={v.kind === k} onChange={() => setV({ ...v, kind: k })} /><span><Icon n={k === 'digital' ? 'download' : 'truck'} s={20} />{k === 'digital' ? 'Download' : 'Sent by courier'}</span></label>)}</fieldset>
          {v.kind === 'digital' ? <>
            <FreePaid paid={paid} onPick={setPaid} />
            <FileField start={{ path: p?.file_path ?? '', name: p?.file_name ?? '' }} label="Upload the product file" sub={`ZIP, CDR, PSD, PDF or any file up to 500 MB. ${paid ? 'Only paid buyers can download it.' : 'Anyone can download it free.'}`} onChange={() => dirty(true)} onBusy={setSending} />
            <label className="f full">Or a Google Drive link<input name="file_link" type="url" defaultValue={p?.file_link} maxLength={500} placeholder="https://drive.google.com/…" /><span className="fh">Used only when no file is uploaded.</span><Err t={e?.file_link} /></label>
          </> : <label className="f">Pieces in stock<input name="stock" inputMode="numeric" defaultValue={p?.stock ?? ''} placeholder="Empty means no limit" /><Err t={e?.stock} /></label>}
          <label className="f">File format or pack<input {...bind('format')} maxLength={20} placeholder="CDR, PSD, PDF, PACK" /></label>
          <label className="f">Demo link <em>Optional</em><input name="demo_url" type="url" defaultValue={p?.demo_url} placeholder="https://…" /><Err t={e?.demo_url} /></label></section>
      </div>
      <div className="col side-col">
        <section className="box fgrid"><h2>Price</h2>
          {free ? <p className="fh full">This product is free. Visitors download it at once, without an order. Choose Paid to set a price.</p> : <><label className="f">Selling price (₹)<input {...bind('price')} inputMode="decimal" /><Err t={e?.price} /></label>
          <label className="f">Old price (₹)<input {...bind('mrp')} inputMode="decimal" /><Err t={e?.mrp} /></label>
          <p className="fh full">{cut ? `Shows as ${cut}% off. The buyer saves ${money(mrp - price)}.` : 'Add an old price to show a discount.'}</p></>}</section>
        <section className="box"><h2>On the website</h2>
          <label className="check"><input type="checkbox" name="is_active" defaultChecked={p ? !!p.is_active : true} />Show in the shop</label>
          <label className="check"><input type="checkbox" name="is_featured" defaultChecked={p ? !!p.is_featured : true} />Show on the home page</label>
          <label className="f">Position<input name="sort_order" inputMode="numeric" defaultValue={p?.sort_order ?? 0} /><span className="fh">Smaller numbers come first.</span><Err t={e?.sort_order} /></label></section>
        <section className="box preview" aria-hidden><h2>Preview</h2>
          <div className="pv"><div className="pv-pic">{v.image ? <Image src={v.image} alt="" width={500} height={400} sizes="320px" /> : <Icon n="image" s={40} />}{cut > 0 && <span className="tag"><i>{cut}% off</i></span>}</div>
            {v.format && <span className="fmt">{v.format.toUpperCase()}</span>}<h3>{v.name || 'Product name'}</h3>{v.name_hi && <p lang="hi">{v.name_hi}</p>}<p className="pv-price"><b>{free ? 'Free' : money(price)}</b>{cut > 0 && <s>{money(mrp)}</s>}</p></div></section>
      </div>
      <div className="save"><Go busy={f.busy || img.busy || sending} className="btn">{p ? 'Save changes' : 'Add product'}</Go>{p && <a className="btn ghost" href={url} target="_blank"><Icon n="eye" s={19} />View</a>}{p && <DeleteProduct id={p.id} name={p.name} />}</div>
    </form>
  );
}

export function EntityForm({ kind, e: d, v, view, mains, under }: { mains: { id: number; name: string }[]; under: number; kind: string; e: Entity; v: Record<string, string | number | null> | null; view: string }) {
  const router = useRouter();
  const [dirty] = useDirty();
  const f = useSubmit(saveEntity, (r) => { told(r); if (r.ok) { dirty(false); router.push(`/admin/${kind}`); } });
  const err = f.res?.ok ? undefined : f.res?.fields;
  const [sending, setSending] = useState(false);
  return (
    <form method="post" className="edit one" onSubmit={f.onSubmit} onChange={() => dirty(true)} noValidate><input type="hidden" name="entity" value={kind} /><input type="hidden" name="id" value={Number(v?.id ?? 0)} />
      <section className="box fgrid">
        {d.fields.map((x) => {
          const val = String(v?.[x.key] ?? (x.type === 'money' ? 0 : '')), c = `f${x.full ? ' full' : ''}`, foot = <>{x.hint && x.type !== 'image' && <span className="fh">{x.hint}</span>}<Err t={err?.[x.key]} /></>;
          if (x.type === 'show') return val ? <div className={c} key={x.key}>{x.label}<p className="show">{val}</p></div> : null;
          if (x.type === 'image') return <div className={c} key={x.key}>{x.label}<ImageField name={x.key} start={val} hint={x.hint} large={x.large} tall onChange={() => dirty(true)} />{foot}</div>;
          if (x.type === 'parent') return <label className={c} key={x.key}>{x.label}<select name={x.key} defaultValue={val || under || ''}><option value="">Nothing, this is a main category</option>{mains.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select><span className="fh">Choose a main category to make this a sub-category.</span><Err t={err?.[x.key]} /></label>;
          if (x.type === 'price') return <div className={c} key={x.key}>{x.label}<PriceField start={Number(val) || 0} err={err?.[x.key]} hint={x.hint} /></div>;
          if (x.type === 'file') return <div className={c} key={x.key}>{x.label}<FileField start={{ path: val, name: String(v?.file_name ?? '') }} label="Upload a file" sub={x.hint ?? ''} onChange={() => dirty(true)} onBusy={setSending} /><Err t={err?.[x.key]} /></div>;
          return <label className={c} key={x.key}>{x.label}{x.type === 'area' ? <textarea name={x.key} defaultValue={val} rows={x.rows} maxLength={x.max} /> : x.type === 'select' ? <select name={x.key} defaultValue={val || x.options![0][0]}>{x.options!.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select> : <input name={x.key} defaultValue={val} maxLength={x.max} inputMode={x.type === 'money' ? 'decimal' : undefined} lang={x.key === 'hindi' ? 'hi' : undefined} />}{foot}</label>;
        })}
        <label className="f">Position<input name="sort_order" inputMode="numeric" defaultValue={Number(v?.sort_order ?? 0)} /><span className="fh">Smaller numbers come first.</span><Err t={err?.sort_order} /></label>
        <label className="check full"><input type="checkbox" name="is_active" defaultChecked={v ? !!v.is_active : true} />{d.on}</label>
      </section>
      <div className="save"><Go busy={f.busy || sending} className="btn">Save</Go>{view && <a className="btn ghost" href={view} target="_blank"><Icon n="eye" s={19} />View</a>}{v && <DeleteEntity kind={kind} id={Number(v.id)} one={d.one} name={String(v[d.name])} />}</div>
    </form>
  );
}
export function OrderForm({ o }: { o: Order }) {
  const f = useSubmit(saveOrder, (r) => told(r));
  return (
    <form method="post" className="box" onSubmit={(ev) => { const s = new FormData(ev.currentTarget).get('status'); if (s === 'cancelled' && o.status !== 'cancelled' && !confirm('Cancel this order? Its stock goes back to the shop and it cannot be opened again.')) { ev.preventDefault(); return; } f.onSubmit(ev); }}><h2>Update order</h2><input type="hidden" name="id" value={o.id} />
      <label className="f">Status<select name="status" key={o.status} defaultValue={o.status}>{Object.entries(ORDER_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label className="f">Note for the customer<textarea name="admin_note" rows={3} maxLength={255} defaultValue={o.admin_note} placeholder="For example: sent by Speed Post, tracking number…" /><span className="fh">Shown on their order page.</span></label><Go busy={f.busy} className="btn wide">Save</Go></form>
  );
}
export function BookingUpdate({ b }: { b: Booking }) {
  const f = useSubmit(saveBooking, (r) => told(r));
  return (
    <form method="post" className="box" onSubmit={f.onSubmit}><h2>Update booking</h2><input type="hidden" name="id" value={b.id} />
      <label className="f">Status<select name="status" key={b.status} defaultValue={b.status}>{Object.entries(BOOKING_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label className="f">Note for the customer<textarea name="note_to_customer" rows={3} maxLength={255} defaultValue={b.note_to_customer} placeholder="For example: price is ₹299, ready tomorrow" /><span className="fh">Shown when they track the booking.</span></label><Go busy={f.busy} className="btn wide">Save</Go></form>
  );
}
function ColorField({ x, start, onChange }: { x: Setting; start: string; onChange: () => void }) {
  const [v, setV] = useState(isColor(start) ? start : '');
  const c = v || x.start!;
  return (
    <div className="f color"><label htmlFor={`s-${x.key}`}>{x.label}</label><input type="hidden" name={x.key} value={v} />
      <span className="color-row"><input type="color" id={`s-${x.key}`} value={c} onChange={(ev) => setV(ev.target.value)} />
        <b className="sample" style={{ background: c, color: textOn(c) }}>{x.label}</b>
        {v && v !== x.start && <button type="button" onClick={() => { setV(''); onChange(); }}>Use original</button>}</span></div>
  );
}
export function SettingsForm({ s }: { s: Settings }) {
  const [dirty] = useDirty();
  const f = useSubmit(saveSettings, (r) => { told(r); if (r.ok) dirty(false); });
  const err = f.res?.ok ? undefined : f.res?.fields;
  return (
    <form method="post" className="edit one" onSubmit={f.onSubmit} onChange={() => dirty(true)} noValidate>
      {SETTINGS.map((g) => <section className="box fgrid" key={g.title}><h2>{g.title}</h2>{g.note && <p className="fh full">{g.note}</p>}
        {g.fields.map((x) => x.kind === 'color' ? <ColorField key={x.key} x={x} start={s[x.key] ?? ''} onChange={() => dirty(true)} /> : <label className={`f${x.area ? ' full' : ''}`} key={x.key}>{x.label}{x.area ? <textarea name={x.key} rows={3} maxLength={600} defaultValue={s[x.key]} /> : <input name={x.key} placeholder={x.start} id={`s-${x.key}`} maxLength={255} defaultValue={s[x.key]} inputMode={x.kind === 'phone' ? 'tel' : x.kind === 'money' ? 'decimal' : x.kind === 'count' ? 'numeric' : undefined} autoCapitalize={x.kind ? 'off' : undefined} spellCheck={!x.kind} />}{x.hint && <span className="fh">{x.hint}</span>}<Err t={err?.[x.key]} /></label>)}</section>)}
      <div className="save"><Go busy={f.busy} className="btn">Save settings</Go></div></form>
  );
}
export function PasswordForm({ email }: { email: string }) {
  const f = useSubmit(changePassword, (r, form) => { if (r.ok) { say('Password changed. Other devices are signed out.'); form.reset(); } else if (r.error) say(r.error, true); });
  const e = f.res?.fields;
  return (
    <form method="post" className="box narrow" onSubmit={f.onSubmit}><h2>Change password</h2><p className="fh">Signed in as {email}</p><input type="hidden" autoComplete="username" value={email} readOnly />
      <label className="f">Current password<input type="password" name="now" required autoComplete="current-password" /><Err t={e?.now} /></label>
      <label className="f">New password<input type="password" name="next" required minLength={8} autoComplete="new-password" /><span className="fh">8 characters or more.</span><Err t={e?.next} /></label>
      <label className="f">New password again<input type="password" name="again" required autoComplete="new-password" /><Err t={e?.again} /></label><Go busy={f.busy} className="btn wide">Change password</Go></form>
  );
}
