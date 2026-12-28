// Keeps product pictures and paid files for the Garg Online site. No packages needed.
// Pictures are public. Everything else needs a link signed with MEDIA_KEY, which only the site has.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createReadStream, createWriteStream, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { link, open, stat, statfs, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const { MEDIA_KEY = '', MEDIA_DIR = './data', PORT = '4871' } = process.env;
if (MEDIA_KEY.length < 32) { console.error('MEDIA_KEY needs 32 characters or more.'); process.exit(1); }
const MB = 1048576;
const KINDS = { p: { ok: /^[a-f0-9]{24}\.webp$/, max: 6 * MB }, f: { ok: /^[a-f0-9]{32}$/, max: 500 * MB } };
const KEEP_FREE = 2048 * MB; // never fill the disk that other sites on this server use
for (const k of Object.keys(KINDS)) {
  const d = path.join(MEDIA_DIR, k);
  mkdirSync(d, { recursive: true });
  for (const f of readdirSync(d)) if (f.endsWith('.part')) rmSync(path.join(d, f)); // uploads cut off by a restart
}

const signed = (method, where, q) => {
  const exp = q.get('exp') ?? '';
  if (!/^\d{10}$/.test(exp) || Number(exp) * 1000 < Date.now()) return false;
  const want = createHmac('sha256', MEDIA_KEY).update([method, where, exp, q.get('name') ?? ''].join('\n')).digest();
  const got = Buffer.from(q.get('sig') ?? '', 'hex');
  return got.length === want.length && timingSafeEqual(got, want);
};
class Refused extends Error { constructor(status, message) { super(message); this.status = status; } }

async function save(req, file, kind) {
  const max = KINDS[kind].max;
  const size = Number(req.headers['content-length'] ?? 0);
  if (size > max) throw new Refused(413, `This file is too big. The limit is ${max / MB} MB.`);
  if (await stat(file).catch(() => null)) throw new Refused(409, 'This file was already uploaded.');
  const disk = await statfs(MEDIA_DIR);
  if (disk.bavail * disk.bsize - (size || max) < KEEP_FREE) throw new Refused(507, 'The upload server is almost full.');
  const part = `${file}.${process.pid}-${Date.now()}.part`;
  let n = 0;
  const count = new Transform({ transform(chunk, _, next) { n += chunk.length; next(n > max ? new Refused(413, `This file is too big. The limit is ${max / MB} MB.`) : null, chunk); } });
  try {
    await pipeline(req, count, createWriteStream(part, { flags: 'wx', mode: 0o600 }));
    if (!n) throw new Refused(400, 'The file is empty.');
    if (kind === 'p') {
      const h = await open(part), b = Buffer.alloc(12);
      await h.read(b, 0, 12, 0); await h.close();
      if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') throw new Refused(400, 'This is not a WebP picture.');
    }
    await link(part, file); // fails instead of replacing a file that is already there
  } finally { await unlink(part).catch(() => {}); }
}

async function send(req, res, file, kind, name) {
  const info = await stat(file).catch(() => null);
  if (!info) throw new Refused(404, 'Not found');
  const head = { 'Content-Length': info.size };
  if (kind === 'p') Object.assign(head, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' });
  else Object.assign(head, {
    'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store',
    'Content-Disposition': `attachment; filename="${name.replace(/[^A-Za-z0-9._ -]/g, '_') || 'download'}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())}`,
  });
  res.writeHead(200, head);
  if (req.method === 'HEAD') return res.end();
  await pipeline(createReadStream(file), res).catch(() => {}); // the visitor closed the page
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Any page may try, but nothing is stored without a signed link
  res.setHeader('Access-Control-Allow-Origin', '*');
  const end = (status, data) => { if (res.headersSent) return res.destroy(); res.writeHead(status, { 'Content-Type': 'application/json', ...(status >= 400 && !req.complete ? { Connection: 'close' } : {}) }); res.end(JSON.stringify(data)); };
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/health') return end(200, { ok: true });
    const [, kind, id, extra] = url.pathname.split('/');
    if (extra !== undefined || !Object.hasOwn(KINDS, kind) || !KINDS[kind].ok.test(id ?? '')) return end(404, { error: 'Not found' });
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'PUT', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }); return res.end(); }
    const file = path.join(MEDIA_DIR, kind, id);
    const method = req.method === 'HEAD' ? 'GET' : req.method;
    if (!['GET', 'PUT', 'DELETE'].includes(method)) return end(405, { error: 'Not allowed' });
    if (!(kind === 'p' && method === 'GET') && !signed(method, url.pathname, url.searchParams)) return end(403, { error: 'This link is not valid or has expired.' });
    if (method === 'GET') return await send(req, res, file, kind, url.searchParams.get('name') ?? '');
    if (method === 'DELETE') { await unlink(file).catch(() => {}); return end(200, { ok: true }); }
    await save(req, file, kind);
    end(201, { ok: true });
  } catch (x) {
    if (x instanceof Refused) return end(x.status, { error: x.message });
    if (x?.code === 'EEXIST') return end(409, { error: 'This file was already uploaded.' });
    if (!req.destroyed || req.complete) console.error(x);
    end(500, { error: 'The upload server had a problem.' });
  }
});
server.requestTimeout = 0; // big files on slow connections; nginx drops idle ones
server.listen(Number(PORT), '127.0.0.1', () => console.log(`Uploads ready on port ${PORT}`));
