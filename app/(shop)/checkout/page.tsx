import { PageShell } from '@/components/bits';
import { CheckoutForm } from '@/components/forms';

export const metadata = { title: 'Checkout', robots: { index: false } };
export default function Page() {
  return <PageShell><section className="page-top"><div className="wrap"><h1>Checkout</h1><p>No account needed. Your order page keeps everything in one place.</p></div></section><section className="band slim"><div className="wrap"><CheckoutForm /></div></section></PageShell>;
}
