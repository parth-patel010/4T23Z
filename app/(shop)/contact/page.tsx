import { Business, PageShell } from '@/components/bits';
import { ContactForm } from '@/components/forms';
import { Icon, type IconName } from '@/components/Icon';
import { getSettings } from '@/lib/data';
import { waLink } from '@/lib/shared';

export const metadata = { title: 'Contact Us', description: 'Ask about a product, a design or a document.' };
export default async function Page() {
  const s = await getSettings();
  const all: [IconName, string, string, string][] = [
    ['phone', 'Call', s.phone, `tel:${(s.phone ?? '').replace(/[^\d+]/g, '')}`], ['whatsapp', 'WhatsApp', s.whatsapp, waLink(s.whatsapp ?? '', 'Hello')], ['mail', 'Email', s.email, `mailto:${s.email}`],
    ['pin', 'Visit', s.address, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address ?? '')}`], ['clock', 'Open', s.hours, ''],
  ];
  const ways = all.filter((w) => w[2]);
  return (
    <PageShell>
      <section className="page-top"><div className="wrap"><h1>Contact Us</h1><p>Ask about a product, a design or a document.</p></div></section>
      <section className="band slim"><div className="wrap co"><ContactForm />
        <aside className="ways">{ways.map(([i, l, v, h]) => { const body = <><Icon n={i} s={26} /><span><b>{l}</b>{v}</span></>; return h ? <a key={l} href={h}>{body}</a> : <div key={l}>{body}</div>; })}</aside></div></section>
      <section className="band slim biz-band"><div className="wrap"><div className="panel tint"><h2>Business details</h2><Business s={s} short /></div></div></section>
    </PageShell>
  );
}
