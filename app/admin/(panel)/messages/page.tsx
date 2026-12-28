import { Empty, Head, one, Pager, PER, type Query } from '@/components/admin/parts';
import { MessageButtons } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/auth';
import { count, rows } from '@/lib/db';
import { niceDate, waLink } from '@/lib/shared';

export const metadata = { title: 'Messages' };
export default async function Messages({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin();
  const page = Math.max(1, Math.min(9999, Number.parseInt(one((await searchParams).page)) || 1));
  const [list, total] = await Promise.all([rows<{ id: number; name: string; mobile: string; message: string; is_read: number; created_at: string }>(`SELECT * FROM messages ORDER BY is_read, id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`), count('SELECT COUNT(*) FROM messages')]);
  return (
    <>
      <Head title="Messages" sub="Sent from the contact page." />
      {list.length ? <ul className="msgs">{list.map((m) => <li className={`box${m.is_read ? ' read' : ''}`} key={m.id}><div className="bh"><h2>{m.name}</h2>{!m.is_read && <span className="pill warn">New</span>}</div><p className="fh">{niceDate(m.created_at, true)}, <a href={waLink(m.mobile, `Hello ${m.name}, thank you for your message to Garg Online.`)} target="_blank" rel="noopener">{m.mobile} on WhatsApp</a></p><p className="pre">{m.message}</p><MessageButtons id={m.id} read={!!m.is_read} /></li>)}</ul>
        : <div className="box"><Empty icon="chat" title="No messages yet">Messages from the contact page appear here.</Empty></div>}
      <Pager path="/admin/messages" page={page} total={total} keep={{}} />
    </>
  );
}
