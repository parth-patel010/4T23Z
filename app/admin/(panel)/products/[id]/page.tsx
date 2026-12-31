import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/forms';
import { Head } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';
import { row, rows } from '@/lib/db';
import { tree } from '@/lib/shared';
import type { Category, Product } from '@/lib/types';

export const metadata = { title: 'Product' };
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const p = id === 'new' ? null : (/^\d{1,9}$/.test(id) && (await row<Product>('SELECT * FROM products WHERE id=? AND special_id IS NULL', [Number(id)]))) || notFound();
  const [cats, pics] = await Promise.all([rows<Category>('SELECT id, parent_id, name, slug, tagline FROM categories ORDER BY sort_order, id').then(tree), p ? rows<{ path: string }>('SELECT path FROM product_images WHERE product_id=? ORDER BY sort_order, id', [p.id]) : []]);
  return <><Head title={p ? p.name : 'Add product'} back={['/admin/products', 'Products']} /><ProductForm key={id} p={p} pics={pics.map((x) => x.path)} cats={cats} url={p ? `/product/${p.slug}` : ''} /></>;
}
