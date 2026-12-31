/** Simple lists in the admin. One entry here gives a list page, a form and saving. */
import { CAT_ICONS, ORDER_TEXT } from './shared';
export type Field = { key: string; label: string; type: 'text' | 'area' | 'number' | 'money' | 'select' | 'image' | 'price' | 'file' | 'parent' | 'show'; max?: number; required?: boolean; hint?: string; options?: [string, string][]; full?: boolean; rows?: number; large?: boolean };
export type Entity = { title: string; one: string; intro: string; name: string; col?: { key: string; label: string; kind?: 'money' | 'free' | 'stars' }; fields: Field[]; slug?: 'categories' | 'services' | 'pages'; noAdd?: boolean; on: string; order: string; view?: string };

export const ENTITIES = {
  categories: {
    title: 'Categories', one: 'category', intro: 'Groups in the shop menu. Hiding one also hides its products and sub-categories.', name: 'name', col: { key: 'tagline', label: 'Tagline' }, slug: 'categories', on: 'Shown in the shop', order: 'sort_order, id', view: '/shop?cat=',
    fields: [{ key: 'name', label: 'Name', type: 'text', max: 80, required: true }, { key: 'parent_id', label: 'Place under', type: 'parent' },
      { key: 'tagline', label: 'Tagline', type: 'text', max: 160, hint: 'One short line shown in the menu.' },
      { key: 'icon', label: 'Icon', type: 'select', options: [['', 'Automatic, from the name'], ...Object.entries(CAT_ICONS)] as [string, string][], hint: 'Shown on the home page and in the menu.' },
      { key: 'image', label: 'Logo or picture', type: 'image', full: true, hint: 'Optional. Used in place of the icon. A square picture works best.' }],
  },
  specials: {
    title: 'CSC Special', one: 'picture', intro: 'Posters and pictures that visitors download free or buy.', name: 'title', col: { key: 'price', label: 'Price', kind: 'free' }, on: 'Shown on the CSC Special page', order: 'sort_order, id DESC', view: '/csc-special#p',
    fields: [
      { key: 'title', label: 'Title', type: 'text', max: 120, required: true }, { key: 'title_hi', label: 'Hindi title', type: 'text', max: 120 },
      { key: 'topic', label: 'Group', type: 'text', max: 40, hint: 'For example: Shop posters. Pictures with the same group share one filter button.' },
      { key: 'image', label: 'Picture', type: 'image', required: true, full: true, large: true, hint: 'Upload the largest size you have. People get it as a JPG.' },
      { key: 'price', label: 'Free or paid', type: 'price', full: true, hint: 'Visitors see a small picture with GARG ONLINE written across it. They get the clean one after payment.' },
      { key: 'file_path', label: 'File to download', type: 'file', full: true, hint: 'Optional. For example a CDR, PSD, PDF or ZIP, up to 500 MB. People get this file in place of the JPG.' },
    ],
  },
  services: {
    title: 'Services', one: 'service', intro: 'What customers can book.', name: 'name', col: { key: 'price_from', label: 'Price from', kind: 'money' }, slug: 'services', on: 'Can be booked', order: 'type, sort_order, id', view: '/book?service=',
    fields: [
      { key: 'name', label: 'Name', type: 'text', max: 120, required: true },
      { key: 'type', label: 'Group', type: 'select', options: [['graphic', 'Graphic designing'], ['website', 'Website development'], ['printing', 'Printing services'], ['document', 'Document help']] },
      { key: 'short_desc', label: 'Short description', type: 'text', max: 255, full: true },
      { key: 'price_from', label: 'Price from (₹)', type: 'money', hint: 'Use 0 to show “Ask price”.' },
      { key: 'ask_label', label: 'Extra question in the form', type: 'text', max: 80, hint: 'For example: Banner size. Leave empty for none.' },
    ],
  },
  slides: {
    title: 'Home slides', one: 'slide', intro: 'The big pictures at the top of the home page.', name: 'title', col: { key: 'button_text', label: 'Button' }, on: 'Shown on the home page', order: 'sort_order, id', view: '/#',
    fields: [
      { key: 'title', label: 'Heading', type: 'text', max: 120, required: true }, { key: 'hindi', label: 'Hindi line', type: 'text', max: 120 },
      { key: 'subtitle', label: 'Text', type: 'area', max: 255, full: true, rows: 2 },
      { key: 'button_text', label: 'Button text', type: 'text', max: 40 }, { key: 'button_url', label: 'Button link', type: 'text', max: 255, hint: 'For example /shop or /book' },
      { key: 'image', label: 'Picture', type: 'image', required: true, full: true, hint: 'An upright picture works best, about 1000 x 1230 px.' },
    ],
  },
  reviews: {
    title: 'Reviews', one: 'review', intro: 'Reviews sent by customers. They appear only after you approve them.', name: 'name', col: { key: 'rating', label: 'Rating', kind: 'stars' }, noAdd: true, on: 'Approved and shown', order: 'is_active, id DESC',
    fields: [{ key: 'name', label: 'Customer', type: 'show' }, { key: 'place', label: 'City', type: 'show' }, { key: 'rating', label: 'Rating out of 5', type: 'show' }, { key: 'body', label: 'Review', type: 'show', full: true }],
  },
  faqs: {
    title: 'Questions', one: 'question', intro: 'Questions and answers on the home page.', name: 'question', on: 'Shown on the home page', order: 'sort_order, id', view: '/#',
    fields: [{ key: 'question', label: 'Question', type: 'text', max: 200, required: true, full: true }, { key: 'answer', label: 'Answer', type: 'area', max: 2000, required: true, full: true, rows: 5 }],
  },
  pages: {
    title: 'Pages', one: 'page', intro: 'About, delivery, refunds and privacy.', name: 'title', slug: 'pages', on: 'Shown in the footer', order: 'sort_order, id', view: '/page/',
    fields: [{ key: 'title', label: 'Title', type: 'text', max: 120, required: true, full: true }, { key: 'body', label: 'Text', type: 'area', max: 60000, required: true, full: true, rows: 18, hint: 'Start a line with “## ” for a heading, or “- ” for a list.' }],
  },
} satisfies Record<string, Entity>;
export type EntityKey = keyof typeof ENTITIES;
export const entity = (k: string): Entity | null => (Object.hasOwn(ENTITIES, k) ? ENTITIES[k as EntityKey] : null);

export type Setting = { key: string; label: string; hint?: string; area?: boolean; max?: number; kind?: 'phone' | 'upi' | 'money' | 'count' | 'url' | 'email' | 'color'; start?: string };
export const SETTINGS: { title: string; note?: string; fields: Setting[] }[] = [
  { title: 'WhatsApp', note: 'Orders and chats from the website come to this number.', fields: [
    { key: 'whatsapp', label: 'WhatsApp number', kind: 'phone', hint: 'Used by “Order on WhatsApp” and every chat button. If empty, the phone number below is used.' },
    { key: 'order_text', label: 'First line of an order message', start: ORDER_TEXT, hint: 'The product, quantity, price and link are added below it.' }] },
  { title: 'Button colours', note: 'The text on each button turns white or dark by itself, so it stays easy to read.', fields: [
    { key: 'color_buy', label: 'Buy now', kind: 'color', start: '#0052e8' }, { key: 'color_pay', label: 'Pay online', kind: 'color', start: '#0052e8' },
    { key: 'color_wa', label: 'WhatsApp', kind: 'color', start: '#0f7f43' }, { key: 'color_main', label: 'Other buttons', kind: 'color', start: '#0052e8' }] },
  { title: 'Contact details', note: 'Empty details stay hidden on the website.', fields: [
    { key: 'phone', label: 'Phone number', kind: 'phone' }, { key: 'email', label: 'Email', kind: 'email' }, { key: 'hours', label: 'Open hours' }, { key: 'address', label: 'Shop address', area: true }] },
  { title: 'UPI payments', note: 'Each order shows a QR code with the exact amount, made from this UPI ID.', fields: [{ key: 'upi_id', label: 'UPI ID', kind: 'upi', hint: 'Check every letter. Payments go straight to this ID.' }, { key: 'upi_name', label: 'Name on the UPI account' }] },
  { title: 'Delivery', fields: [{ key: 'delivery_charge', label: 'Delivery charge (₹)', kind: 'money' }, { key: 'free_delivery_above', label: 'Free delivery above (₹)', kind: 'money', hint: 'Use 0 to always charge.' }] },
  { title: 'Legal details', fields: [{ key: 'legal_name', label: 'Business name', hint: 'Shown in the footer, on Contact and on every information page.' }, { key: 'owner', label: 'Owned and operated by', hint: 'Full legal name, for example: A. SHARMA (Proprietorship)' }, { key: 'website', label: 'Website', kind: 'url' }] },
  { title: 'Shop', fields: [{ key: 'shop_name', label: 'Shop name' }, { key: 'tagline', label: 'Tagline' }, { key: 'announcement', label: 'Line at the top of every page', hint: 'Leave empty to hide it.' }, { key: 'footer_note', label: 'Footer note', area: true }] },
  { title: 'Numbers on the home page', note: 'People online now, visits, paid customers and reviews are counted by the website itself. Customers appear from 10 and visits from 100.', fields: [{ key: 'shop_customers', label: 'Customers served at your shop so far', kind: 'count', hint: 'Your real number from before this website. New website customers are added to it. Leave empty to count the website only.' }] },
  { title: 'Social links', fields: [{ key: 'instagram', label: 'Instagram link', kind: 'url' }, { key: 'facebook', label: 'Facebook link', kind: 'url' }, { key: 'youtube', label: 'YouTube link', kind: 'url' }] },
];
