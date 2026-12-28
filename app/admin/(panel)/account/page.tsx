import { PasswordForm } from '@/components/admin/forms';
import { Head } from '@/components/admin/parts';
import { requireAdmin } from '@/lib/auth';

export const metadata = { title: 'Your account' };
export default async function Account() {
  const a = await requireAdmin();
  return <><Head title="Your account" /><PasswordForm email={a.email} /></>;
}
