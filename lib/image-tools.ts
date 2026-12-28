/* Free tools. Everything happens in the browser: no file is sent to the server. */
export type Pic = { f: File; b: ImageBitmap };
export type Out = { url: string; name: string; text: string; preview?: string };
export type Opts = Record<string, string>;
type Fit = 'cover' | 'contain' | 'stretch';
type PdfPage = { jpg: Uint8Array<ArrayBuffer>; iw: number; ih: number; pw: number; ph: number; w: number; h: number; x: number; y: number };

const canvas = (w: number, h: number, white = true): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  return [c, x];
};
const blob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('This photo is too large for this device.'))), type, q));
const size = (n: number) => (n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB' : (n / 1048576).toFixed(2) + ' MB');
const stem = (f: File) => f.name.replace(/\.[^.]+$/, '');
const draw = (b: ImageBitmap | HTMLCanvasElement, w: number, h: number, fit: Fit, white = true) => {
  const [c, x] = canvas(w, h, white);
  if (fit === 'stretch') x.drawImage(b, 0, 0, c.width, c.height);
  else { const s = Math[fit === 'cover' ? 'max' : 'min'](w / b.width, h / b.height); x.drawImage(b, (w - b.width * s) / 2, (h - b.height * s) / 2, b.width * s, b.height * s); }
  return c;
};
/** Best JPEG under a limit: lower quality first, then smaller dimensions (unless the size is fixed). */
async function under(c: HTMLCanvasElement, limit: number, fixed = false): Promise<[Blob, HTMLCanvasElement]> {
  for (let step = 0; step < 14; step++) {
    let lo = 0.3, hi = 0.95, best: Blob | null = null;
    for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2, b = await blob(c, 'image/jpeg', m); if (b.size <= limit) { best = b; lo = m; } else hi = m; }
    if (best) return [best, c];
    const low = await blob(c, 'image/jpeg', 0.12);
    if (fixed || (low.size <= limit && c.width < 200)) return [low, c];
    c = draw(c, c.width * 0.82, c.height * 0.82, 'stretch');
  }
  return [await blob(c, 'image/jpeg', 0.3), c];
}
/** A PDF with one JPEG per page. */
export function pdf(pages: PdfPage[]): Blob {
  const enc = new TextEncoder(), parts: Uint8Array<ArrayBuffer>[] = [], at: number[] = [];
  let len = 0;
  const put = (x: string | Uint8Array<ArrayBuffer>) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n: number, f: () => void) => { at[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  const n2 = (n: number) => n.toFixed(2);
  put('%PDF-1.4\n');
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  pages.forEach((p, i) => {
    const n = 3 + i * 3, s = `q ${n2(p.w)} 0 0 ${n2(p.h)} ${n2(p.x)} ${n2(p.y)} cm /I Do Q`;
    obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n2(p.pw)} ${n2(p.ph)}]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`));
    obj(n + 1, () => { put(`<</Type/XObject/Subtype/Image/Width ${p.iw}/Height ${p.ih}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>\nstream\n`); put(p.jpg); put('\nendstream'); });
    obj(n + 2, () => put(`<</Length ${s.length}>>\nstream\n${s}\nendstream`));
  });
  const x = len;
  put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((v) => `${String(v).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

export async function open(files: File[]): Promise<Pic[]> {
  const out: Pic[] = [];
  for (const f of files) {
    try { out.push({ f, b: await createImageBitmap(f, { imageOrientation: 'from-image' }) }); }
    catch { out.forEach((p) => p.b.close()); throw new Error(`"${f.name}" is not a photo this browser can open. Use JPG, PNG or WebP.`); }
  }
  return out;
}

export async function make(tool: string, pics: Pic[], o: Opts): Promise<Out[]> {
  const out: Out[] = [];
  const num = (k: string, a: number, b: number) => Math.min(b, Math.max(a, Number(o[k]) || a));
  const add = (b: Blob, name: string, text: string, preview?: string) => out.push({ url: URL.createObjectURL(b), name, text, preview });
  if (tool === 'compress') for (const p of pics) {
    const kb = num('kb', 5, 5000), big = Math.min(1, 4000 / Math.max(p.b.width, p.b.height));
    const [b, c] = await under(draw(p.b, p.b.width * big, p.b.height * big, 'stretch'), kb * 1024);
    add(b, `${stem(p.f)}-${kb}kb.jpg`, `${size(p.f.size)} to ${size(b.size)}, ${c.width} x ${c.height} px${b.size > kb * 1024 ? '. This is the smallest we could make it.' : ''}`);
  }
  if (tool === 'resize') for (const p of pics) {
    const w = Math.round(num('w', 1, 8000)), h = Math.round(num('h', 1, 8000)), png = p.f.type === 'image/png';
    const b = await blob(draw(p.b, w, h, o.fit as Fit, !png || o.fit === 'contain'), png ? 'image/png' : 'image/jpeg', 0.92);
    add(b, `${stem(p.f)}-${w}x${h}.${png ? 'png' : 'jpg'}`, `${w} x ${h} px, ${size(b.size)}`);
  }
  if (tool === 'convert') for (const p of pics) {
    const b = await blob(draw(p.b, p.b.width, p.b.height, 'stretch', o.type === 'image/jpeg'), o.type, 0.92);
    add(b, `${stem(p.f)}.${b.type === 'image/png' ? 'png' : b.type === 'image/webp' ? 'webp' : 'jpg'}`, `${p.b.width} x ${p.b.height} px, ${size(b.size)}`);
  }
  if (tool === 'pan') {
    const [w, h, kb] = o.pan.split('x').map(Number);
    const [b] = await under(draw(pics[0].b, w, h, h >= w ? 'cover' : 'contain'), kb * 1024, true);
    add(b, `pan-${w}x${h}.jpg`, `${w} x ${h} px, ${size(b.size)}`);
  }
  if (tool === 'pdf') {
    const pages: PdfPage[] = [];
    for (const p of pics) {
      const s = Math.min(1, 2400 / Math.max(p.b.width, p.b.height)), c = draw(p.b, p.b.width * s, p.b.height * s, 'stretch');
      const jpg = new Uint8Array(await (await blob(c, 'image/jpeg', 0.88)).arrayBuffer()), at = { jpg, iw: c.width, ih: c.height };
      if (o.page === 'a4') {
        const land = c.width > c.height, pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89, k = Math.min((pw - 36) / c.width, (ph - 36) / c.height), w = c.width * k, h = c.height * k;
        pages.push({ ...at, pw, ph, w, h, x: (pw - w) / 2, y: (ph - h) / 2 });
      } else { const w = c.width * 0.48, h = c.height * 0.48; pages.push({ ...at, pw: w, ph: h, w, h, x: 0, y: 0 }); }
    }
    const b = pdf(pages), f = pics[0].b;
    add(b, 'photos.pdf', `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}, ${size(b.size)}`, draw(f, 420, (420 * f.height) / f.width, 'stretch').toDataURL('image/jpeg', 0.8));
  }
  if (tool === 'passport') {
    const mm = 300 / 25.4, px = (v: string) => v.split('x').map((n) => Math.round(Number(n) * mm)), [pw, ph] = px(o.size), [sw, sh] = px(o.sheet), im = pics[0].b, k = Math.max(pw / im.width, ph / im.height) * num('zoom', 1, 3);
    const [one, x1] = canvas(pw, ph);
    x1.drawImage(im, (pw - im.width * k) / 2, (ph - im.height * k) * Number(o.y), im.width * k, im.height * k);
    const gap = Math.round(3 * mm), pad = Math.round(4 * mm), cols = Math.floor((sw - pad * 2 + gap) / (pw + gap)), lines = Math.floor((sh - pad * 2 + gap) / (ph + gap)), [sheet, x] = canvas(sw, sh);
    const ox = (sw - cols * (pw + gap) + gap) / 2, oy = (sh - lines * (ph + gap) + gap) / 2;
    x.strokeStyle = '#99aaaa'; x.lineWidth = 2;
    for (let r = 0; r < lines; r++) for (let c = 0; c < cols; c++) { const X = Math.round(ox + c * (pw + gap)), Y = Math.round(oy + r * (ph + gap)); x.drawImage(one, X, Y); x.strokeRect(X, Y, pw, ph); }
    add(await blob(one, 'image/jpeg', 0.95), 'passport-photo.jpg', `One photo, ${pw} x ${ph} px`);
    add(await blob(sheet, 'image/jpeg', 0.93), 'passport-sheet.jpg', `${cols * lines} photos. Print at 100% size, 300 DPI.`);
  }
  return out;
}
