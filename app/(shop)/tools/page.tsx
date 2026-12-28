import Link from 'next/link';
import { PageShell } from '@/components/bits';
import { Icon } from '@/components/Icon';
import { TOOLS } from '@/lib/shared';

export const metadata = { title: 'Free tools', description: 'Free photo and PDF tools for forms. Files stay on your device.' };
export default function Page() {
  return <PageShell><section className="page-top"><div className="wrap"><h1>Free tools</h1><p>Photo and PDF tools for form work. Your files stay on this device.</p></div></section>
    <section className="band slim"><div className="wrap"><div className="tools">{Object.entries(TOOLS).map(([k, t]) => <Link key={k} href={`/tools/${k}`} prefetch><Icon n={t.icon} s={30} /><b>{t.name}</b><span>{t.text}</span></Link>)}</div></div></section></PageShell>;
}
