import Form from 'next/form';
import Image from 'next/image';
import Link from 'next/link';
import { PageShell, ProductCard, ReviewCard } from '@/components/bits';
import { BookingForm } from '@/components/forms';
import { CatPic } from '@/components/CatPic';
import { Icon } from '@/components/Icon';
import { LiveNumber } from '@/components/Live';
import { SocialCards } from '@/components/SocialCards';
import { Specials } from '@/components/Specials';
import { Chat, Hero } from '@/components/widgets';
import { getCategories, getFaqs, getHomeProducts, getReviews, getServices, getSettings, getSlides, getSpecials, getStats } from '@/lib/data';
import { today } from '@/lib/today';
import { money, SERVICE_TYPES, TOOLS } from '@/lib/shared';
import type { ServiceType } from '@/lib/types';

const num = (n: number) => n.toLocaleString('en-IN');

export default async function Home() {
  const [slides, cats, products, services, reviews, faqs, specials, st, s] = await Promise.all([getSlides(), getCategories(), getHomeProducts(), getServices(), getReviews(), getFaqs(), getSpecials(), getStats(), getSettings()]);
  const mains = cats.filter((c) => !c.parent_id);
  const types = (Object.keys(SERVICE_TYPES) as ServiceType[]).filter((k) => services.some((s) => s.type === k));
  return (
    <PageShell>
      {slides.length > 0 && <Hero slides={slides} />}
      <SocialCards s={s} />
      {/* Totals of customers and visits appear once they are big enough to mean something */}
      <section className="stats" aria-label="Garg Online in numbers">
        <p className="on"><i /><b><LiveNumber k="live" start={Math.max(1, st.live)} /></b><span>live on the website</span></p>
        {st.customers >= 10 && <p><Icon n="users" s={28} /><b>{num(st.customers)}</b><span>happy customers</span></p>}
        {st.reviews > 0 && <p><Icon n="star" s={28} /><b>{st.rating.toFixed(1)}/5</b><span>from {num(st.reviews)} {st.reviews === 1 ? 'review' : 'reviews'}</span></p>}
        {st.visits >= 100 && <p><Icon n="eye" s={28} /><b><LiveNumber k="visits" start={st.visits} /></b><span>website visits</span></p>}
        <p><Icon n="box" s={28} /><b>{num(st.products)}</b><span>products ready</span></p>
        <p><Icon n="check" s={28} /><b>{num(services.length)}</b><span>services available</span></p>
      </section>

      <nav className="band cats" aria-label="Categories"><div className="wrap">
        <h2>Choose a category</h2>
        <div className="cat-row">
          {mains.map((c) => <Link key={c.id} href={`/shop?cat=${c.slug}`}><i><CatPic c={c} s={38} /></i><span>{c.name}</span></Link>)}
          {types.map((k) => <Link key={k} href={`/services#${k}`}><i><Icon n={SERVICE_TYPES[k].icon} s={38} /></i><span>{SERVICE_TYPES[k].label}</span></Link>)}
        </div>
      </div></nav>

      {products.length > 0 && <section className="band" id="products"><div className="wrap">
        <div className="head find-head"><h2>Ready to print, ready to use</h2>
          <Form action="/shop" className="find" role="search"><Icon n="search" s={20} /><input type="search" name="q" required maxLength={60} placeholder="Search products" aria-label="Search products" autoComplete="off" enterKeyHint="search" /></Form>
          <nav className="chips" aria-label="Product categories"><Link href="/shop" prefetch>All products</Link>{mains.filter((c) => c.n).map((c) => <Link key={c.id} href={`/shop?cat=${c.slug}`} prefetch><CatPic c={c} s={18} />{c.name} <i>{c.n}</i></Link>)}</nav>
        </div>
        <div className="grid">{products.map((p) => <div className="cell" key={p.id}><ProductCard p={p} /></div>)}</div>
        <p className="more"><Link className="btn ghost big" href="/shop" prefetch>See the full shop <Icon n="right" s={20} /></Link></p>
      </div></section>}

      {services.length > 0 && <section className="band ice"><div className="wrap">
        <div className="head"><h2>Tell us, we will make it</h2><p>Pick a service and book it in a minute. We confirm the price before starting.</p></div>
        <div className="svc-row">{types.map((k) => {
          const list = services.filter((s) => s.type === k).slice(0, 4);
          return (
            <article className="svc" key={k}>
              <Link href={`/services#${k}`} tabIndex={-1} aria-hidden><Image src={`/img/services/${k}.webp`} alt="" width={1000} height={800} sizes="(max-width: 820px) 290px, (max-width: 1120px) 48vw, 300px" /></Link>
              <h3>{SERVICE_TYPES[k].label}</h3>
              <ul>{list.map((s) => <li key={s.id}><Link href={`/book?service=${s.slug}`}><span>{s.name}</span>{s.price_from > 0 ? <b>from {money(s.price_from)}</b> : <Icon n="right" s={18} />}</Link></li>)}</ul>
            </article>
          );
        })}</div>
      </div></section>}

      {specials.length > 0 && <section className="band"><div className="wrap">
        <div className="head"><div><h2>CSC Special</h2><p>Posters for your shop wall and WhatsApp status.</p></div><Link className="btn ghost" href="/csc-special" prefetch>See all <Icon n="right" s={20} /></Link></div>
        <Specials list={specials.slice(0, 4)} bare />
      </div></section>}

      {services.length > 0 && <section className="band blue"><div className="wrap">
        <div className="head"><h2>Book a service in one minute</h2><ol className="steps"><li>Choose a service</li><li>Fill the details</li><li>We confirm the price</li><li>Track it online</li></ol></div>
        <BookingForm services={services} today={today()} />
      </div></section>}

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
