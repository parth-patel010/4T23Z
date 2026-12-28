import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Business, PageShell, Rich } from '@/components/bits';
import { getPages, getSettings } from '@/lib/data';

type Props = { params: Promise<{ slug: string }> };
const load = async ({ params }: Props) => { const { slug } = await params; return (await getPages()).find((p) => p.slug === slug) ?? notFound(); };
export const generateMetadata = async (x: Props): Promise<Metadata> => ({ title: (await load(x)).title });
export default async function Page(x: Props) {
  const [p, s] = await Promise.all([load(x), getSettings()]);
  return (
    <PageShell>
      <section className="page-top"><div className="wrap"><h1>{p.title}</h1></div></section>
      <section className="band slim"><div className="wrap">
        {p.slug === 'about' && <Image className="about-pic" src="/img/banner.webp" alt="Garg Online: software, accessories, printing, graphic design and websites" width={1671} height={941} sizes="(max-width: 1288px) 96vw, 1240px" loading="eager" />}
        <div className="prose"><Rich text={p.body} /></div>
        <div className="panel tint biz-panel"><h2>Business details</h2><Business s={s} /></div></div></section>
    </PageShell>
  );
}
