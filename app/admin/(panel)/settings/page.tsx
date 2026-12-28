import { SettingsForm } from '@/components/admin/forms';
import { Head } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/data';

export const metadata = { title: 'Settings' };
export default async function SettingsPage() {
  await requireAdmin();
  return <><Head title="Settings" sub="Changes show on the website right away." /><SettingsForm s={await getSettings()} /></>;
}
