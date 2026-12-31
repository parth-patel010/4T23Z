import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Morph, PageShell, Price, ProductCard, Rich, ReviewCard } from '@/components/bits';
import { BuyBox } from '@/components/Cart';
import { ReviewForm } from '@/components/forms';
import { Icon } from '@/components/Icon';
import { Chat, Gallery, Share } from '@/components/widgets';
import { gateway } from '@/lib/cashfree';
import { getCategories, getPictures, getProduct, getRelated, getReviews } from '@/lib/data';
import { isFree, money, off, safeLink } from '@/lib/shared';
import type { Card } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };
const load = async ({ params }: Props) => (await getProduct((await params).slug)) ?? notFound();
export async function generateMetadata(x: Props): Promise<Metadata> {
  const p = await load(x);
  return { title: p.name, description: p.short_desc, openGraph: { title: p.name, description: p.short_desc, images: p.image ? [p.image] : undefined } };
}

export default async function ProductPage(x: Props) {
  const p = await load(x);
  const [pics, more, reviews, cats] = await Promise.all([getPictures(p.id), getRelated(p), getReviews(p.id), getCategories()]);
  const cat = cats.find((c) => c.id === p.category_id), over = cats.find((c) => c.id === cat?.parent_id);
  const main = p.image || '/img/mark.png';
  const inc = (p.includes ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  // Only these fields go to the browser: never the private file location
  const card: Card = { id: p.id, category_id: p.category_id, kind: p.kind, name: p.name, name_hi: p.name_hi, slug: p.slug, format: p.format, mrp: p.mrp, price: p.price, stock: p.stock, image: p.image };
  return (
    <PageShell>
      <section className="band slim"><div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><Link href="/shop">Shop</Link>{[over, cat].map((c) => c && <Link key={c.id} href={`/shop?cat=${c.slug}`}>{c.name}</Link>)}</nav>
        <div className="pd">
          <Gallery key={p.id} name={p.name} more={[main, ...pics]} first={<Morph id={p.id}><Image src={main} alt={p.name} width={1000} height={800} sizes="(max-width: 820px) 94vw, 720px" loading="eager" fetchPriority="high" /></Morph>} />
          <div className="pd-info">
            {p.format && <p><span className="fmt">{p.format}</span></p>}
            <h1>{p.name}</h1>
            {p.name_hi && <p className="hi" lang="hi">{p.name_hi}</p>}
            <p className="lead">{p.short_desc}</p>
            <div className="pd-price"><Price p={p} />{off(p) > 0 && <span className="tag in"><i>You save {money(p.mrp - p.price)}</i></span>}</div>
            <BuyBox p={card} />
            <p className="links">{p.demo_url && <a href={safeLink(p.demo_url)} target="_blank" rel="noopener"><Icon n="eye" s={20} /> See demo</a>}<Share /><Chat text={`Hello, I have a question about ${p.name}`}>Ask a question</Chat></p>
            <ul className="facts">{isFree(p) ? <><li><Icon n="download" />Free download, no order or payment</li></> : p.kind === 'digital'
              ? <><li><Icon n="download" />{gateway ? 'Download from your order page right after payment' : 'Download from your order page once payment is confirmed'}</li><li><Icon n="lock" />{gateway ? 'Pay by UPI, card or net banking' : 'Pay by UPI from any app'}</li></>
              : <><li><Icon n="truck" />Sent to your address by courier</li><li><Icon n="box" />{p.stock === null ? 'In stock' : `${p.stock} in stock`}</li></>}</ul>
          </div>
        </div>
        <div className="pd-more">
          <div className="prose"><h2>About this product</h2><Rich text={p.description ?? ''} /></div>
          {inc.length > 0 && <div className="inc"><h2>What you get</h2><ul>{inc.map((l) => <li key={l}><Icon n="check" s={20} />{l}</li>)}</ul></div>}
        </div>
      </div></section>
      <section className="band ice"><div className="wrap pd-revs">
        <div><h2>Reviews</h2>{reviews.length ? reviews.map((r) => <ReviewCard key={r.id} r={{ ...r, product: null }} />) : <p>No reviews yet. Used this product? Yours can be the first.</p>}</div>
        <ReviewForm product={p.id} />
      </div></section>
      {more.length > 0 && <section className="band"><div className="wrap"><div className="head"><h2>You may also need</h2></div><div className="grid">{more.map((m) => <ProductCard key={m.id} p={m} />)}</div></div></section>}
    </PageShell>
  );
}
