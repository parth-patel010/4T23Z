import 'server-only';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { row, run } from './db';

export type Admin = { id: number; name: string; email: string };
const COOKIE = 'garg_admin';
const DAYS = 7;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (x, k) => (x ? no(x) : ok(k))));

// scripts/setup.mjs writes the same format: salt:key in hex
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(pw, salt)).toString('hex')}`;
}
export async function checkPassword(pw: string, stored: string | undefined): Promise<boolean> {
  // Unknown emails take the same time as wrong passwords
  const [salt, key] = (stored ?? `${'00'.repeat(16)}:${'00'.repeat(64)}`).split(':');
  const got = await derive(pw, Buffer.from(salt, 'hex'));
  const want = Buffer.from(key, 'hex');
  return got.length === want.length && timingSafeEqual(got, want) && stored !== undefined;
}
export async function startSession(adminId: number): Promise<void> {
  const token = randomBytes(32).toString('hex');
  await run('DELETE FROM sessions WHERE expires_at < NOW()');
  await run(`INSERT INTO sessions (id, admin_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ${DAYS} DAY)`, [sha(token), adminId]);
  const https = (await headers()).get('x-forwarded-proto')?.split(',')[0] === 'https';
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: https, path: '/', maxAge: DAYS * 86400 });
}
export async function endSession(): Promise<void> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await run('DELETE FROM sessions WHERE id=?', [sha(t)]);
  jar.delete(COOKIE);
}
export const currentAdmin = cache(async (): Promise<Admin | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  return t ? row<Admin>('SELECT a.id, a.name, a.email FROM sessions s JOIN admins a ON a.id=s.admin_id WHERE s.id=? AND s.expires_at > NOW()', [sha(t)]) : null;
});
/** Every admin page and every admin action calls this first. */
export async function requireAdmin(): Promise<Admin> {
  return (await currentAdmin()) ?? redirect('/admin/login');
}
