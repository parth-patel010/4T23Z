// Creates the database, tables, sample content and your admin login.  Run: npm run setup
// Safe to run again: it never overwrites existing content.
import { createHmac, randomBytes, scryptSync } from 'node:crypto';
import { setDefaultResultOrder } from 'node:dns';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import mysql from 'mysql2/promise';
import sharp from 'sharp';

// Prefer IPv4: hosts such as Hostinger allow remote access by address, and home IPv6 addresses change often
setDefaultResultOrder('ipv4first');
const root = new URL('..', import.meta.url);
try { process.loadEnvFile(new URL('.env', root)); } catch { /* the values may already be set on the server */ }
const { DB_HOST = 'localhost', DB_PORT = '3306', DB_NAME, DB_USER, DB_PASSWORD = '', DB_SSL } = process.env;
const stop = (m) => { console.error('\n' + m); process.exit(1); };
if (!DB_NAME || !DB_USER) stop('Copy .env.example to .env and fill in your MySQL details first.');
if (!/^[\w-]{1,64}$/.test(DB_NAME)) stop('DB_NAME can use letters, numbers, - and _ only.');

const sql = (f) => readFileSync(new URL(`database/${f}`, root), 'utf8');
const base = { host: DB_HOST, port: Number(DB_PORT), user: DB_USER, password: DB_PASSWORD, charset: 'utf8mb4_unicode_ci', multipleStatements: true, allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(DB_HOST), ssl: DB_SSL === 'true' ? {} : undefined };
let db;
try {
  db = await mysql.createConnection({ ...base, database: DB_NAME });
} catch (x) {
  if (x.code !== 'ER_BAD_DB_ERROR') stop(`Could not connect to MySQL: ${x.message}\nCheck the details in .env and that MySQL is running.`);
  const c = await mysql.createConnection(base);
  await c.query(`CREATE DATABASE \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await c.end();
  db = await mysql.createConnection({ ...base, database: DB_NAME });
  console.log(`Created database ${DB_NAME}`);
}
await db.query("SET time_zone = '+05:30'");
const [[{ n: hadSpecials }]] = await db.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='specials'");
await db.query(sql('schema.sql'));
// Columns added after the first version
for (const [table, column, type] of [['orders', 'gateway_id', "VARCHAR(45) NOT NULL DEFAULT '' AFTER payment_status"], ['orders', 'paid_by', "VARCHAR(10) NOT NULL DEFAULT '' AFTER gateway_id"],
  ['categories', 'parent_id', "INT UNSIGNED NULL COMMENT 'Set for a sub-category' AFTER id"], ['categories', 'icon', "VARCHAR(20) NOT NULL DEFAULT '' AFTER tagline"], ['categories', 'image', "VARCHAR(255) NOT NULL DEFAULT '' AFTER icon"],
  ['specials', 'price', "DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT '0 = free' AFTER image"], ['specials', 'file_path', "VARCHAR(255) NOT NULL DEFAULT '' AFTER price"], ['specials', 'file_name', "VARCHAR(255) NOT NULL DEFAULT '' AFTER file_path"],
  ['products', 'special_id', 'INT UNSIGNED NULL UNIQUE AFTER id']]) {
  const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=?', [table, column]);
  if (!n) { await db.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${type}`); console.log(`Added ${table}.${column}`); }
}
console.log('Tables are ready');
if (!hadSpecials) { await db.query(sql('specials.sql')); console.log('First CSC Special pictures added'); }
// Previews of paid CSC Special pictures used to have the shop name across them. Make those again from the original, without it
const [marked] = await db.query("SELECT p.id, p.format, s.image FROM products p JOIN specials s ON s.id=p.special_id WHERE p.short_desc LIKE '%without the watermark%'");
for (const p of marked) {
  try {
    const image = await cleanPreview(p.image);
    await db.execute('UPDATE products SET image=?, short_desc=?, description=? WHERE id=?', [image, `Full-size ${p.format} file.`, `You get the full-size ${p.format} file, ready to print or share. Download it from your order page after payment.`, p.id]);
    console.log(`Made preview ${p.id} again without the watermark`);
  } catch (x) { console.error(`Preview ${p.id} could not be made again: ${x.message}`); }
}
const [[{ n: hasContent }]] = await db.query('SELECT (SELECT COUNT(*) FROM settings) + (SELECT COUNT(*) FROM products) AS n');
if (hasContent) console.log('Content already exists, so the samples were skipped');
else { await db.query(sql('seed.sql')); console.log('Sample products, services and pages added'); }

const [[{ n: admins }]] = await db.query('SELECT COUNT(*) AS n FROM admins');
if (admins) console.log('An admin login already exists');
else {
  let { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: pw } = process.env;
  // Some hosts close a connection that is idle for 20 seconds, so do not hold one open while you type
  await db.end();
  if (!name || !email || !pw) {
    if (!process.stdin.isTTY) stop('Run this in a terminal, or set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.');
    const io = createInterface({ input: process.stdin, output: process.stdout });
    console.log('\nCreate your admin login');
    name = (await io.question('Your name: ')).trim();
    email = (await io.question('Email: ')).trim();
    pw = await io.question('Password (8 characters or more): ');
    io.close();
  }
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) stop('Please give a name and a valid email.');
  if (pw.length < 8) stop('The password needs 8 characters or more. Run npm run setup again.');
  db = await mysql.createConnection({ ...base, database: DB_NAME });
  const salt = randomBytes(16);
  const hash = `${salt.toString('hex')}:${scryptSync(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('hex')}`;
  await db.execute('INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)', [name, email.toLowerCase(), hash]);
  console.log('Admin login created');
}
await db.end();
console.log('\nDone. Start the site with: npm run build && npm start');

async function cleanPreview(from) {
  const media = (process.env.MEDIA_URL ?? '').trim().replace(/\/$/, ''), key = (process.env.MEDIA_KEY ?? '').trim(), remote = media && key;
  const old = from.split('/').pop(), name = randomBytes(12).toString('hex') + '.webp';
  const ask = async (url, o) => { const r = await fetch(url, { ...o, signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`the upload server answered ${r.status}`); return r; };
  const original = !from.startsWith('/uploads/') ? await readFile(new URL(`public/img/csc/${old}`, root)) : remote ? Buffer.from(await (await ask(`${media}/p/${old}`)).arrayBuffer()) : await readFile(new URL(`storage/uploads/${old}`, root));
  const pic = await sharp(original).flatten({ background: '#fff' }).resize(900, 900, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  if (remote) {
    const exp = String(Math.floor(Date.now() / 1000) + 120), sig = createHmac('sha256', key).update(['PUT', `/p/${name}`, exp, ''].join('\n')).digest('hex');
    await ask(`${media}/p/${name}?${new URLSearchParams({ exp, sig })}`, { method: 'PUT', body: pic });
  } else { await mkdir(new URL('storage/uploads/', root), { recursive: true }); await writeFile(new URL(`storage/uploads/${name}`, root), pic); }
  return '/uploads/' + name;
}
