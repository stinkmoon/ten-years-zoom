// Picture files, loaded only when a view needs them, at the size it needs.
//
// Every picture exists at several sizes, most of them packed into sheets. sourcesFor() lists them small to large.
// want() asks for a file; the loader takes the most wanted first and forgets files that have not been seen for a while.

import { singles, portraits, daily } from './data.js';
import { BIG } from './hang.js';
import { at } from './where.js';
import { STAIRS, stairSheets, stairSources } from './stairs.js';
import { TREES, treeSheets, treeSources, treeItems } from './trees.js';

const coarse = matchMedia('(pointer: coarse)').matches;
// The small sheets, which show the whole wall. The first four come before anything else.
export const SMALL = ['a/ten/small.webp', 'a/portraits/small.webp', 'a/check/small.webp', 'a/still/far.webp', 'a/still/set.webp', 'a/still/huggie-set.webp', stairSheets[0], treeSheets[0]], MEDIUM = ['a/ten/medium.webp', 'a/portraits/medium.webp', 'a/still/mid-1.webp', 'a/still/mid-2.webp', 'a/check/medium.webp', stairSheets[1], treeSheets[1]];
const PINNED = new Set([...SMALL, ...MEDIUM]);
const LIMIT = (coarse ? 165 : 420) * 1e6;     // decoded bytes kept, small copies included
const LANES = coarse ? 4 : 6;

const files = new Map();                      // url -> { state, img, tex, w, h, at, seen, pri }
let running = 0, bytes = 0, frame = 0, budget = 0, card = null;
const listeners = new Set();
export const onTile = fn => listeners.add(fn);
export const useCard = c => { card = c; };
const weight = f => f.w * f.h * 5.33;

async function load(url, f) {
  running++; f.state = 'loading';
  try {
    let img;
    try {
      const res = await fetch(at(url));
      if (!res.ok) throw new Error(res.status);
      img = await createImageBitmap(await res.blob());
    } catch {                                  // no fetch or no createImageBitmap: a plain image element
      img = new Image(); img.crossOrigin = 'anonymous'; img.src = at(url); await img.decode();
    }
    f.img = img; f.w = img.width; f.h = img.height; f.state = 'here'; bytes += weight(f); trim();
  } catch {
    f.tries = (f.tries || 0) + 1; f.state = f.tries < 3 ? 'idle' : 'failed';
  }
  running--; pump(); listeners.forEach(fn => fn(url));
}

function trim() {
  if (bytes <= LIMIT) return;
  const old = [...files].filter(([u, f]) => /here|ready/.test(f.state) && !PINNED.has(u) && f.seen < frame - 2).sort((a, b) => a[1].seen - b[1].seen);
  for (const [u, f] of old) {
    if (bytes <= LIMIT * .8) break;
    bytes -= weight(f); if (f.tex) card?.drop(f); else f.img?.close?.(); files.delete(u);
  }
}
// The graphics card lost everything it held: fetch it again (from the browser's own store).
export function forget() { files.clear(); bytes = 0; }

// A picture the page itself has already loaded: use it, do not fetch it again.
export function seed(url, img) {
  const f = files.get(url); if (f && f.state !== 'idle' || !img.naturalWidth) return;
  // With srcset the browser may have loaded another size than the file at url, and it reports that size divided by the
  // screen density. So copy the picture at the size url has (its width and height attributes), which sourcesFor() counts in.
  const c = document.createElement('canvas'); c.width = +img.getAttribute('width') || img.naturalWidth; c.height = +img.getAttribute('height') || img.naturalHeight;
  const x = c.getContext('2d'); if (!x) return; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  const n = { state: 'here', img: c, w: c.width, h: c.height, seen: frame, now: true }; files.set(url, n); bytes += weight(n);
}

export function tick() { frame++; budget = 7e6; }

// Ask for a file. Lower pri loads sooner. Files not asked for again leave the queue.
export function want(url, pri = 0) {
  let f = files.get(url);
  if (!f) files.set(url, f = { state: 'idle' });
  if (f.asked !== frame || pri < f.pri) f.pri = pri;
  f.seen = frame; f.asked = frame; return f;
}
export function pump() {
  if (running >= LANES) return;
  const queue = [...files].filter(([, f]) => f.state === 'idle' && f.asked >= frame - 1).sort((a, b) => a[1].pri - b[1].pri);
  for (const [url, f] of queue) { if (running >= LANES) break; load(url, f); }
}
// The file, if it can be drawn now. Handing a file to the graphics card takes a moment, so only so much is handed over in one frame.
export function ready(url) {
  const f = files.get(url); if (!f || (f.state !== 'ready' && f.state !== 'here')) return null;
  f.seen = frame;
  if (f.state === 'here') {
    if (budget < 7e6 && budget < f.w * f.h) { waiting = true; return null; }
    budget -= f.w * f.h; card.load(f); f.state = 'ready'; f.at = f.now ? -1e4 : performance.now();
  }
  return f;
}
export let waiting = false; export const waited = () => { const w = waiting; waiting = false; return w; };
export const has = url => /here|ready/.test(files.get(url)?.state);
export const failed = url => files.get(url)?.state === 'failed';
export const stats = () => ({ files: files.size, ready: [...files.values()].filter(f => f.state === 'ready').length, running, megabytes: Math.round(bytes / 1e6), way: card?.constructor.name });

const pad = n => String(n).padStart(2, '0');

// The two series made day by day. PER: how many days ahead the next large file is asked for early.
export const PER = { 'ten-years': 2, 'check-ins': 2 };
const days = {
  'ten-years': i => {
    const g = Math.floor(i / 121), k = i % 121, c = k % 11, r = Math.floor(k / 11);
    return [
      { url: 'a/ten/small.webp', res: 15, sx: (i % 64) * 17 + 1, sy: Math.floor(i / 64) * 22 + 1, sw: 15, sh: 20 },
      { url: 'a/ten/medium.webp', res: 36, sx: (i % 56) * 38 + 1, sy: Math.floor(i / 56) * 50 + 1, sw: 36, sh: 48 },
      { url: `a/ten/mid/g${pad(g + 1)}.jpg`, res: 96, sx: c * 98, sy: r * 130, sw: 96, sh: 128 },
      { url: `a/ten/near/g${pad(g + 1)}-${Math.floor(r / 3) + 1}.webp`, res: 270, sx: c * 270, sy: (r % 3) * 360, sw: 270, sh: 360 },
      { url: `a/ten/day/${daily['ten-years'].dates[i]}.webp`, res: 720, sx: 0, sy: 0, sw: 720, sh: 960 }];      // only for the day in hand
  },
  'check-ins': i => {
    const c = i % 22, r = Math.floor(i / 22);
    return [
      { url: 'a/check/small.webp', res: 24, sx: c * 26 + 1, sy: r * 38 + 1, sw: 24, sh: 36 },
      { url: 'a/check/medium.webp', res: 72, sx: c * 74 + 1, sy: r * 110 + 1, sw: 72, sh: 108 },
      { url: `a/check/mid/s${pad(r + 1)}.webp`, res: 200, sx: (c % 11) * 202, sy: Math.floor(c / 11) * 302, sw: 200, sh: 300 },
      { url: `a/check/near/n${String(Math.floor(i / 2) + 1).padStart(3, '0')}.webp`, res: 800, sx: i % 2 * 800, sy: 0, sw: 800, sh: 1200 }];
  },
};
export const sharpest = (slug, i) => days[slug](i).at(-1).url;

// All sizes of one picture, small to large. res is its width in pixels in that file.
export function sourcesFor(slug, i) {
  if (days[slug]) return days[slug](i); if (slug === STAIRS) return stairSources(i); if (slug === TREES) return treeSources(i);
  if (slug === portraits.slug) {
    const f = (portraits.oddHeights[i] || 398) / 398, c = i % 24, r = Math.floor(i / 24), m = i % 137, q = i % 12;
    return [
      { url: 'a/portraits/small.webp', res: 30, sx: c * 32 + 1, sy: r * 22 + 1, sw: 30, sh: Math.round(20 * f) },
      { url: 'a/portraits/medium.webp', res: 72, sx: c * 74 + 1, sy: r * 50 + 1, sw: 72, sh: Math.round(48 * f) },
      { url: `a/portraits/mid-${Math.floor(i / 137) + 1}.webp`, res: 200, sx: (m % 10) * 200, sy: Math.floor(m / 10) * 133, sw: 200, sh: 133 * f },
      { url: `a/portraits/near-${pad(Math.floor(i / 12) + 1)}.webp`, res: 600, sx: (q % 3) * 600, sy: Math.floor(q / 3) * 398, sw: 600, sh: 398 * f }];
  }
  const item = itemOf(slug, i), [fx, fy, fw, fh] = item.far, [ms, mx, my, mw, mh] = item.mid, big = BIG[item.src.slice(4)];
  const list = [
    { url: item.set || 'a/still/far.webp', res: fw, sx: fx, sy: fy, sw: fw, sh: fh },
    { url: item.set || `a/still/mid-${ms + 1}.webp`, res: mw, sx: mx, sy: my, sw: mw, sh: mh },
    { url: item.src, res: item.w, sx: 0, sy: 0, sw: item.w, sh: item.h }];
  if (big) list.push({ url: item.src.replace('img/', 'img/big/'), res: big[0], sx: 0, sy: 0, sw: big[0], sh: big[1] });
  return list;
}
// The smallest size that still looks sharp when drawn px device pixels wide.
export function pick(list, px) { const k = list.findIndex(s => s.res * 1.15 >= px); return k < 0 ? list.length - 1 : k; }

export const itemOf = (slug, i) => slug === TREES ? treeItems[i] : singles.find(s => s.slug === slug)?.items[i];
