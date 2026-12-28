import { setDefaultResultOrder } from 'node:dns';
import 'server-only';
import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { connection } from 'next/server';

// Prefer IPv4: hosts such as Hostinger allow remote access by address, and home IPv6 addresses change often
setDefaultResultOrder('ipv4first');

type Param = string | number | null;
type Conn = Pool | PoolConnection;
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

export async function rows<T>(sql: string, p: Param[] = [], c: Conn = db()): Promise<T[]> {
  const [r] = await c.execute<RowDataPacket[]>(sql, p);
  return r as T[];
}
export async function row<T>(sql: string, p: Param[] = [], c: Conn = db()): Promise<T | null> {
  return (await rows<T>(sql, p, c))[0] ?? null;
}
export async function count(sql: string, p: Param[] = [], c: Conn = db()): Promise<number> {
  const r = await row<Record<string, number>>(sql, p, c);
  return r ? Number(Object.values(r)[0] ?? 0) : 0;
}
export async function run(sql: string, p: Param[] = [], c: Conn = db()): Promise<ResultSetHeader> {
  const [r] = await c.execute<ResultSetHeader>(sql, p);
  return r;
}
/** Table and column names always come from our own code, never from a request. */
export async function insert(table: string, data: Record<string, Param>, c: Conn = db()): Promise<number> {
  const k = Object.keys(data);
  const r = await run(`INSERT INTO \`${table}\` (${k.map((x) => `\`${x}\``).join(',')}) VALUES (${k.map(() => '?').join(',')})`, Object.values(data), c);
  return r.insertId;
}
export async function update(table: string, data: Record<string, Param>, id: number, c: Conn = db()): Promise<void> {
  await run(`UPDATE \`${table}\` SET ${Object.keys(data).map((x) => `\`${x}\`=?`).join(',')} WHERE id=?`, [...Object.values(data), id], c);
}
export async function transaction<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const c = await db().getConnection();
  try {
    await c.beginTransaction();
    const r = await fn(c);
    await c.commit();
    return r;
  } catch (x) {
    await c.rollback();
    throw x;
  } finally {
    c.release();
  }
}

/** Shop content is kept in memory for a minute, and cleared at once when the admin saves something. */
export async function memo<T>(key: string, load: () => Promise<T>): Promise<T> {
  await connection();
  const m = (g.memo ??= new Map());
  const hit = m.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.value as Promise<T>;
  const value = load();
  if (m.size > 500) m.clear();
  m.set(key, { at: Date.now(), value });
  value.catch(() => m.delete(key));
  return value;
}
export const clearMemo = () => g.memo?.clear();
