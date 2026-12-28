import Image from 'next/image';
import Link from 'next/link';
import { PageShell } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { getServices, getSettings } from '@/lib/data';
import { money, SERVICE_TYPES } from '@/lib/shared';
import type { ServiceType } from '@/lib/types';

export const metadata = { title: 'Services', description: 'Graphic design, websites, printing and document help. Book online and track the work.' };
export default async function Page() {
  const [services, s] = await Promise.all([getServices(), getSettings()]);
  const groups = (Object.keys(SERVICE_TYPES) as ServiceType[]).map((k) => ({ k, t: SERVICE_TYPES[k], list: services.filter((x) => x.type === k) })).filter((g) => g.list.length);
  return (
    <PageShell>
      <section className="page-top"><div className="wrap"><h1>Services</h1><p>Book online, get the price confirmed, then follow the work with your booking number.</p>
        <nav className="chips" aria-label="Service types">{groups.map((g) => <a key={g.k} href={`#${g.k}`}>{g.t.label}</a>)}</nav></div></section>
      {groups.map((g, i) => (
        <section className={`band${i % 2 ? ' ice' : ''}`} id={g.k} key={g.k}><div className="wrap sv">
          <Image src={`/img/services/${g.k}.webp`} alt="" width={1000} height={800} sizes="(max-width: 820px) 94vw, 520px" loading={i ? 'lazy' : 'eager'} />
          <div><h2>{g.t.label}</h2><p className="lead">{g.t.blurb}</p>
            <ul className="sv-list">{g.list.map((x) => <li key={x.id}><div><b>{x.name}</b><span>{x.short_desc}</span></div><em>{x.price_from > 0 ? `from ${money(x.price_from)}` : 'Ask price'}</em><Link className="btn sm" href={`/book?service=${x.slug}`} aria-label={`Book ${x.name}`}>Book</Link></li>)}</ul>
            {g.k === 'document' && s.footer_note && <p className="hint"><Icon n="help" s={18} />{s.footer_note}</p>}</div>
        </div></section>
      ))}
    </PageShell>
  );
}
