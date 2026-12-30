import { notFound } from 'next/navigation';
import { EntityForm } from '@/components/admin/forms';
import { Head } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';
import { row } from '@/lib/db';
import { entity } from '@/lib/entities';

type P = { params: Promise<{ entity: string; id: string }> };
export const generateMetadata = async ({ params }: P) => ({ title: entity((await params).entity)?.title ?? 'Not found' });
export default async function Edit({ params }: P) {
  await requireAdmin();
  const { entity: key, id } = await params;
  const e = entity(key) ?? notFound();
  if (id === 'new' ? e.noAdd : !/^\d{1,9}$/.test(id)) notFound();
  const v = id === 'new' ? null : (await row<Record<string, string | number | null>>(`SELECT * FROM \`${key}\` WHERE id=?`, [Number(id)])) ?? notFound();
  const view = v && v.is_active && e.view ? (e.view === '/#' ? '/' : e.view + (v.slug ?? v.id)) : '';
  return <><Head title={v ? String(v[e.name]) : `Add ${e.one}`} back={[`/admin/${key}`, e.title]} /><EntityForm key={id} kind={key} e={e} v={v} view={view} /></>;
}
