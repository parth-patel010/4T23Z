import { PageShell } from '@/components/bits';
import { BookingForm } from '@/components/forms';
import { getServices } from '@/lib/data';
import { today } from '@/lib/today';

export const metadata = { title: 'Book a service', description: 'Fill this once. We confirm the price before starting any work.' };
export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string | string[] }> }) {
  const { service } = await searchParams;
  const pick = typeof service === 'string' ? service : '';
  return <PageShell><section className="band blue"><div className="wrap"><div className="head"><h1>Book a service</h1><p>Fill this once. We confirm the price before starting any work.</p></div><BookingForm key={pick} services={await getServices()} pick={pick} today={today()} full /></div></section></PageShell>;
}
