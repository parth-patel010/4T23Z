import Link from 'next/link';
import { PageShell } from '@/components/bits';

export const metadata = { title: 'Page not found' };
export default function NotFound() {
  return <PageShell><section className="band"><div className="wrap"><div className="empty"><h1>This page is not here</h1><p>The link may be old, or the product may have been removed.</p><p className="acts"><Link className="btn" href="/shop">Go to the shop</Link><Link className="btn ghost" href="/">Home</Link></p></div></div></section></PageShell>;
}
