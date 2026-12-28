import Image from 'next/image';
import Link from 'next/link';
import { PageShell, ProductCard, ReviewCard } from '@/components/bits';
import { BookingForm } from '@/components/forms';
import { Icon, type IconName } from '@/components/Icon';
import { Chat, FilterGrid, Hero } from '@/components/widgets';
import { getCategories, getFaqs, getHomeProducts, getReviews, getServices, getSlides } from '@/lib/data';
import { today } from '@/lib/today';
import { money, SERVICE_TYPES, TOOLS } from '@/lib/shared';
import type { ServiceType } from '@/lib/types';

const LINES: [string, IconName, string][] = [
  ['/shop?cat=software-tools', 'code', 'Software & digital tools'], ['/shop?cat=accessories', 'box', 'Products & accessories'], ['/services#printing', 'print', 'Printing services'],
  ['/services#graphic', 'pen', 'Graphic designing'], ['/services#website', 'globe', 'Website development'], ['/services#document', 'doc', 'Document help'],
];

export default async function Home() {
  const [slides, cats, products, services, reviews, faqs] = await Promise.all([getSlides(), getCategories(), getHomeProducts(), getServices(), getReviews(), getFaqs()]);
  return (
    <PageShell>
      {slides.length > 0 && <Hero slides={slides} />}
      <nav className="lines" aria-label="What we do"><div className="wrap">{LINES.map(([u, i, t]) => <Link key={u} href={u}><Icon n={i} s={34} /><span>{t}</span></Link>)}</div></nav>

      <section className="band" id="products"><div className="wrap">
        <FilterGrid title="Ready to print, ready to use" cats={cats.filter((c) => c.n)} cards={products.map((p) => ({ id: p.id, cat: p.category_id, node: <ProductCard p={p} /> }))} />
        <p className="more"><Link className="btn ghost big" href="/shop" prefetch>See the full shop <Icon n="right" s={20} /></Link></p>
      </div></section>

      <section className="band ice"><div className="wrap">
        <div className="head"><h2>Tell us, we will make it</h2><p>Pick a service and book it in a minute. We confirm the price before starting.</p></div>
        <div className="svc-row">{(Object.keys(SERVICE_TYPES) as ServiceType[]).map((k) => {
          const list = services.filter((s) => s.type === k).slice(0, 4);
          return list.length > 0 && (
            <article className="svc" key={k}>
              <Link href={`/services#${k}`} tabIndex={-1} aria-hidden><Image src={`/img/services/${k}.webp`} alt="" width={1000} height={800} sizes="(max-width: 820px) 290px, (max-width: 1120px) 48vw, 300px" /></Link>
              <h3>{SERVICE_TYPES[k].label}</h3>
              <ul>{list.map((s) => <li key={s.id}><Link href={`/book?service=${s.slug}`}><span>{s.name}</span>{s.price_from > 0 ? <b>from {money(s.price_from)}</b> : <Icon n="right" s={18} />}</Link></li>)}</ul>
            </article>
          );
        })}</div>
      </div></section>

      <section className="band blue"><div className="wrap">
        <div className="head"><h2>Book a service in one minute</h2><ol className="steps"><li>Choose a service</li><li>Fill the details</li><li>We confirm the price</li><li>Track it online</li></ol></div>
        <BookingForm services={services} today={today()} />
      </div></section>

      <section className="band"><div className="wrap">
        <div className="head"><h2>Free tools for form work</h2><p>Everything runs on your own device. Your photos are never uploaded.</p></div>
        <div className="tools">{Object.entries(TOOLS).map(([k, t]) => <Link key={k} href={`/tools/${k}`}><Icon n={t.icon} s={30} /><b>{t.name}</b><span>{t.text}</span></Link>)}</div>
      </div></section>

      {reviews.length > 0 && <section className="band ice"><div className="wrap"><div className="head"><h2>What customers say</h2></div><div className="revs">{reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</div></div></section>}

      {faqs.length > 0 && (
        <section className="band faq-band"><div className="wrap faq">
          <div><h2>Questions people ask</h2><p>Can&apos;t find yours? Send us a message and we will reply.</p><p className="acts"><Chat className="btn" icon="chat" text="Hello, I have a question about ">Ask us</Chat></p></div>
          <div>{faqs.map((f, i) => <details key={f.id} open={i === 0} name="faq"><summary>{f.question}<Icon n="plus" s={20} /></summary><p>{f.answer}</p></details>)}</div>
        </div></section>
      )}
    </PageShell>
  );
}
