import { PageShell } from '@/components/bits';
import { Specials } from '@/components/Specials';
import { getSpecials } from '@/lib/data';

export const metadata = { title: 'CSC Special', description: 'Ready posters and pictures for CSC and cyber cafe shops. Free and paid designs, ready to download.' };
export default async function Page() {
  const list = await getSpecials();
  return (
    <PageShell>
      <section className="page-top"><div className="wrap"><h1>CSC Special</h1><p>Ready posters for your shop wall and WhatsApp status. Download the free ones at once, or buy the others and download them after payment.</p></div></section>
      <section className="band slim"><div className="wrap">{list.length ? <Specials list={list} /> : <div className="empty"><h2>New pictures are coming soon</h2><p>Please look again in a few days.</p></div>}</div></section>
    </PageShell>
  );
}
