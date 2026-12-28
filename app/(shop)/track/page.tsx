import { PageShell } from '@/components/bits';
import { TrackForm } from '@/components/forms';

export const metadata = { title: 'Track order or booking' };
export default async function Page({ searchParams }: { searchParams: Promise<{ no?: string | string[] }> }) {
  const { no } = await searchParams;
  return <PageShell><section className="page-top"><div className="wrap"><h1>Track order or booking</h1><p>Enter the number we gave you and the mobile number you used.</p></div></section><section className="band slim"><div className="wrap"><TrackForm start={typeof no === 'string' ? no.slice(0, 20) : ''} /></div></section></PageShell>;
}
