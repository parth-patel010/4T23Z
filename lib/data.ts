import 'server-only';
import { memo, row, rows } from './db';
import { tree } from './shared';
import type { Card, Category, Faq, Order, OrderItem, Page, Product, Review, Service, Settings, Slide, Special, Stats } from './types';

const CARD = 'id, category_id, kind, name, name_hi, slug, format, mrp, price, stock, image';

/** Products people can see: switched on, and not inside a hidden category or a hidden main category. */
export const SHOWN = 'is_active=1 AND (category_id IS NULL OR category_id IN (SELECT c.id FROM categories c LEFT JOIN categories m ON m.id=c.parent_id WHERE c.is_active=1 AND COALESCE(m.is_active,1)=1))';

export const getSettings = () =>
  memo<Settings>('settings', async () => Object.fromEntries((await rows<{ skey: string; svalue: string | null }>('SELECT skey, svalue FROM settings')).map((r) => [r.skey, r.svalue ?? ''])));
/** Main categories, each followed by its sub-categories. A main category also counts the products of its sub-categories. */
export const getCategories = () =>
  memo('categories', async () => {
    const list = await rows<Category & { n: number }>('SELECT c.id, c.parent_id, c.name, c.slug, c.tagline, c.icon, c.image, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id AND p.is_active=1) AS n FROM categories c LEFT JOIN categories m ON m.id=c.parent_id WHERE c.is_active=1 AND COALESCE(m.is_active,1)=1 ORDER BY c.sort_order, c.id');
    return tree(list).map((c): Category => ({ ...c, n: list.reduce((t, x) => t + (x.id === c.id || x.parent_id === c.id ? x.n : 0), 0) }));
  });
export const getServices = () => memo('services', () => rows<Service>('SELECT id, type, name, slug, short_desc, price_from, ask_label FROM services WHERE is_active=1 ORDER BY sort_order, id'));
export const getSlides = () => memo('slides', () => rows<Slide>('SELECT id, title, hindi, subtitle, button_text, button_url, image FROM slides WHERE is_active=1 ORDER BY sort_order, id'));
export const getFaqs = () => memo('faqs', () => rows<Faq>('SELECT id, question, answer FROM faqs WHERE is_active=1 ORDER BY sort_order, id'));
export const getPages = () => memo('pages', () => rows<Page>('SELECT id, title, slug, body FROM pages WHERE is_active=1 ORDER BY sort_order, id'));
export const getHomeProducts = () => memo('home', () => rows<Card>(`SELECT ${CARD} FROM products WHERE ${SHOWN} AND special_id IS NULL AND is_featured=1 ORDER BY sort_order, id LIMIT 24`));
export const getProduct = (slug: string) => memo(`p:${slug}`, () => row<Product>(`SELECT * FROM products WHERE slug=? AND ${SHOWN}`, [slug]));
export const getPictures = (id: number) => memo(`pics:${id}`, async () => (await rows<{ path: string }>('SELECT path FROM product_images WHERE product_id=? ORDER BY sort_order, id', [id])).map((r) => r.path));
export const getRelated = (p: Product) => memo(`rel:${p.id}`, () => rows<Card>(`SELECT ${CARD} FROM products WHERE ${SHOWN} AND special_id IS NULL AND id<>? ORDER BY (category_id <=> ?) DESC, is_featured DESC, sort_order LIMIT 4`, [p.id, p.category_id]));
export const getReviews = (product = 0) =>
  memo(`rev:${product}`, () => rows<Review>(`SELECT r.id, r.name, r.place, r.rating, r.body, r.created_at, p.name AS product FROM reviews r LEFT JOIN products p ON p.id=r.product_id WHERE r.is_active=1 ${product ? 'AND r.product_id=?' : ''} ORDER BY r.sort_order, r.id DESC LIMIT ${product ? 20 : 9}`, product ? [product] : []));

/** A paid picture comes with its hidden product, and shows that product's preview: the original must never reach the browser. */
export const getSpecials = () =>
  memo('specials', async (): Promise<Special[]> => {
    const [list, sold] = await Promise.all([
      rows<Omit<Special, 'buy'>>('SELECT id, title, title_hi, topic, image, price FROM specials WHERE is_active=1 ORDER BY sort_order, id DESC'),
      rows<Card & { special_id: number }>(`SELECT ${CARD}, special_id FROM products WHERE is_active=1 AND special_id IS NOT NULL`),
    ]);
    return list.flatMap((s): Special[] => {
      if (!s.price) return [{ ...s, buy: null }];
      const p = sold.find((x) => x.special_id === s.id);
      return p ? [{ ...s, image: p.image, price: p.price, buy: p }] : [];
    });
  });
/** Real numbers only. An open page reports every 45 seconds, so a visitor counts as live for 2 minutes. */
export const LIVE = 'SELECT COUNT(*) FROM visits WHERE seen_at > NOW() - INTERVAL 2 MINUTE';
export const getStats = () =>
  memo('stats', async (): Promise<Stats> => {
    const [r, s] = await Promise.all([row<Record<keyof Stats, number | null>>(`SELECT (${LIVE}) AS live, (SELECT COUNT(*) FROM visits) AS visits, (SELECT COUNT(*) FROM products WHERE ${SHOWN} AND special_id IS NULL) AS products,
      (SELECT COUNT(DISTINCT mobile) FROM (SELECT mobile FROM orders WHERE payment_status='paid' UNION ALL SELECT mobile FROM bookings WHERE status='completed') c) AS customers,
      (SELECT AVG(rating) FROM reviews WHERE is_active=1) AS rating, (SELECT COUNT(*) FROM reviews WHERE is_active=1) AS reviews`), getSettings()]);
    return { live: Number(r!.live), visits: Number(r!.visits), products: Number(r!.products), customers: Number(r!.customers) + (Number(s.shop_customers) || 0), rating: Number(r!.rating ?? 0), reviews: Number(r!.reviews) };
  });

export const SORTS = {
  popular: ['Recommended', 'is_featured DESC, sort_order, id'],
  new: ['Newest', 'created_at DESC, id DESC'],
  low: ['Price: low to high', 'price, id'],
  high: ['Price: high to low', 'price DESC, id'],
} as const;
export const PER_PAGE = 12;
const like = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

export async function searchProducts(o: { cats: number[]; q: string; format: string; sort: keyof typeof SORTS; page: number }) {
  const where = [SHOWN, 'special_id IS NULL'];
  const args: (string | number)[] = [];
  if (o.cats.length) { where.push(`category_id IN (${o.cats.map(() => '?').join(',')})`); args.push(...o.cats); }
  for (const w of o.q.split(/\s+/).filter(Boolean).slice(0, 5)) {
    where.push('(name LIKE ? OR name_hi LIKE ? OR short_desc LIKE ? OR format LIKE ?)');
    args.push(...Array<string>(4).fill(like(w)));
  }
  return memo(`s:${JSON.stringify(o)}`, async () => {
    const formats = (await rows<{ format: string }>(`SELECT DISTINCT format FROM products WHERE ${where.join(' AND ')} AND format<>'' ORDER BY format`, args)).map((r) => r.format);
    const w = [...where, ...(o.format ? ['format=?'] : [])].join(' AND ');
    const a = [...args, ...(o.format ? [o.format] : [])];
    const total = Number((await row<{ n: number }>(`SELECT COUNT(*) AS n FROM products WHERE ${w}`, a))!.n);
    const pages = Math.max(1, Math.ceil(total / PER_PAGE));
    const page = Math.min(Math.max(1, Math.floor(o.page) || 1), pages);
    const items = await rows<Card>(`SELECT ${CARD} FROM products WHERE ${w} ORDER BY ${SORTS[o.sort][1]} LIMIT ${PER_PAGE} OFFSET ${(page - 1) * PER_PAGE}`, a);
    return { items, formats, total, pages, page };
  });
}
export async function quickSearch(q: string) {
  const l = like(q);
  const [products, services] = await Promise.all([
    rows<Card>(`SELECT ${CARD} FROM products WHERE ${SHOWN} AND special_id IS NULL AND (name LIKE ? OR name_hi LIKE ? OR short_desc LIKE ? OR format LIKE ?) ORDER BY (name LIKE ?) DESC, sort_order LIMIT 6`, [l, l, l, l, l]),
    rows<Service>('SELECT id, type, name, slug FROM services WHERE is_active=1 AND (name LIKE ? OR short_desc LIKE ?) ORDER BY sort_order LIMIT 4', [l, l]),
  ]);
  return { products, services };
}
export function getCards(ids: number[]): Promise<Card[]> {
  return ids.length ? rows<Card>(`SELECT ${CARD} FROM products WHERE ${SHOWN} AND id IN (${ids.map(() => '?').join(',')})`, ids) : Promise.resolve([]);
}
export const getOrder = async (token: string) => (/^[a-f0-9]{32}$/.test(token) ? row<Order>('SELECT * FROM orders WHERE token=?', [token]) : null);
export const getOrderItems = (id: number) =>
  rows<OrderItem>("SELECT i.*, p.image, (COALESCE(p.file_path,'')<>'' OR COALESCE(p.file_link,'')<>'' OR p.special_id IS NOT NULL) AS ready FROM order_items i LEFT JOIN products p ON p.id=i.product_id WHERE i.order_id=? ORDER BY i.id", [id]);
