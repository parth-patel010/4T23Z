import 'server-only';
import { randomInt } from 'node:crypto';
import { headers } from 'next/headers';
import { count, insert, run } from './db';

export const text = (f: FormData, k: string, max = 255): string => {
  const v = f.get(k);
  return typeof v === 'string' ? v.replaceAll('\0', '').trim().slice(0, max) : '';
};
export const pick = <T extends object>(v: string, list: T, fallback: keyof T): keyof T => (Object.hasOwn(list, v) ? (v as keyof T) : fallback);

export async function ip(): Promise<string> {
  // The last address is the one added by our own server or proxy; earlier ones can be made up by the visitor
  return ((await headers()).get('x-forwarded-for') ?? 'local').split(',').pop()!.trim().slice(0, 60);
}
/** False when this visitor (or email) has done the same thing too many times. */
export async function throttle(kind: string, max: number, minutes: number, who?: string): Promise<boolean> {
  who ??= await ip();
  await run('DELETE FROM throttle WHERE created_at < NOW() - INTERVAL 1 DAY');
  if ((await count(`SELECT COUNT(*) FROM throttle WHERE kind=? AND who=? AND created_at > NOW() - INTERVAL ${Math.floor(minutes)} MINUTE`, [kind, who])) >= max) return false;
  await insert('throttle', { kind, who });
  return true;
}
export function makeNo(prefix: string): string {
  const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const d = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(2, 10).replaceAll('-', '');
  return `${prefix}${d}-${Array.from({ length: 5 }, () => abc[randomInt(32)]).join('')}`;
}
export async function uniqueSlug(table: 'products' | 'categories' | 'services' | 'pages', name: string, id = 0): Promise<string> {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';
  for (let i = 1; ; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!(await count(`SELECT COUNT(*) FROM ${table} WHERE slug=? AND id<>?`, [slug, id]))) return slug;
  }
}
