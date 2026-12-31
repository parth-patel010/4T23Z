import { setDefaultResultOrder } from 'node:dns';
import 'server-only';
import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { revalidateTag, unstable_cache } from 'next/cache';
import { connection } from 'next/server';
import { cache } from 'react';

// Prefer IPv4: hosts such as Hostinger allow remote access by address, and home IPv6 addresses change often
setDefaultResultOrder('ipv4first');

type Param = string | number | null;
const g = globalThis as unknown as { pool?: Pool; memo?: Map<string, { at: number; value: Promise<unknown> }> };

export function db(): Pool {
  if (!g.pool) {
    const host = process.env.DB_HOST || 'localhost';
    g.pool = mysql.createPool({
      host,
      // MySQL 8 logins: fine without TLS on the same machine, never over a network
      allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(host),
      ssl: process.env.DB_SSL === 'true' ? {} : undefined,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      charset: 'utf8mb4_unicode_ci',
      connectionLimit: 10,
      dateStrings: true,
      decimalNumbers: true,
    });
    // Dates are stored and shown in Indian time
    g.pool.pool.on('connection', (c) => c.query("SET time_zone = '+05:30'"));
  }
  return g.pool;
}

/** Hostinger closes connections after 20 idle seconds, and Vercel pauses the site between visits, so an old connection may be dead without us knowing. */
const MAX_IDLE = 10_000;
const freed = new WeakMap<object, number>();
async function borrow(): Promise<PoolConnection> {
  for (;;) {
    const c = await db().getConnection();
    const at = freed.get(c.connection);
    if (at === undefined || Date.now() - at < MAX_IDLE) return c;
    c.destroy();
  }
}
function giveBack(c: PoolConnection) {
  freed.set(c.connection, Date.now());
  c.release();
}
async function execute<R extends RowDataPacket[] | ResultSetHeader>(sql: string, p: Param[], c?: PoolConnection): Promise<R> {
  const own = c ?? (await borrow());
  try {
    return (await own.execute<R>(sql, p))[0];
  } finally {
    if (!c) giveBack(own);
  }
}

export async function rows<T>(sql: string, p: Param[] = [], c?: PoolConnection): Promise<T[]> {
  return (await execute<RowDataPacket[]>(sql, p, c)) as T[];
}
export async function row<T>(sql: string, p: Param[] = [], c?: PoolConnection): Promise<T | null> {
  return (await rows<T>(sql, p, c))[0] ?? null;
}
export async function count(sql: string, p: Param[] = [], c?: PoolConnection): Promise<number> {
  const r = await row<Record<string, number>>(sql, p, c);
  return r ? Number(Object.values(r)[0] ?? 0) : 0;
}
export async function run(sql: string, p: Param[] = [], c?: PoolConnection): Promise<ResultSetHeader> {
  return execute<ResultSetHeader>(sql, p, c);
}
/** Table and column names always come from our own code, never from a request. */
export async function insert(table: string, data: Record<string, Param>, c?: PoolConnection): Promise<number> {
  const k = Object.keys(data);
  const r = await run(`INSERT INTO \`${table}\` (${k.map((x) => `\`${x}\``).join(',')}) VALUES (${k.map(() => '?').join(',')})`, Object.values(data), c);
  return r.insertId;
}
export async function update(table: string, data: Record<string, Param>, id: number, c?: PoolConnection): Promise<void> {
  await run(`UPDATE \`${table}\` SET ${Object.keys(data).map((x) => `\`${x}\`=?`).join(',')} WHERE id=?`, [...Object.values(data), id], c);
}
export async function transaction<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const c = await borrow();
  try {
    await c.beginTransaction();
    const r = await fn(c);
    await c.commit();
    return r;
  } catch (x) {
    await c.rollback().catch(() => {}); // keep the first error if the connection is gone
    throw x;
  } finally {
    giveBack(c);
  }
}

/** Hosts such as Vercel run several copies of the site, each with its own memory. This number is shared by all of them and changes when the admin saves something, so every copy drops its old content at once. */
const version = cache(unstable_cache(async () => `${Date.now()}.${Math.random()}`, ['content-version'], { tags: ['content'], revalidate: false }));
/** Shop content is kept in memory for a minute, or until the admin saves something. */
export async function memo<T>(name: string, load: () => Promise<T>): Promise<T> {
  await connection();
  const key = `${await version()} ${name}`;
  const m = (g.memo ??= new Map());
  const hit = m.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.value as Promise<T>;
  const value = load();
  if (m.size > 500) m.clear();
  m.set(key, { at: Date.now(), value });
  value.catch(() => m.delete(key));
  return value;
}
export const clearMemo = () => { g.memo?.clear(); revalidateTag('content', { expire: 0 }); };
