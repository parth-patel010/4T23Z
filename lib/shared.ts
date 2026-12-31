/** Small helpers used on both the server and in the browser. */
import type { IconName } from '@/components/Icon';
import type { ServiceType } from './types';

export const SERVICE_TYPES: Record<ServiceType, { label: string; icon: IconName; blurb: string }> = {
  graphic: { label: 'Graphic designing', icon: 'pen', blurb: 'Posters, banners, logos and menus made for your shop.' },
  website: { label: 'Website development', icon: 'globe', blurb: 'A site that shows your work and brings enquiries.' },
  printing: { label: 'Printing services', icon: 'print', blurb: 'Cards, flex and PVC, printed and ready to collect.' },
  document: { label: 'Document help', icon: 'doc', blurb: 'Forms, corrections and reprints, filled in correctly.' },
};
export const BOOKING_STATUS = { new: 'Received', in_progress: 'In progress', waiting: 'Waiting for customer', completed: 'Completed', cancelled: 'Cancelled' } as const;
export const ORDER_STATUS = { new: 'New', processing: 'Processing', shipped: 'Shipped', completed: 'Completed', cancelled: 'Cancelled' } as const;
export const PAY_STATUS = { pending: 'Payment pending', submitted: 'Checking payment', paid: 'Paid', rejected: 'Payment not found' } as const;
export const DELIVERY = { pdf: 'PDF on WhatsApp', home: 'Home delivery', shop: 'Collect from shop' } as const;

export const TOOLS: Record<string, { name: string; icon: IconName; text: string }> = {
  compress: { name: 'Image compressor', icon: 'download', text: 'Bring a photo under the KB limit a form asks for' },
  resize: { name: 'Image resizer', icon: 'crop', text: 'Set the exact width and height in pixels' },
  convert: { name: 'JPG and PNG converter', icon: 'image', text: 'Change a photo from one format to another' },
  pdf: { name: 'Images to PDF', icon: 'doc', text: 'Join photos or scans into one PDF' },
  passport: { name: 'Passport photo sheet', icon: 'user', text: 'Crop once, print a full A4 or 4 x 6 sheet' },
  pan: { name: 'PAN photo and signature', icon: 'pen', text: 'Photo and signature at the size PAN forms use' },
};

/** Main categories in order, each followed by its sub-categories. */
export const tree = <T extends { id: number; parent_id: number | null }>(list: T[]): T[] => {
  const main = (c: T) => !list.some((x) => x.id === c.parent_id);
  return list.filter(main).flatMap((m) => [m, ...list.filter((c) => c.parent_id === m.id)]);
};
/** Icons an admin can give a category. */
export const CAT_ICONS = { pen: 'Design', code: 'Software', box: 'Products', gift: 'Gift', mug: 'Mug', card: 'ID card', image: 'Photo', shirt: 'T-shirt', print: 'Printing', doc: 'Documents', globe: 'Website', star: 'Star', tool: 'Tools', grid: 'Other' } satisfies Partial<Record<IconName, string>>;
const GUESS: [RegExp, keyof typeof CAT_ICONS][] = [[/mug|cup/i, 'mug'], [/gift/i, 'gift'], [/shirt|cloth/i, 'shirt'], [/software|digital|app\b/i, 'code'], [/\bid\b|card/i, 'card'], [/photo|frame|image/i, 'image'], [/design|template|logo/i, 'pen'], [/access|product|suppl/i, 'box'], [/print/i, 'print'], [/web/i, 'globe'], [/form|doc/i, 'doc']];
export const catIcon = (c: { icon: string; name: string }): IconName => (Object.hasOwn(CAT_ICONS, c.icon) ? (c.icon as IconName) : GUESS.find(([r]) => r.test(c.name))?.[1] ?? 'grid');

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (n: number) => '₹' + (Number.isInteger(n) ? inr : inr2).format(n);
export const off = (p: { mrp: number; price: number }) => (p.mrp > p.price ? Math.floor(((p.mrp - p.price) / p.mrp) * 100) : 0);
/** Downloaded straight away, without an order. */
export const isFree = (p: { kind: string; price: number }) => p.kind === 'digital' && p.price === 0;
export const soldOut = (p: { stock: number | null }) => p.stock !== null && p.stock < 1;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** MySQL gives "2026-01-31 18:05:00", already in Indian time. */
export function niceDate(d: string | null, time = false): string {
  const m = /^(\d{4})-(\d\d)-(\d\d)(?: (\d\d):(\d\d))?/.exec(d ?? '');
  if (!m) return '';
  const h = Number(m[4] ?? 0);
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` + (time ? `, ${h % 12 || 12}:${m[5]} ${h < 12 ? 'am' : 'pm'}` : '');
}
export function waLink(number: string, text = ''): string {
  let n = number.replace(/\D/g, '');
  if (n.length === 10) n = '91' + n;
  return n ? `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}` : '/contact';
}
/** Links typed in the admin: our own pages or http(s) only. */
export const safeLink = (u: string) => (/^https?:\/\//i.test(u) || /^\/(?!\/)/.test(u) ? u : '/');
export function cleanMobile(m: string): string {
  let d = m.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}
export const deliveryFor = (sub: number, physical: boolean, charge: number, freeAbove: number) => (!physical || (freeAbove > 0 && sub >= freeAbove) ? 0 : charge);

export const ORDER_TEXT = 'Hello, I want to buy this:';
const HEX = /^#[0-9a-f]{6}$/i;
export const isColor = (c: string) => HEX.test(c);
/** White text, or navy when the button colour is light (contrast rule from WCAG). */
export function textOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.0575 ? '#ffffff' : '#00104f';
}
