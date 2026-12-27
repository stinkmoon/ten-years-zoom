// Where every picture stands: on the whole wall, and in its own gallery once that is opened. All in CSS pixels.
//
// Eleven series, eleven identical fields, each filled to all four edges: only full rows and columns, nothing cropped, nothing
// stretched. What does not fit a full row is held back until the gallery is opened. Opened, a gallery is laid out again for the
// shape of the screen, in the same order, with all its pictures.

import { singles, portraits, daily } from './data.js';
import { HANG, DAYS, FACES, BIG } from './hang.js';
import { STAIRS, stairs, hangFlights } from './stairs.js';
import { TREES, trees, treeItems, hangGrove, openGrove } from './trees.js';

// THE ONE ORDER, Greg's, by hand: from the latest to the oldest, with Counter Portraits and Still lifes where Greg wants them. The Series list, the whole wall,
// the index, the next series page and the next opened gallery all follow it. 10 Years stays first: the opening picture closes into it (closing() in wall.js).
export const ORDER = ['ten-years', STAIRS, 'nobody-shoots-film-this-way', 'counter-portraits', 'sunsets-in-venice', 'check-ins', 'still-lifes', 'for-the-eye',
  'kobe', 'removed-vantage-point', TREES];
// The whole wall reads like a page, row by row. Eleven equal fields and the words in the twelfth place: four columns, three on a tablet held upright, two on a
// phone; on a phone held sideways six columns, with the words below.
const COLS = { four: 4, three: 3, tall: 2, low: 6 };
const WALLS = { four: [...ORDER, null], three: [...ORDER, null], tall: [...ORDER, null], low: ORDER };
export const MAX = 1.25;                      // never show a picture larger than 1.25 times its own pixels
export const SHAPE = 1.3;                     // every field is this much wider than it is tall
export const FRAMED = 'kobe';
// The nine pictures of For the Eye also belong to Still lifes. Number there: number in For the Eye. From outside they hang only in For the Eye.
export const SHARED = { in: 'still-lifes', at: 'for-the-eye', pairs: { 2: 9, 3: 8, 4: 4, 5: 5, 6: 3, 7: 6, 8: 7, 9: 2, 10: 1 } };

export const itemsOf = slug => slug === TREES ? treeItems : singles.find(s => s.slug === slug)?.items;
export const nameOf = slug => slug === STAIRS ? stairs : slug === TREES ? trees : daily[slug] ? { name: daily[slug].name, count: daily[slug].dates.length } : slug === portraits.slug ? portraits : { name: singles.find(s => s.slug === slug).name, count: itemsOf(slug).length };

// The years a series covers, as [first, last]. 10 Years is still going, so it has no last year.
function years(slug) {
  if (slug === 'ten-years') return [+daily[slug].dates[0].slice(0, 4), Infinity];
  if (slug === 'counter-portraits') return [2017, 2021];
  if (slug === STAIRS) return [2021, 2021]; if (slug === TREES) return trees.years;
  const y = (daily[slug] ? daily[slug].dates.map(d => d.slice(0, 4)) : singles.find(s => s.slug === slug).items.map(i => i.year)).filter(Boolean).map(Number);
  return [Math.min(...y), Math.max(...y)];
}
// Years only, in the same form for every series. The pages give the fuller dates.
export function span(slug) {
  if (!years(slug)) return ''; const [a, b] = years(slug);
  return b === Infinity ? `${a} to now` : a === b ? `${a}` : `${a} to ${b}`;
}

export const isSmall = (w, h) => w < 760 || h < 480, isLow = (w, h) => h <= 480 && w > h;      // low: a phone held sideways

// ---------- a block of full rows ----------
// A row that is h tall is alpha * h + beta wide. The same for a pile of rows inside a row, so any mixture can be solved exactly.
function measure(node, shape, gap) {
  if (typeof node === 'number') return [shape(node), 0];
  if (Array.isArray(node)) return node.map(n => measure(n, shape, gap)).reduce(([a, b], [c, d]) => [a + c, b + d], [0, gap * (node.length - 1)]);
  const p = node.stack.map(n => measure(n, shape, gap)), s = p.reduce((t, [a]) => t + 1 / a, 0), t = p.reduce((u, [a, b]) => u + b / a, 0);
  return [1 / s, (t - gap * (p.length - 1)) / s];
}
function set(node, x, y, w, h, shape, gap, put) {
  if (typeof node === 'number') return put(node, x, y, w, h);
  if (Array.isArray(node)) for (const n of node) { const [a, b] = measure(n, shape, gap), cw = a * h + b; set(n, x, y, cw, h, shape, gap, put); x += cw + gap; }
  else for (const n of node.stack) { const [a, b] = measure(n, shape, gap), rh = (w - b) / a; set(n, x, y, w, rh, shape, gap, put); y += rh + gap; }
}
// Rows across W. What the height leaves over goes between the rows.
function block(rows, W, H, shape, gap, put) {
  const hs = rows.map(r => { const [a, b] = measure(r, shape, gap); return (W - b) / a; }), lead = rows.length > 1 ? (H - hs.reduce((t, h) => t + h, 0)) / (rows.length - 1) : 0;
  let y = 0; rows.forEach((r, k) => { set(r, 0, y, W, hs[k], shape, gap, put); y += hs[k] + lead; });
}
// A true grid that reaches all four edges. gap is the smallest white, in parts of a picture's width; the rest goes where there is room.
function fill(cols, rows, W, H, tall, gap, put) {
  const w = Math.min(W / (cols + (cols - 1) * gap), H / (rows * tall + (rows - 1) * gap)), px = (W - w) / (cols - 1), py = (H - w * tall) / (rows - 1);
  for (let k = 0; k < cols * rows; k++) put(k, (k % cols) * px, Math.floor(k / cols) * py, w, w * tall);
}

// ---------- Kobe from outside ----------
// His portrait stands exactly in the middle; the fourteen objects go round it in Greg's order, clockwise from the top left corner:
// five above, two beside him, five below, two beside him. They are photographed on white, so they are spaced by the object and not by the file.
const ROUND = [[1, 2, 3, 4, 5], [13, 14, 0, 7, 6], [12, 11, 10, 9, 8]];
const INK = [[0, 0, 1, 1],                    // where the object is in its file: left, top, right, bottom
  [.358, .061, .677, .945], [.003, .016, .998, .999], [.063, .112, .937, .874], [.112, .014, .865, .980], [.087, .050, .895, .939],
  [.072, .032, .930, .969], [.073, .050, .938, .951], [.072, .079, .837, .888], [.132, .012, .822, .934], [.178, .016, .860, .989],
  [.135, .224, .830, .801], [.052, .286, .947, .672], [.223, .115, .708, .688], [.048, .110, .953, .796]];
function around(list, W, H, put) {
  const h0 = Math.min(H, W / 1.35), gap = h0 * .045, shape = list[1].w / list[1].h;      // the sizes of version 2, whose field was 1.35 times as wide as tall
  // As large as the field allows, with the portrait at least 1.5 times as tall as an object. In a narrow field the objects give way, not he.
  const tall = Math.min((h0 - 2 * gap) / 3.5, (W - h0 - 2 * gap) / (4 * shape - 2)), wide = tall * shape, his = h0 - 2 * tall - 2 * gap;
  ROUND.forEach((row, r) => {
    const w = i => i ? wide : his, h = i => w(i) * list[i].h / list[i].w, line = [tall / 2, H / 2, H - tall / 2][r], x = [];
    const left = k => x[k] + INK[row[k]][0] * w(row[k]), right = k => x[k] + INK[row[k]][2] * w(row[k]);
    x[0] = 0; x[4] = W - wide; x[2] = W / 2 - (INK[row[2]][0] + INK[row[2]][2]) / 2 * w(row[2]);   // the two edges and the middle
    for (const k of [1, 3]) { const [a, , b] = INK[row[k]]; x[k] = (right(k - 1) + left(k + 1) - (a + b) * wide) / 2; }   // and evenly between them
    row.forEach((i, k) => put(i, x[k], Math.min(H - h(i), Math.max(0, line - (INK[i][1] + INK[i][3]) / 2 * h(i))), w(i), h(i)));
  });
}

// ---------- the wall ----------
// One block: out, where its pictures stand from outside, measured from the corner of its field; inn, where they stand on the screen when it is
// opened; held, which of them are held back from outside; more, how far it can be scrolled when it is opened; seq, the order they hang in; at, the place of each picture in that order.
function makeBlock(slug) {
  const day = daily[slug], kind = slug === STAIRS ? 'stairs' : slug === TREES ? 'grove' : day ? 'days' : slug === portraits.slug ? 'portraits' : 'single', items = itemsOf(slug), { name, count } = nameOf(slug), hang = HANG[slug];
  const seq = hang?.open ? hang.open.map(n => n - 1) : Array.from({ length: count }, (_, i) => i), at = []; seq.forEach((i, k) => { at[i] = k; });
  const tall = kind === 'stairs' ? () => 1 : day ? () => day.shape : kind === 'portraits' ? i => (portraits.oddHeights[i] || 398) / 600 : i => items[i].h / items[i].w;
  return { slug, name, kind, day, count, items, hang, seq, at, tall, out: new Float32Array(count * 4), inn: new Float32Array(count * 4), held: new Uint8Array(count).fill(1), more: 0 };
}
// The largest size a picture may have on the screen, in CSS pixels.
export const widest = (b, i) => MAX * (b.kind === 'stairs' ? stairs.pixels : b.day ? b.day.pixels : b.kind === 'portraits' ? 600 : (BIG[b.items[i].src.slice(4)] || [b.items[i].w])[0]);

export function hangOutside(b, W, H) {
  const put = (i, x, y, w, h) => { b.out.set([x, y, w, h], i * 4); b.held[i] = 0; }; b.held.fill(1);
  if (b.kind === 'stairs') hangFlights(W, H, put); else if (b.kind === 'grove') hangGrove(W, H, put);
  else if (b.day) { const [c, r, gap] = DAYS[b.slug]; fill(c, r, W, H, b.day.shape, gap, put); }
  else if (b.kind === 'portraits') fill(...FACES, W, H, 398 / 600, 8 / 600, (i, x, y, w) => put(i, x, y, w, w * b.tall(i)));
  else if (b.slug === FRAMED) around(b.items, W, H, put);
  else if (b.hang.grid) {
    const show = b.seq.filter(i => !b.hang.held?.includes(i + 1)), [c, r] = b.hang.grid, tall = b.tall(show[0]);
    fill(c, r, W, H, tall, b.hang.gap * c, (k, x, y, w, h) => put(show[k], x, y, w, h));
  } else block(b.hang.rows.map(function to(n) { return typeof n === 'number' ? n - 1 : Array.isArray(n) ? n.map(to) : { stack: n.stack.map(to) }; }), W, H, i => 1 / b.tall(i), b.hang.gap * W, put);
}

// Opened, the long series stand in equal rows with every picture in them, so that the columns line up from top to bottom. 2,163 and 410 do not divide
// into a grid of this shape, so the last row stops early. Of the grids that fit, the one with the largest pictures, and among near equals one that runs from edge
// to edge and whose last row is long.
function openGrid(n, W, H, tall, part) {
  let best = null;
  for (let c = 1; c <= n; c++) {
    const R = Math.ceil(n / c), last = n - (R - 1) * c, w = Math.min(W / (c + (c - 1) * part), H / (R * tall + (R - 1) * part)), gap = w * part, score = w * (last < c * .15 ? .88 : .95 + .05 * last / c) * (c * w + (c - 1) * gap > W * .99 ? 1.06 : 1);
    if (!best || score > best.score) best = { score, gap, w: c * w + (c - 1) * gap, h: R * w * tall + (R - 1) * gap, lens: Array.from({ length: R }, (_, r) => ({ c: r < R - 1 ? c : last, w })) };
  }
  return best;
}
// 242 does divide: Check Ins opens as a full rectangle with equal rows, 22 by 11 or 11 by 22, so that the
// diagonals line up. The tall one, which leaves the sides of a phone empty, only where it makes the pictures clearly larger.
const EVEN = { 'check-ins': [22, 11] };
function evenGrid([a, b], W, H, tall, part) {
  const plan = (c, R) => { const w = Math.min(W / (c + (c - 1) * part), H / (R * tall + (R - 1) * part)), gap = w * part; return { lens: Array.from({ length: R }, () => ({ c, w })), gap, w: c * w + (c - 1) * gap, h: R * w * tall + (R - 1) * gap }; };
  const wide = plan(a, b), high = plan(b, a); return high.lens[0].w > wide.lens[0].w * 1.12 ? high : wide;
}
// The others: every number of rows, for each the most even breaks, and of those the block that covers most of the screen without one row towering over the rest.
function openRows(shapes, W, H, gap, wide) {
  const n = shapes.length; let best = null;
  if (wide && W > H * 1.1) { let j = 0; const rows = wide.map(c => [j, j += c]), high = rows.reduce((t, [i, j]) => t + tallOf(i, j), (rows.length - 1) * gap); return { rows, k: Math.min(1, H / high) }; }
  function tallOf(i, j) { return (W - (j - i - 1) * gap) / shapes.slice(i, j).reduce((t, v) => t + v, 0); }
  for (let R = 1; R <= Math.min(n, 11); R++) {
    const even = (H - (R - 1) * gap) / R, cost = [[0]], from = [];
    for (let r = 1; r <= R; r++) { cost[r] = []; from[r] = []; for (let j = r; j <= n; j++) for (let i = r - 1; i < j; i++) { if (cost[r - 1][i] == null) continue; const c = cost[r - 1][i] + Math.log(tallOf(i, j) / even) ** 2; if (!(cost[r][j] <= c)) { cost[r][j] = c; from[r][j] = i; } } }
    const rows = []; for (let r = R, j = n; r > 0; r--) { const i = from[r][j]; rows.unshift([i, j]); j = i; }
    const hs = rows.map(([i, j]) => tallOf(i, j)), high = hs.reduce((t, h) => t + h, 0) + (R - 1) * gap, k = Math.min(1, H / high);
    const score = Math.min(1, high * k * k * W / (W * H)) - .1 * Math.log(Math.max(...hs) / Math.min(...hs));
    if (!best || score > best.score) best = { score, rows, k };
  }
  return best;
}
// area: the part of the screen a gallery may fill.
export function openBlock(b, area, small) {
  const { w: W, h: H } = area, gap = small ? 5 : 12, put = (x0, y0) => (i, x, y, w, h) => b.inn.set([x0 + x, y0 + y, w, h], i * 4); let w, h;
  const middle = () => { b.box = { x: area.x + (W - w) / 2, y: area.y + (H - h) / 2, w, h }; return put(b.box.x, b.box.y); };
  if (b.kind === 'stairs') { w = Math.min(W, H * SHAPE); h = w / SHAPE; const p = middle(); b.gap = 0; hangFlights(w, h, p); b.inn.copyWithin((b.count - 1) * 4, (b.count - 2) * 4, (b.count - 1) * 4); return; }      // it never rests like this: opened, it is a line
  if (b.kind === 'grove') { const g = openGrove(W, H, small ? .03 : .045); w = g.w; h = g.h; b.gap = g.gap; b.more = Math.max(0, h - H); b.box = { x: area.x + (W - w) / 2, y: area.y, w, h }; g.hang(put(b.box.x, b.box.y)); return; }      // more: how much of it lies below the screen
  if (b.kind !== 'single') {
    const tall = b.day ? b.day.shape : 398 / 600, part = b.day ? .021 : small ? .03 : .02, g = EVEN[b.slug] ? evenGrid(EVEN[b.slug], W, H, tall, part) : openGrid(b.count, W, H, tall, part); w = g.w; h = g.h; b.gap = g.gap;
    const p = middle(); let i = 0, y = 0; for (const l of g.lens) { for (let c = 0; c < l.c; c++, i++) p(i, c * (l.w + g.gap), y, l.w, l.w * b.tall(i)); y += l.w * tall + g.gap; }
  } else {
    const shapes = b.seq.map(i => 1 / b.tall(i)), o = openRows(shapes, W, H, gap, b.hang?.wide); let limit = 1;
    const rows = o.rows.map(([i, j]) => b.seq.slice(i, j)), hs = rows.map(r => (W * o.k - (r.length - 1) * gap) / r.reduce((t, i) => t + 1 / b.tall(i), 0));
    rows.forEach((r, k) => r.forEach(i => { limit = Math.min(limit, widest(b, i) / (hs[k] / b.tall(i))); }));
    const sum = r => r.reduce((t, i) => t + 1 / b.tall(i), 0), high = v => rows.map(r => (v - (r.length - 1) * gap) / sum(r)), all = l => l.reduce((t, v) => t + v, 0) + (rows.length - 1) * gap;
    w = W * o.k * limit; const over = all(high(w)) - H; if (over > 0) w -= over / rows.reduce((t, r) => t + 1 / sum(r), 0); const tall = high(w); h = all(tall);
    const p = middle(); let y = 0; b.gap = gap; rows.forEach((r, k) => { let x = 0; for (const i of r) { const pw = tall[k] / b.tall(i); p(i, x, y, pw, tall[k]); x += pw + gap; } y += tall[k] + gap; });
  }
}

export const makeBlocks = () => ORDER.map(makeBlock);
// Of the walls above, the one that makes the fields largest. A phone leaves its two columns only when it is very short. room: the part of the screen the wall may
// use. spare: the height that comes free when the words stand in a place of their own. names(row, wide): how tall the names over a row are, when a name
// in column c has wide(c) pixels. fits(slug, wide): only on a low screen, whether a name can stand in that width; there the columns also spread from edge to edge.
export function hangWall(by, room, small, spare, names, fits) {
  const plan = (key, liking) => {
    const cells = WALLS[key], cols = COLS[key], rows = Math.ceil(cells.length / cols), H = room.h + (cells.includes(null) ? spare : 0), side = small ? 16 : 34, step = small ? 10 : 26, most = (room.w - (cols - 1) * side) / cols;
    const beside = w => fits ? (room.w - cols * w) / (cols - 1) : Math.min((room.w - cols * w) / (cols - 1), Math.max(side, w * (small && cols === 2 ? .5 : .26))), left = w => (room.w - cols * w - (cols - 1) * beside(w)) / 2;
    const wide = w => c => c < cols - 1 ? w + beside(w) - (fits ? 6 : 12) : w + left(w) + (fits ? 12 : small ? 6 : 20), over = w => Array.from({ length: rows }, (_, r) => names(cells.slice(r * cols, r * cols + cols), wide(w))), all = l => l.reduce((t, v) => t + v, 0); let w = most;
    for (let k = 0; k < 4; k++) w = Math.min(most, Math.max(24, (H - all(over(w)) - (rows - 1) * step) / rows) * SHAPE);
    const told = () => cells.every((slug, i) => !slug || fits(slug, wide(w)(i % cols))); if (fits) while (w > 44 && !told()) w--;      // smaller fields stand further apart: more room for the names
    const top = over(w), high = all(top) + rows * w / SHAPE, good = !fits || told() && high + (rows - 1) * step <= H + 1;
    return { cells, cols, rows, H, w, step, top, high, gx: beside(w), x0: room.x + left(w), wide: wide(w), good, score: w * liking * (good ? 1 : .01) };
  };
  const { cells, cols, rows, H, w, step, top, high, gx, x0, wide, score } = [plan('four', small ? 1 : 1.35), plan('three', small ? .8 : 1), plan('tall', small ? 1.25 : 1), plan('low', 1)].reduce((a, b) => b.score > a.score ? b : a), h = w / SHAPE;
  const gy = Math.max(0, Math.min((H - high) / (rows - 1), Math.max(step, h * (small ? .3 : .42)))), y0 = room.y + Math.max(0, (H - high - (rows - 1) * gy) * (small ? .4 : .46)); let y = y0, words = null;
  cells.forEach((slug, i) => {
    const c = i % cols, r = Math.floor(i / cols), x = x0 + c * (w + gx); if (!c) y += top[r];
    if (slug) { const b = by[slug]; b.field = { x, y, w, h, room: wide(c) }; hangOutside(b, w, h); } else if (slug === null) words = { x, y, w: room.x + room.w - x, h };
    if (c === cols - 1) y += h + gy;
  });
  return { cols, rows, w, h, top: y0, words, score };
}
