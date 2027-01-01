export type Category = { id: number; parent_id: number | null; name: string; slug: string; tagline: string; icon: string; image: string; n?: number };
export type Special = { id: number; title: string; title_hi: string; topic: string; image: string; price: number; buy: Card | null };
export type Stats = { live: number; visits: number; customers: number; products: number; rating: number; reviews: number };
export type Product = {
  id: number; category_id: number | null; kind: 'digital' | 'physical'; name: string; name_hi: string; slug: string; format: string;
  short_desc: string; description: string | null; includes: string | null; mrp: number; price: number; stock: number | null; image: string;
  demo_url: string; file_path: string; file_name: string; file_link: string; is_featured: number; is_active: number; sort_order: number; created_at: string;
};
/** What the browser is allowed to see: no file locations. */
export type Card = Pick<Product, 'id' | 'category_id' | 'kind' | 'name' | 'name_hi' | 'slug' | 'format' | 'mrp' | 'price' | 'stock' | 'image'>;
export type ShopItem = Card & Pick<Product, 'short_desc'>;
export type ServiceType = 'graphic' | 'website' | 'printing' | 'document';
export type Service = { id: number; type: ServiceType; name: string; slug: string; short_desc: string; price_from: number; ask_label: string };
export type Slide = { id: number; title: string; hindi: string; subtitle: string; button_text: string; button_url: string; image: string };
export type Review = { id: number; name: string; place: string; rating: number; body: string; product: string | null; created_at: string };
export type Faq = { id: number; question: string; answer: string };
export type Page = { id: number; title: string; slug: string; body: string };
export type PayStatus = 'pending' | 'submitted' | 'paid' | 'rejected';
export type OrderStatus = 'new' | 'processing' | 'shipped' | 'completed' | 'cancelled';
export type Order = {
  id: number; order_no: string; token: string; name: string; mobile: string; email: string; address: string | null; subtotal: number; delivery: number;
  total: number; utr: string; payment_status: PayStatus; gateway_id: string; paid_by: '' | 'online'; status: OrderStatus; admin_note: string; created_at: string; paid_at: string | null;
};
export type OrderItem = { id: number; order_id: number; product_id: number | null; name: string; kind: 'digital' | 'physical'; price: number; qty: number; downloads: number; image: string | null; ready: number };
export type BookingStatus = 'new' | 'in_progress' | 'waiting' | 'completed' | 'cancelled';
export type Booking = {
  id: number; booking_no: string; service_name: string; name: string; mobile: string; extra: string; delivery: 'pdf' | 'home' | 'shop'; message: string | null;
  status: BookingStatus; note_to_customer: string; created_at: string; updated_at: string;
};
export type Settings = Record<string, string>;
export type Result = { ok?: boolean; error?: string; fields?: Record<string, string> };
