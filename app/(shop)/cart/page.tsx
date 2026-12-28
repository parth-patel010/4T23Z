import { PageShell } from '@/components/bits';
import { CartPage } from '@/components/forms';

export const metadata = { title: 'Your cart', robots: { index: false } };
export default function Page() {
  return <PageShell><section className="page-top"><div className="wrap"><h1>Your cart</h1></div></section><section className="band slim"><div className="wrap"><CartPage /></div></section></PageShell>;
}
