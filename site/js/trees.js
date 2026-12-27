// Good Trees. Outside and inside it is a formal grid; the way from one to the other grows. The pictures leave the small grid two by two, run into the
// ground at the foot of the screen, rise in one line up the middle and branch off to both sides, the highest and farthest first. The line that is left at
// the end is the middle column. Nothing ever rests in the shape of a tree. Going back, the same way in reverse. No picture is cropped or tilted.

export const TREES = 'good-trees';
// THE ORDER, Greg's own, by scan number, with one change: 375 stands before 119, so that the two pictures that are not square are side by side (see PAIR).
export const GROVE = '212 309 839 308 293 311 626 394 375 119 304 49 79 240 244 300 74 841 369 362 63 65 73 101 77 78 298 76 830 822 388 651 60'.split(' ');
// Width and height of each file in a/trees, in the same order.
const SIZE = '1600x1595 1600x1594 941x934 1600x1592 1600x1595 1600x1573 957x947 1007x778 710x916 1600x1593 1600x1595 1600x1598 1600x1593 1600x1582 1600x1589 1600x1595 1600x1589 931x923 931x925 1600x1589 1592x1600 1596x1600 1593x1600 1600x1594 1600x1596 1600x1587 908x903 1600x1588 910x907 920x910 1018x1014 956x949 1600x1595'.split(' ').map(s => s.split('x').map(Number));
// The grid on the wall is six by five. These three wait inside, so that every row is full.
const HELD = ['841', '362', '78'];
const ALT = ['A palm crown filling the frame, seen from below', 'A thick ringed palm trunk', 'Two palm crowns from below', 'Two fan palms side by side', 'A rough palm trunk', 'Three tall palm trunks and a small evergreen',
  'A row of nine cypresses under a pale sky', 'Bare branches fanning out from the ground', 'Up a forked bare trunk against a dark sky', 'Bare branches around open sky', 'Winding limbs against a white sky', 'Up a thick forked trunk',
  'A trunk splitting into three heavy limbs', 'A crooked trunk from below', 'A trunk with leaf fronds', 'Crossing branches with oval leaflets', 'A tangled leaf canopy', 'Sunlit small leaves overhead',
  'Branches across a feathery canopy', 'Sun through feathery leaves', 'Sun breaking through black branches', 'Black branches under a leaf canopy', 'Small leaves against a white sky', 'One cloud ringed by trees',
  'Trunks behind maple-shaped leaves', 'A black tree against a white sky', 'Straight up a rough trunk', 'Branches radiating from a trunk', 'A maple trunk and heavy limbs', 'Maple trunks fanning out',
  'A huge street tree over a low shop', 'A large shrub with trees behind it', 'A huge weeping tree on a lawn'];
export const trees = { slug: TREES, name: 'Good Trees', count: GROVE.length, years: [2003, 2023] };      // Greg's for now, 2026-12-27; the exact ones come later
export const treeItems = GROVE.map((n, i) => ({ n: i + 1, src: `a/trees/${n}.webp`, w: SIZE[i][0], h: SIZE[i][1], title: '', lines: [], alt: ALT[i] + '.' }));

const SHEETS = [['a/trees/small.webp', 48], ['a/trees/medium.webp', 160], ['a/trees/mid.webp', 400]];
export const treeSheets = SHEETS.map(s => s[0]);
export function treeSources(i) {
  const [w, h] = SIZE[i], fit = s => w >= h ? [s, Math.max(1, Math.round(s * h / w))] : [Math.max(1, Math.round(s * w / h)), s];
  return [...SHEETS.map(([url, s]) => { const [sw, sh] = fit(s); return { url, res: sw, sx: i % 6 * (s + 2) + 1, sy: Math.floor(i / 6) * (s + 2) + 1, sw, sh }; }), { url: treeItems[i].src, res: w, sx: 0, sy: 0, sw: w, sh: h }];
}

// ---------- places ----------
const N = GROVE.length, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const soft = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
// Every picture whole in the middle of a square of side s.
const inSquare = (i, x, y, s, put) => { const [w, h] = SIZE[i], k = s / Math.max(w, h); put(i, x + (s - w * k) / 2, y + (s - h * k) / 2, w * k, h * k); };
// The wide picture and the tall one share two squares: the same height for both, as large as fills the two from edge to edge, so the row has no holes and nothing is cropped.
const PAIR = GROVE.indexOf('394');
function inGrid(i, x, y, s, put) {
  if (i !== PAIR && i !== PAIR + 1) return inSquare(i, x, y, s, put);
  const r = [PAIR, PAIR + 1].map(j => SIZE[j][0] / SIZE[j][1]), h = 2 * s / (r[0] + r[1]), w = h * r[i - PAIR];
  put(i, i === PAIR ? x : x + s - w, y + (s - h) / 2, w, h);
}
export function hangGrove(W, H, put) {
  const s = Math.min(W / 6.2, H / 5.08), px = (W - s) / 5, py = (H - s) / 4; let k = 0;
  GROVE.forEach((n, i) => { if (HELD.includes(n)) return; inGrid(i, k % 6 * px, Math.floor(k / 6) * py, s, put); k++; });
}
// Opened: a full grid of equal squares, nothing left over: eleven by three. On an upright screen three by eleven, from edge to edge; that is longer than the screen, and scrolls.
export function openGrove(W, H, part) {
  const plan = c => { const rows = N / c, s = W / (c + (c - 1) * part); return { c, rows, s, whole: Math.min(s, H / (rows + (rows - 1) * part)) }; }, a = plan(11), b = plan(3), up = b.whole > a.whole, { c, rows } = up ? b : a, s = up ? b.s : a.whole, gap = s * part;
  return { gap, w: c * s + (c - 1) * gap, h: rows * s + (rows - 1) * gap, hang: put => { for (let i = 0; i < N; i++) inGrid(i, i % c * (s + gap), Math.floor(i / c) * (s + gap), s, put); } };
}

// ---------- the way ----------
export const GROW = 3400, SINK = 2600;        // milliseconds, out and back
const START = .13, SLOWING = 1.55;            // when the first pictures come out of the ground, and how much the growth slows towards the end
// Between the grid on the wall (G) and the opened gallery (O), both already filled in. t: 0 is the grid, 1 the gallery. Fills D. o: the first of its pictures. W, H: the screen.
// Of a gallery that is longer than the screen, only the pictures in view grow. The others go into the ground with them, and are in their places from then on.
export function grow(D, G, O, o, t, W, H) {
  const X = [], Y = []; let x0 = 1e9, x1 = -1e9, s = 0;
  for (let i = 0; i < N; i++) { const n = (o + i) * 5; X.push(O[n] + O[n + 2] / 2); Y.push(O[n + 1] + O[n + 3] / 2); x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); s = Math.max(s, O[n + 2], O[n + 3]); }
  const seen = i => { const n = (o + i) * 5; return O[n + 1] < H && O[n + 1] + O[n + 3] > 0; }, cx = (x0 + x1) / 2, foot = H + s * .7, ways = X.map((x, i) => {
    // Up the middle, then a bend, then out along the branch. The bend starts lower the farther the branch reaches.
    const side = x - cx, far = Math.abs(side), rise = Math.min(far * .5 + (far > 1 ? s * .35 : 0), foot - Y[i]), stem = foot - Y[i] - rise, line = [[cx, foot], [cx, foot - stem]];
    if (far > 1) for (let k = 1; k <= 12; k++) { const u = k / 12, v = 1 - u; line.push([v * v * cx + 2 * v * u * (cx + side * .12) + u * u * x, v * v * (foot - stem) + 2 * v * u * (Y[i] + rise * .08) + u * u * Y[i]]); }
    const at = [0]; for (let k = 1; k < line.length; k++) at.push(at[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
    return { i, line, at, long: at.at(-1), far };
  });
  // The longest way first; left and right leave together and part at the branch.
  const queue = ways.filter(w => seen(w.i)).sort((a, b) => Math.abs(b.long - a.long) > 1 ? b.long - a.long : a.i - b.i); let step = 0, all = 0;
  queue.forEach((w, k) => { if (k && !(w.far > 1 && queue[k - 1].far > 1 && Math.abs(w.long - queue[k - 1].long) <= 1 && queue[k - 1].late !== queue[k - 2]?.late)) step++; w.late = step * s * .82; all = Math.max(all, w.late + w.long * 1.3); });
  const rest = ways.filter(w => !seen(w.i)); rest.forEach((w, k) => { w.late = queue.at(-1).late * k / rest.length; });
  const front = all * (1 - (1 - clamp((t - START) / (.99 - START), 0, 1)) ** SLOWING);
  for (const w of ways) {
    const i = w.i, n = (o + i) * 5, born = START + (.99 - START) * (1 - (1 - w.late / all) ** (1 / SLOWING)), gone = soft(t, Math.max(0, born - .17), born);
    if (rest.includes(w) && gone >= 1) { for (let q = 0; q < 5; q++) D[n + q] = O[n + q]; continue; }
    const r = rest.includes(w) ? 0 : clamp((front - w.late) / w.long, 0, 1.3), [x, y] = along(w, w.long * (r < .7 ? r : 1 - (1.3 - r) ** 2 / 1.2));      // each one slows down as it comes to its place
    const ex = lerp(G[n] + G[n + 2] / 2, x, gone), ey = lerp(G[n + 1] + G[n + 3] / 2, y, gone), PW = lerp(G[n + 2], O[n + 2], gone), PH = lerp(G[n + 3], O[n + 3], gone);
    D[n] = ex - PW / 2; D[n + 1] = ey - PH / 2; D[n + 2] = PW; D[n + 3] = PH; D[n + 4] = Math.max(G[n + 4], gone > .97 ? 1 : gone);
  }
}
function along({ line, at }, d) { for (let k = 1; k < at.length; k++) if (d <= at[k]) { const u = at[k] > at[k - 1] ? Math.max(0, (d - at[k - 1]) / (at[k] - at[k - 1])) : 1; return [lerp(line[k - 1][0], line[k][0], u), lerp(line[k - 1][1], line[k][1], u)]; } return line.at(-1); }
