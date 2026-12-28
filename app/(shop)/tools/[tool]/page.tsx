import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageShell } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { ToolBox } from '@/components/ToolBox';
import { TOOLS } from '@/lib/shared';

type Props = { params: Promise<{ tool: string }> };
const load = async ({ params }: Props) => { const { tool } = await params; return Object.hasOwn(TOOLS, tool) ? { key: tool, ...TOOLS[tool] } : notFound(); };
export const generateMetadata = async (x: Props): Promise<Metadata> => { const t = await load(x); return { title: t.name, description: `${t.text}. Free, and your files stay on your device.` }; };
export default async function Page(x: Props) {
  const t = await load(x);
  return (
    <PageShell>
      <section className="page-top"><div className="wrap"><h1>{t.name}</h1><p>{t.text}. Your files stay on this device.</p></div></section>
      <section className="band slim"><div className="wrap tl">
        <nav className="tl-nav" aria-label="Tools">{Object.entries(TOOLS).map(([k, v]) => <Link key={k} href={`/tools/${k}`} aria-current={k === t.key ? 'page' : undefined}><Icon n={v.icon} s={22} />{v.name}</Link>)}</nav>
        <ToolBox key={t.key} tool={t.key} />
      </div></section>
    </PageShell>
  );
}
