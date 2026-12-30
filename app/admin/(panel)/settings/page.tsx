import { SettingsForm } from '@/components/admin/forms';
import { Head } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';
import { gateway, mode } from '@/lib/cashfree';
import { getSettings } from '@/lib/data';

export const metadata = { title: 'Settings' };
export default async function SettingsPage() {
  await requireAdmin();
  return <><Head title="Settings" sub="Changes show on the website right away." />
    <section className="box pay-state"><div className="bh"><h2>Online payment (Cashfree)</h2><span className={`pill ${gateway ? (mode === 'production' ? 'good' : 'warn') : 'grey'}`}>{gateway ? (mode === 'production' ? 'On' : 'On, test mode') : 'Off'}</span></div>
      <p className="fh">{gateway ? (mode === 'production' ? 'Customers can pay by UPI, card or net banking. Orders are marked paid by themselves.' : 'Test keys are in use, so no real money moves.') : 'Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY to the website’s server settings (Vercel, Environment Variables) and redeploy. Until then, customers pay with the UPI QR code.'}</p></section>
    <SettingsForm s={await getSettings()} /></>;
}
