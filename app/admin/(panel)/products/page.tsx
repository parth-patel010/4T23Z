import Image from 'next/image';
import Link from 'next/link';
import { Empty, Head, like, one, Pager, PER, Tools, type Query } from '@/components/admin/parts';
import { Switch } from '@/components/admin/ui';
import { Icon } from '@/components/Icon';
import { requireAdmin } from '@/lib/auth';
import { count, rows } from '@/lib/db';
import { isFree, money, off } from '@/lib/shared';
import type { Product } from '@/lib/types';

export const metadata = { title: 'Products' };
const SHOW: Record<string, [string, string]> = { '': ['All', '1=1'], digital: ['Downloads', "p.kind='digital'"], physical: ['Sent by courier', "p.kind='physical'"], nofile: ['No file yet', "p.kind='digital' AND p.file_path='' AND p.file_link=''"], hidden: ['Hidden', 'p.is_active=0'] };
export default async function Products({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin();
  const sp = await searchParams, q = one(sp.q), tab = Object.hasOwn(SHOW, one(sp.show)) ? one(sp.show) : '', page = Math.max(1, Math.min(9999, Number.parseInt(one(sp.page)) || 1));
  const where = `WHERE p.special_id IS NULL AND ${SHOW[tab][1]}${q ? ' AND (p.name LIKE ? OR p.name_hi LIKE ? OR p.format LIKE ?)' : ''}`, p = q ? [like(q), like(q), like(q)] : [];
  const [list, total] = await Promise.all([
    rows<Product & { cat: string | null; main_cat: string | null; cat_off: number }>(`SELECT p.*, c.name AS cat, m.name AS main_cat, (COALESCE(c.is_active,1)=0 OR COALESCE(m.is_active,1)=0) AS cat_off FROM products p LEFT JOIN categories c ON c.id=p.category_id LEFT JOIN categories m ON m.id=c.parent_id ${where} ORDER BY p.is_active DESC, p.sort_order, p.id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, p),
    count(`SELECT COUNT(*) FROM products p ${where}`, p),
  ]);
  return (
    <>
      <Head title="Products" sub={`${total} ${total === 1 ? 'product' : 'products'}`}><Link className="btn" href="/admin/products/new"><Icon n="plus" s={19} />Add product</Link></Head>
      <Tools path="/admin/products" tabs={Object.entries(SHOW).map(([k, v]) => [k, v[0]])} tab={tab} q={q} hint="Search products" />
      {list.length ? <div className="box flush"><table className="list"><thead><tr><th>Product</th><th>Category</th><th className="r">Price</th><th>Delivery</th><th>Home page</th><th>In shop</th></tr></thead>
        <tbody>{list.map((x) => <tr key={x.id}>
          <td className="main"><Link href={`/admin/products/${x.id}`}><Image src={x.image || '/img/mark.png'} alt="" width={60} height={48} /><span><b>{x.name}</b>{x.format || 'No format'}</span></Link></td>
          <td data-l="Category">{x.cat ?? 'None'}{x.main_cat && <small>in {x.main_cat}</small>}{!!x.cat_off && <small><span className="pill warn">Category hidden</span></small>}</td>
          <td className="r" data-l="Price"><b>{isFree(x) ? 'Free' : money(x.price)}</b>{off(x) > 0 && <small>{off(x)}% off</small>}</td>
          <td data-l="Delivery">{x.kind === 'physical' ? (x.stock === null ? 'Courier' : x.stock < 1 ? <span className="pill bad">Sold out</span> : `${x.stock} in stock`) : x.file_path || x.file_link ? 'Download' : <span className="pill warn">No file yet</span>}</td>
          <td data-l="Home page"><Switch table="products" id={x.id} on={!!x.is_featured} field="is_featured" label={`Show ${x.name} on the home page`} /></td>
          <td data-l="In shop"><Switch table="products" id={x.id} on={!!x.is_active} label={`Show ${x.name} in the shop`} /></td></tr>)}</tbody></table></div>
        : <div className="box"><Empty icon="box" title="No products here">{q ? 'Try another word.' : 'Add a product to fill this list.'}</Empty></div>}
      <Pager path="/admin/products" page={page} total={total} keep={{ show: tab, q }} />
    </>
  );
}
