import type { ReactNode } from 'react';
import { Shell, Toasts } from '@/components/admin/ui';
import { requireAdmin } from '@/lib/auth';
import { row } from '@/lib/db';

export default async function Panel({ children }: { children: ReactNode }) {
  const a = await requireAdmin();
  const counts = await row<Record<string, number>>(`SELECT
    (SELECT COUNT(*) FROM orders WHERE status<>'cancelled' AND (payment_status='submitted' OR (payment_status='paid' AND status IN ('new','processing')))) AS orders,
    (SELECT COUNT(*) FROM bookings WHERE status='new') AS bookings,
    (SELECT COUNT(*) FROM messages WHERE is_read=0) AS messages,
    (SELECT COUNT(*) FROM reviews WHERE is_active=0) AS reviews`);
  return <><Shell name={a.name} counts={counts ?? {}}>{children}</Shell><Toasts /></>;
}
