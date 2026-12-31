import type { Metadata, Viewport } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Business } from '@/components/bits';
import { BuyPopup } from '@/components/BuyPopup';
import { CartDrawer } from '@/components/Cart';
import { Dock, Header } from '@/components/Header';
import { Ping } from '@/components/Live';
import { Icon } from '@/components/Icon';
import { ShopProvider } from '@/components/ShopProvider';
import { gateway } from '@/lib/cashfree';
import { getCategories, getPages, getServices, getSettings } from '@/lib/data';
import { fonts } from '@/lib/fonts';
import { SITE_URL } from '@/lib/site';
import { isColor, ORDER_TEXT, SERVICE_TYPES, textOn } from '@/lib/shared';
import type { Settings } from '@/lib/types';
import './style.css';

export const viewport: Viewport = { themeColor: '#0052e8', width: 'device-width', initialScale: 1, viewportFit: 'cover' };
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const name = s.shop_name || 'Garg Online';
  const description = `Design templates, software, printing, websites, accessories and document help from ${name}.`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${name} | ${s.tagline}`, template: `%s | ${name}` },
    description,
    openGraph: { siteName: name, type: 'website', locale: 'en_IN', images: ['/img/share.jpg'] },
  };
}

/** Button colours chosen in the admin. Only real colour codes are used, everything else keeps the original. */
const colours = (s: Settings) => Object.fromEntries((['main', 'buy', 'pay', 'wa'] as const).flatMap((k) => { const c = s[`color_${k}`] ?? ''; return isColor(c) ? [[`--b-${k}`, c], [`--t-${k}`, textOn(c)]] : []; })) as CSSProperties;

export default async function Layout({ children }: { children: ReactNode }) {
  const [s, cats, pages, services] = await Promise.all([getSettings(), getCategories(), getPages(), getServices()]);
  const shop = s.shop_name || 'Garg Online';
  return (
    <html lang="en-IN" className={fonts} data-scroll-behavior="smooth">
      <body style={colours(s)}>
        <a className="skip" href="#main">Skip to content</a>
        <ShopProvider whatsapp={s.whatsapp || s.phone || ''} orderText={s.order_text || ORDER_TEXT} online={gateway} charge={Number(s.delivery_charge) || 0} freeAbove={Number(s.free_delivery_above) || 0}>
          {s.announcement && <p className="announce">{s.announcement}</p>}
          <Header cats={cats} types={[...new Set(services.map((x) => x.type))]} docs={services.filter((x) => x.type === 'document')} shop={shop} />
          {children}
          <footer className="foot">
            <div className="wrap foot-grid">
              <div>
                <Link className="plate" href="/"><Image src="/img/logo.png" alt={shop} width={900} height={221} sizes="380px" /></Link>
                <p>{s.footer_note}</p>
                <p className="social">{(['instagram', 'facebook', 'youtube'] as const).map((k) => /^https?:\/\//i.test(s[k] ?? '') && <a key={k} href={s[k]} target="_blank" rel="noopener" aria-label={k}><Icon n={k} /></a>)}</p>
              </div>
              <div><h2>Shop</h2>{cats.filter((c) => !c.parent_id).map((c) => <Link key={c.id} href={`/shop?cat=${c.slug}`}>{c.name}</Link>)}<Link href="/csc-special">CSC Special</Link><Link href="/tools">Free tools</Link></div>
              <div><h2>Services</h2>{Object.entries(SERVICE_TYPES).filter(([k]) => services.some((x) => x.type === k)).map(([k, t]) => <Link key={k} href={`/services#${k}`}>{t.label}</Link>)}</div>
              <div><h2>Help</h2><Link href="/track">Track order or booking</Link><Link href="/contact">Contact Us</Link>{pages.map((p) => <Link key={p.id} href={`/page/${p.slug}`}>{p.title}</Link>)}</div>
            </div>
            <div className="wrap foot-end"><Business s={s} /><p>© {new Date().getFullYear()} {s.legal_name || shop}. All Rights Reserved.</p></div>
          </footer>
          <Dock />
          <Ping />
          <CartDrawer />
          <BuyPopup />
        </ShopProvider>
      </body>
    </html>
  );
}
