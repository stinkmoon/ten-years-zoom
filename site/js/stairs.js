// Steps of the Post Office. From outside it is a grid of the same size as the others. Inside it is not a grid: its pictures join into one
// staircase, a single line whose end meets its beginning. So this series does not open as a larger grid. The rows of the grid are flights of
// the same stairs: they tilt into steps, every picture one step, and slide end to end until one staircase crosses the whole screen and runs
// out of it on both sides. You walk down it, step by step, and where you arrive the steps come level, from the middle outwards, like the
// landing at the foot of the stairs. That level is the line. Going back you climb the same stairs. Every picture stays whole and square, and
// all of them have the same size in every frame.

export const STAIRS = 'steps-of-the-post-office';
// THE ORDER, left to right. The grid is this same list cut into rows of ten; the last five wait inside, so that every row is full. To change the order, move numbers here; nothing else changes.
export const LINE = ('323 808 810 313 809 795 792 321 314 794 315 812 816 813 322 805 38 ' +
  '312 316 793 814 286 319 318 800 807 317 241 802 811 728 40 803 806 ' +
  '285 41 804 643 230 3182 88 98 67 783 755 789 749 70 64 773 751 ' +
  '750 791 366 96 66 757 56 57 753 99 778 81 744 772 775 130 745 ' +
  '787 786 784 742 756 50 53 51 747 100 59 58 774 788 746 23 82').split(' ');
// Where each scan stands in the two small sheets, ten to a row. This list belongs to the picture files and stays as it is.
const SHEET = [...LINE].sort((a, b) => a - b);
export const stairs = { slug: STAIRS, name: 'Steps of the Post Office', count: LINE.length, across: 10, down: 8, pixels: 1000, when: 'Summer of 2021' };
const SMALLS = ['a/steps/small.webp', 'a/steps/medium.webp'];
export const stairSheets = SMALLS;
export function stairSources(i) {
  const k = SHEET.indexOf(LINE[i]), c = k % 10, r = Math.floor(k / 10);
  return [
    { url: SMALLS[0], res: 48, sx: c * 50 + 1, sy: r * 50 + 1, sw: 48, sh: 48 },
    { url: SMALLS[1], res: 160, sx: c * 162 + 1, sy: r * 162 + 1, sw: 160, sh: 160 },
    { url: stairFile(i), res: 1000, sx: 0, sy: 0, sw: 1000, sh: 1000 }];
}
export const stairFile = i => `a/steps/${LINE[i]}.webp`;

export const LAND = 43;                       // the picture you arrive at, unless you point to one
export const UNROLL = 3100, ROLL = 2400;      // milliseconds, out and back
const N = LINE.length, ACROSS = stairs.across, STEPS = 6;      // STEPS: how many steps you walk down on the way in
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const round = d => ((d + N / 2) % N + N) % N - N / 2;      // the short way round the loop

// How large the line is at rest, and where its middle stands. area: the part of the screen between heading and controls.
export function measureLine(area, W, H, small) {
  const size = Math.round(Math.min(area.h * (small ? .96 : .88), W * (small && W < H ? .8 : .62), stairs.pixels * 1.25));
  return { size, y: Math.round(area.y + area.h / 2), most: Math.max(1.35, Math.min(2.4, stairs.pixels * 1.25 / size, Math.max(H, W) / size)) };
}

// The rows of the grid in a field of W by H. A field is a hair wider than ten squares by eight, so a hair of white stands between the columns; it closes as soon as the rows move.
export function hangFlights(W, H, put) {
  const s = Math.min(W / ACROSS, H / stairs.down), px = (W - s * ACROSS) / (ACROSS - 1), py = (H - s) / (stairs.down - 1);
  for (let i = 0; i < ACROSS * stairs.down; i++) put(i, i % ACROSS * (s + px), Math.floor(i / ACROSS) * py, s, s);
}

// P gets x, y, width, height and presence of every picture, from place o on. This is the line at rest. aside: how far it is moved to the side.
export function placeLine(P, o, L, s, W, H, aside = 0) {
  const k = s.g.k, w = L.size * k, y = H / 2 + (L.y - H / 2) * k + s.g.y - w / 2;
  for (let i = 0; i < N; i++) { const n = (o + i) * 5; P[n] = W / 2 + (round(i - s.pos) - .5) * w + aside; P[n + 1] = y; P[n + 2] = P[n + 3] = w; P[n + 4] = 1; }
}

// Between the grid (G, already filled in) and the line s. t: 0 is the grid, 1 the line. Fills D. All lengths inside are in pictures.
export function unroll(D, G, o, L, s, t, W, H, area) {
  const g = G[o * 5 + 2], full = L.size * s.g.k, last = (o + ACROSS * stairs.down - 1) * 5, fx = (G[o * 5] + G[last] + g) / 2, fy = (G[o * 5 + 1] + G[last + 1] + g) / 2;
  const rise = clamp(area.h / W * .85, .42, .74);                                         // how high a step is
  const size = g * (full / g) ** (.1 * ease(t, 0, .42) + .9 * ease(t, .3, 1));            // one size for all, in every frame
  const slide = ease(t, .02, .42), tilt = ease(t, .06, .46), centre = ease(t, 0, .4);
  const q = STEPS * (1 - ease(t, .2, .96)), down = s.pos - (q - .45 * Math.sin(2 * Math.PI * q) / (2 * Math.PI));      // where you are on the stairs: a little pause on every step
  const flat = (W / 2 / full + 2.2) * ease(t, .56, .97), soft = Math.min(flat, 1.6);      // how far the landing reaches to each side
  const X = lerp(fx, W / 2, centre), Y = lerp(fy, lerp(L.y, H / 2 + (L.y - H / 2) * s.g.k + s.g.y, ease(t, .4, 1)), centre);
  const half = (ACROSS - 1) / 2, start = s.pos - STEPS;
  for (let i = 0; i < N; i++) {
    const n = (o + i) * 5, row = Math.min(stairs.down - 1, Math.floor(i / ACROSS)), c = i - row * ACROSS, mid = row * ACROSS + half; let x, y;
    if (t < .5) {                                                                         // whole flights, each one unbroken, on their way to their place in the staircase
      const at = mid + Math.round((round(mid - start) - (mid - start)) / N) * N - down, k = (o + row * ACROSS) * 5, up = (G[k + 1] + g / 2 - fy) / g;
      const gap = (G[k + 5] - G[k]) / g - 1; x = at * slide + (c - half) * (1 + gap * (1 - tilt)); y = lerp(up, at * rise, slide) + (c - half) * rise * tilt;
    } else {                                                                              // one staircase, endless both ways
      x = round(i - down); const v = Math.max(0, Math.abs(x) - flat); y = v ? Math.sign(x) * rise * v * v / (v + soft) : 0;
    }
    D[n] = X + (x - .5) * size; D[n + 1] = Y + (y - .5) * size; D[n + 2] = D[n + 3] = size; D[n + 4] = i < ACROSS * stairs.down ? 1 : ease(t, .2, .4);
  }
}
// The other series: gone before the flights reach them, back when the grid has closed.
export const othersAt = t => 1 - ease(t, 0, .17);
