import Image from 'next/image';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/ui';
import { currentAdmin } from '@/lib/auth';

export const metadata = { title: 'Sign in' };
export default async function Login() {
  if (await currentAdmin()) redirect('/admin');
  return (
    <main className="login" id="main">
      <div className="login-box"><Image src="/img/logo.png" alt="Garg Online" width={900} height={221} sizes="460px" loading="eager" /><h1>Shop admin</h1><LoginForm /><a href="/">Back to the website</a></div>
    </main>
  );
}
