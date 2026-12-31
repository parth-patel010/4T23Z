import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Empty, Head } from '@/components/admin/parts';
import { Switch } from '@/components/admin/ui';
import { Icon } from '@/components/Icon';
import { requireAdmin } from '@/lib/auth';
import { rows } from '@/lib/db';
import { entity } from '@/lib/entities';
import { money, SERVICE_TYPES, tree } from '@/lib/shared';
import type { Category, ServiceType } from '@/lib/types';

type P = { params: Promise<{ entity: string }> };
export const generateMetadata = async ({ params }: P) => ({ title: entity((await params).entity)?.title ?? 'Not found' });
export default async function List({ params }: P) {
  await requireAdmin();
  const { entity: key } = await params;
  const e = entity(key) ?? notFound();
  const all = await rows<Record<string, string | number>>(`SELECT * FROM \`${key}\` ORDER BY ${e.order} LIMIT 500`), cats = key === 'categories';
  const list = cats ? tree(all as unknown as Category[]) as unknown as typeof all : all;
  const show = (r: Record<string, string | number>) => { const v = r[e.col!.key]; return e.col!.kind === 'free' ? (Number(v) ? money(Number(v)) : 'Free') : e.col!.kind === 'money' ? (Number(v) ? money(Number(v)) : 'Ask price') : e.col!.kind === 'stars' ? `${v} out of 5` : String(v || 'None'); };
  return (
    <>
      <Head title={e.title} sub={e.intro}>{!e.noAdd && <Link className="btn" href={`/admin/${key}/new`}><Icon n="plus" s={19} />Add {e.one}</Link>}</Head>
      {list.length ? <div className="box flush"><table className="list"><thead><tr><th>{e.one[0].toUpperCase() + e.one.slice(1)}</th>{key === 'services' && <th>Group</th>}{e.col && <th>{e.col.label}</th>}{key === 'specials' && <th>Free downloads</th>}{cats && <th>Sub-category</th>}<th>{key === 'reviews' ? 'Approved' : 'Shown'}</th></tr></thead>
        <tbody>{list.map((r) => <tr key={r.id} className={cats && r.parent_id ? 'child' : undefined}><td className="main"><Link href={`/admin/${key}/${r.id}`}>{'image' in r && <Image src={String(r.image) || '/img/mark.png'} alt="" width={60} height={60} />}<span><b>{r[e.name]}</b>{key === 'reviews' && <span className="cut">{r.body}</span>}</span></Link></td>
          {key === 'services' && <td data-l="Group">{SERVICE_TYPES[r.type as ServiceType].label}</td>}{e.col && <td data-l={e.col.label}>{show(r)}</td>}{key === 'specials' && <td data-l="Free downloads">{r.downloads}</td>}{cats && <td data-l="Sub-category">{r.parent_id ? `Under ${all.find((x) => x.id === r.parent_id)?.name ?? 'none'}` : <Link className="add" href={`/admin/categories/new?under=${r.id}`} aria-label={`Add a sub-category under ${r.name}`}><Icon n="plus" s={17} />Add</Link>}</td>}
          <td data-l={key === 'reviews' ? 'Approved' : 'Shown'}><Switch table={key} id={Number(r.id)} on={!!r.is_active} label={`${e.on}: ${r[e.name]}`} /></td></tr>)}</tbody></table></div>
        : <div className="box"><Empty icon={key === 'reviews' ? 'star' : 'doc'} title={`No ${e.title.toLowerCase()} yet`}>{e.intro}</Empty></div>}
    </>
  );
}
