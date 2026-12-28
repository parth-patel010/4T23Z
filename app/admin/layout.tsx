import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { fonts } from '@/lib/fonts';
import './admin.css';

export const metadata: Metadata = { title: { default: 'Admin | Garg Online', template: '%s | Garg Online admin' }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: '#00104f', width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en-IN" className={fonts}><body>{children}</body></html>;
}
