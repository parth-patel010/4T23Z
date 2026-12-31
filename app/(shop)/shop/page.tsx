import type { Metadata } from 'next';
import Link from 'next/link';
import { PageShell, ProductCard } from '@/components/bits';
import { ShopFilters } from '@/components/widgets';
import { getCategories, searchProducts, SORTS } from '@/lib/data';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function read({ searchParams }: Props) {
  const sp = await searchParams;
  const get = (k: string, max: number) => (typeof sp[k] === 'string' ? (sp[k] as string).trim().slice(0, max) : '');
  const cats = await getCategories();
  const sort = get('sort', 10);
  return { cats, cat: cats.find((c) => c.slug === get('cat', 100)), q: get('q', 60), format: get('format', 20), sort: (Object.hasOwn(SORTS, sort) ? sort : 'popular') as keyof typeof SORTS, page: Number(get('page', 5)) || 1 };
}
const titleOf = (q: string, cat?: { name: string }) => (q ? `Results for “${q}”` : (cat?.name ?? 'Shop'));
export async function generateMetadata(p: Props): Promise<Metadata> {
  const { q, cat } = await read(p);
  return { title: titleOf(q, cat), description: cat?.tagline, robots: q ? { index: false } : undefined };
}

export default async function Shop(p: Props) {
  const { cats, cat, q, format, sort, page: want } = await read(p);
  const main = cats.find((c) => c.id === cat?.parent_id) ?? cat, subs = main ? cats.filter((c) => c.parent_id === main.id) : [];
  const { items, formats, pages, page } = await searchProducts({ cats: !cat ? [] : cat === main ? [cat.id, ...subs.map((c) => c.id)] : [cat.id], q, format, sort, page: want });
  const keep: Record<string, string> = { cat: cat?.slug ?? '', q };
  const href = (o: Record<string, string>) => {
    const s = new URLSearchParams(Object.entries({ ...keep, format, sort: sort === 'popular' ? '' : sort, ...o }).filter(([, v]) => v)).toString();
    return s ? `/shop?${s}` : '/shop';
  };
  return (
    <PageShell>
      <section className="page-top"><div className="wrap"><h1>{titleOf(q, cat)}</h1><p>{cat?.tagline || 'Templates, software and printing supplies'}</p></div></section>
      <section className="band slim"><div className="wrap">
        <div className="filters">
          <div className="chips"><Link href={href({ cat: '', format: '' })} scroll={false} aria-current={cat ? undefined : 'true'}>All</Link>{cats.filter((c) => !c.parent_id).map((c) => <Link key={c.id} href={href({ cat: c.slug, format: '' })} scroll={false} prefetch aria-current={main?.id === c.id ? 'true' : undefined}>{c.name} <i>{c.n}</i></Link>)}</div>
          {main && subs.length > 0 && <nav className="chips subs" aria-label={`Sub-categories of ${main.name}`}><Link href={href({ cat: main.slug, format: '' })} scroll={false} aria-current={cat === main ? 'true' : undefined}>All {main.name}</Link>{subs.map((c) => <Link key={c.id} href={href({ cat: c.slug, format: '' })} scroll={false} prefetch aria-current={cat === c ? 'true' : undefined}>{c.name} <i>{c.n}</i></Link>)}</nav>}
          <ShopFilters formats={formats} format={format} sort={sort} keep={keep} sorts={Object.entries(SORTS).map(([k, s]) => [k, s[0]])} />
        </div>
        {items.length ? <div className="grid fade" key={href({}) + page}>{items.map((x, i) => <ProductCard key={x.id} p={x} eager={i < 4} />)}</div>
          : <div className="empty"><h2>Nothing matches yet</h2><p>Try a shorter word, or ask us to design it for you.</p><p className="acts"><Link className="btn" href="/shop">Show everything</Link><Link className="btn ghost" href="/book">Book a design</Link></p></div>}
        {pages > 1 && <nav className="pager" aria-label="Pages">{Array.from({ length: pages }, (_, i) => <Link key={i} href={href({ page: i ? String(i + 1) : '' })} aria-current={i + 1 === page ? 'page' : undefined}>{i + 1}</Link>)}</nav>}
      </div></section>
    </PageShell>
  );
}
