// One space that holds every picture. Each picture is one object, and each state of the site gives it one place:
//
//   wall    all eleven series, from outside
//   field   one gallery, opened and laid out for this screen
//   pic     one picture with the screen to itself
//   line    Steps of the Post Office: all its pictures in one endless line (see stairs.js)
//   day     10 Years and Check Ins: one day in hand, all the others in one line below it
//
// Going from one state to another moves the same objects from one set of places to the other: on a spring, or under the fingers.
// Any move can be caught, turned round or sent somewhere else on the way. Nothing is ever cut, except for visitors who ask for less motion.

import { ORDER, makeBlocks, hangWall, openBlock, widest, isSmall, isLow, nameOf, span, FRAMED, SHARED } from './layout.js';
import { renderer } from './gl.js';
import { tick, want, pump, ready, onTile, sourcesFor, useCard, waited, forget, has, SMALL, MEDIUM, PER } from './tiles.js';
import { gridOf } from './days.js';
import { TONES } from './hang.js';
import { DUSK, LOOKS, wear } from './dusk.js';
import { STAIRS, LAND, UNROLL, ROLL, measureLine, placeLine, unroll, othersAt } from './stairs.js';
import { GROW, SINK, grow } from './trees.js';

export const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rubber = (d, size) => Math.sign(d) * (1 - 1 / (Math.abs(d) * .55 / size + 1)) * size;       // further out, harder to pull
const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
const WHITE = LOOKS.day, HALF = .5;           // red, green, blue, and how much of the evening sky there is: see dusk.js. Round an opened sunset there is half of it.
// One step of a spring that never bounces. o[key] is where it is, o[key + 'v'] how fast.
function spring(o, key, to, w, dt) {
  const v = key + 'v', x = o[key] - to, s = o[v] || 0, e = Math.exp(-w * dt / 1000), c = s / 1 + w * x / 1000;      // solved exactly, so slow frames change nothing
  o[key] = to + (x + c * dt) * e; o[v] = (s - c * w * dt / 1000) * e;
}
const still = () => ({ k: 1, x: 0, y: 0 });
const copy = s => ({ ...s, g: { ...s.g } });

export class Wall {
  constructor({ stage, canvas, tags, name, on }) {
    Object.assign(this, { stage, canvas, tagHost: tags, liftName: name, on });
    this.blocks = makeBlocks(); this.by = Object.fromEntries(this.blocks.map(b => [b.slug, b]));
    let n = 0; for (const b of this.blocks) { b.o = n; if (b.day) b.hand = { i: 0 }; n += b.count; b.tone = typeof TONES[b.slug] === 'string' ? () => rgb(TONES[b.slug]) : i => rgb(TONES[b.slug][i]); } this.N = n;
    [this.D, this.PA, this.PB, this.snap] = [0, 0, 0, 0].map(() => new Float32Array(n * 5));
    this.S = { lv: 'wall', g: still() }; this.T = null; this.active = false; this.pointers = new Map(); this.bg = WHITE;
    this.card = renderer(canvas, () => { forget(); this.ask(); }); useCard(this.card);
    const dot = c => { const o = document.createElement('canvas'); o.width = o.height = 4; const x = o.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 4, 4); const f = { img: o, w: 4, h: 4 }; this.card.load(f); return f; };
    this.white = dot('#fff'); this.ink = dot('#16181c'); this.dot = dot;
    this.makeTags(); this.size(); this.bind();
    new ResizeObserver(() => this.size() && this.on.size?.()).observe(stage); onTile(() => this.ask());
  }

  // ---------- the screen ----------
  size() {
    const r = this.stage.getBoundingClientRect(); if (!r.width || !r.height) return false;
    if (r.width === this.W && r.height === this.H && this.dpr === devicePixelRatio) return false;
    this.W = r.width; this.H = r.height; this.dpr = devicePixelRatio; this.full = Math.min(innerWidth < 760 ? 3 : 2, Math.max(1, devicePixelRatio || 1));
    if (this.card.constructor.name === 'Plain') this.full = Math.min(2, this.full); this.density(this.full, true);
    this.lay(); return true;
  }
  // full: device pixels in a CSS pixel. px: how many of them are drawn now. A machine that cannot keep up draws fewer while things move, and all of them at rest.
  density(px, force) { if (px === this.px && !force) return; this.px = px; this.canvas.width = Math.round(this.W * px); this.canvas.height = Math.round(this.H * px); }
  pace(now, busy) {
    const gap = this.before ? now - this.before : 0; this.before = busy ? now : 0; if (!busy) { this.late = 0; return this.density(this.full); }
    if (!gap || this.full <= 1) return; if (now < (this.slowTo || 0)) return this.density(Math.max(1, this.full / 2)); this.late = (this.late || 16) * .84 + Math.min(gap, 100) * .16; if (this.late > 26) this.slowTo = now + 6000;
  }
  // The parts of the screen that each state may fill. The page says what its controls need: rooms = { wall, field, pic } with t, r, b, l, and lines,
  // the place of the day in hand and of the line of days, for each series made day by day.
  lay() {
    const small = this.small = isSmall(this.W, this.H), rooms = this.on.rooms(this.W, this.H, small), area = r => ({ x: r.l, y: r.t, w: Math.max(60, this.W - r.l - r.r), h: Math.max(60, this.H - r.t - r.b) });
    this.R = { wall: area(rooms.wall), field: area(rooms.field), pic: area(rooms.pic) }; this.head = rooms.head; this.lines = rooms.lines;
    // The names, and the wall under them. On a screen as low as a phone held sideways the names step down in size as far as that gives the pictures more, and every
    // one stands in its lines, no word broken.
    const low = small && isLow(this.W, this.H), room = wide => low ? Math.floor(wide) * 1.012 : wide - 2; let line; const hang = z => {
      this.tagSize = z; this.whenSize = Math.max(11, z * .78); this.whenRoom = Math.round(this.whenSize * 1.28); line = z * 1.18;      // the years, on a line of their own under the name
      return hangWall(this.by, this.R.wall, small, rooms.wall.spare, (row, wide) => line * Math.max(...row.map((slug, c) => slug ? this.linesOf(slug, room(wide(c))) : 0)) + this.rise, low && ((slug, wide) => this.fitsName(slug, room(wide))));      // set a little tighter than measured: see .tag
    };
    const { words } = hang(low ? [13, 12.5, 12, 11.5, 11].map(z => [z, hang(z).score * Math.sqrt(z)]).reduce((a, b) => b[1] > a[1] ? b : a)[0] : small ? (this.W < 350 ? 11.5 : 13) : clamp(this.W * .0105, 14, 17));
    this.on.words?.(words && { x: words.x, y: words.y - line - this.rise - 1, w: words.w, size: this.tagSize });      // their first line stands where a name would
    for (const b of this.blocks) openBlock(b, this.R.field, small); this.L = measureLine(this.R.field, this.W, this.H, small);
    if (this.T) this.T = null; if (this.S.rect && this.on.rect) this.S.rect = this.on.rect(this.S) || this.S.rect;
    this.C = { x: this.W / 2, y: this.H / 2 }; this.S.g = this.whole(); this.ask();
  }
  // How far above its field a name stands: the years and a little air come between.
  get rise() { return this.whenRoom + (this.small ? 5 : 8); }
  // How many lines a name takes in a given width, broken between words as the browser does. The count stays with the last word.
  linesOf(slug, room) { const { words, space } = this.wordsOf(slug); let lines = 1, x = 0; for (const l of words) if (x && x + space + l > room) { lines++; x = l; } else x += (x ? space : 0) + l; return lines; }
  // Two lines, three for the long title of the Venice sunsets, and room for the longest word.
  fitsName(slug, room) { return this.linesOf(slug, room) <= (slug === DUSK ? 3 : 2) && Math.max(...this.wordsOf(slug).words) <= room; }
  // How wide each word of a name is. The last one has the count with it.
  wordsOf(slug) {
    const c = this.probe ||= document.createElement('canvas').getContext('2d'), wide = (t, z) => { c.font = `400 ${z}px ${FONT}`; return c.measureText(t).width; }, { name, count } = nameOf(slug), space = wide(' ', this.tagSize);
    return { space, words: name.split(' ').map((w, k, all) => wide(w, this.tagSize) + (k === all.length - 1 ? space + wide(count.toLocaleString('en-US'), this.whenSize) : 0)) };
  }
  nameWidth(slug) { const s = nameOf(slug), c = this.probe ||= document.createElement('canvas').getContext('2d'); c.font = `400 ${this.tagSize}px ${FONT}`; return c.measureText(`${s.name} ${s.count.toLocaleString('en-US')}`).width; }
  // Where a picture stands when it has the screen to itself: whole, as large as the room and its own pixels allow, on whole device pixels.
  fit(b, i) {
    const V = this.R.pic, t = b.tall(i), w = Math.min(V.w, V.h / t, widest(b, i)), p = this.full, r = v => Math.round(v * p) / p;
    return { x: r(V.x + (V.w - w) / 2), y: r(V.y + (V.h - w * t) / 2), w: r(w), h: r(w * t) };
  }

  // ---------- places ----------
  // The camera of a gesture: everything k times larger round the middle of the screen, then moved.
  cam(g) { return { k: g.k, x: this.C.x * (1 - g.k) + g.x, y: this.C.y * (1 - g.k) + g.y }; }
  over(a, b) { return { k: a.k * b.k, x: a.x * b.k + b.x, y: a.y * b.k + b.y }; }                    // first a, then b
  into(from, to) { const k = Math.max(to.w / from.w, to.h / from.h); return { k, x: to.x + to.w / 2 - (from.x + from.w / 2) * k, y: to.y + to.h / 2 - (from.y + from.h / 2) * k }; }
  // A gallery longer than the screen scrolls: g.y is then where it stands. slide: where a gallery stays while the next one comes in beside it.
  long(s) { return s.lv === 'field' && this.blocks[s.b].more > 0; }
  rest(b) { return { k: 1, x: 0, y: b.slide || 0 }; }
  // The whole gallery again after a close look, at the place where you were.
  whole(s = this.S) { const g = still(); if (this.long(s)) g.y = clamp(s.g.y / s.g.k, -this.blocks[s.b].more, 0); return g; }
  put(P, n, r, i, m, dx, dy, a) { const o = n * 5; i *= 4; P[o] = (r[i] + dx) * m.k + m.x; P[o + 1] = (r[i + 1] + dy) * m.k + m.y; P[o + 2] = r[i + 2] * m.k; P[o + 3] = r[i + 3] * m.k; P[o + 4] = a; }
  outside(P, b, m, a) {
    const f = b.field, away = this.over({ k: Math.min(f.w / b.box.w, f.h / b.box.h), x: 0, y: 0 }, { k: 1, x: 0, y: 0 }), back = { k: away.k, x: f.x + f.w / 2 - (b.box.x + b.box.w / 2) * away.k, y: f.y + f.h / 2 - (b.box.y + b.box.h / 2) * away.k }, held = this.over(back, m);
    for (let i = 0; i < b.count; i++) if (b.held[i]) this.put(P, b.o + i, b.inn, i, held, 0, 0, 0); else this.put(P, b.o + i, b.out, i, m, f.x, f.y, a);
  }
  // Fills P with the place of every picture in state s: x, y, w, h, and how much of it is there.
  place(s, P) {
    const g = this.cam(s.g);
    if (s.lv === 'wall') { for (const b of this.blocks) this.outside(P, b, g, 1); return P; }
    if (s.lv === 'line') {
      for (const c of this.blocks) if (c.o !== this.blocks[s.b].o) this.outside(P, c, still(), 0); const off = s.page == null ? 0 : s.b - s.page; placeLine(P, this.blocks[s.b].o, this.L, s, this.W, this.H, off * this.step);
      if (off) this.blocks.forEach((c, k) => { if (k !== s.b && Math.abs(k - s.page) < 1) for (let i = 0; i < c.count; i++) this.put(P, c.o + i, c.inn, i, this.rest(c), (k - s.page) * this.step, 0, 1); }); return P;      // it came in from the side
    }
    const b = this.blocks[s.b], go = this.into(b.field, b.box), page = s.lv === 'field' ? s.page - s.b : 0, peek = s.peek || 0;
    if (s.lv === 'field') {
      const m = this.over(go, g), near = this.cam({ k: 1.08 - .08 * peek, x: 0, y: 0 });
      this.blocks.forEach((c, k) => {
        if (k === s.b) for (let i = 0; i < c.count; i++) this.put(P, c.o + i, c.inn, i, g, -page * this.step, 0, 1);
        else if (page && Math.abs(k - s.page) < 1 && c.kind === 'stairs') placeLine(P, c.o, this.L, { pos: LAND, g: still() }, this.W, this.H, (k - s.page) * this.step);      // beside a gallery the stairs lie as a line already
        else if (page && Math.abs(k - s.page) < 1) for (let i = 0; i < c.count; i++) this.put(P, c.o + i, c.inn, i, this.rest(c), (k - s.page) * this.step, 0, 1);
        else if (peek) this.outside(P, c, near, peek); else this.outside(P, c, m, 0);
      });
      return P;
    }
    const day = s.lv === 'day', i = day ? b.hand.i : b.seq[s.d], fit = s.rect || (day ? this.lines[b.slug].hero : this.fit(b, i)), at = this.cam(s.fg || still()), q = i * 4;
    const inn = { x: b.inn[q] * at.k + at.x, y: b.inn[q + 1] * at.k + at.y, w: b.inn[q + 2] * at.k, h: b.inn[q + 3] * at.k }, up = this.into(inn, fit), m = this.over(this.over(go, at), up), sib = this.over(at, up), low = this.over(at, this.cam({ k: .96 + .04 * peek, x: 0, y: 0 }));
    for (const c of this.blocks) if (c !== b) this.outside(P, c, m, 0);
    if (day) { const e = smooth(peek); for (let j = 0; j < b.count; j++) { this.slot(P, b.o + j, j - s.pos, this.lines[b.slug]); if (e) { const o = (b.o + j) * 5, r = j * 4; P[o] = lerp(P[o], b.inn[r], e); P[o + 1] = lerp(P[o + 1], b.inn[r + 1], e); P[o + 2] = lerp(P[o + 2], b.inn[r + 2], e); P[o + 3] = lerp(P[o + 3], b.inn[r + 3], e); } } }
    else for (let j = 0; j < b.count; j++) this.put(P, b.o + j, b.inn, j, peek ? low : sib, 0, 0, peek);
    const hero = (j, dx, c) => { const r = s.rect || (day ? fit : this.fit(b, j)); this.put(P, b.o + j, [r.x, r.y, r.w, r.h], 0, c, dx, 0, 1); };
    if (!day && s.page !== s.d) for (const d of [Math.floor(s.page), Math.ceil(s.page)]) if (b.seq[d] != null) hero(b.seq[d], (d - s.page) * this.step, { k: 1, x: 0, y: 0 });
    if (day || s.page === s.d) hero(i, 0, g);
    return P;
  }
  get step() { return this.W + (this.small ? 26 : 60); }
  get pitch() { return this.lines[this.blocks[this.S.b].slug].pitch; }
  // The line of days. The one in the middle is a little larger; those past the edges wait just outside.
  slot(P, n, d, l) {
    const e = Math.min(1, Math.abs(d)), s = Math.sign(d), k = l.big - (l.big - 1) * smooth(e), edge = this.W / 2 + l.w; let x = d * l.pitch + s * e * (l.w * (l.big - 1) / 2 + l.air);
    if (Math.abs(x) > edge) x = s * (edge + Math.min(260, (Math.abs(x) - edge) * .05));
    const o = n * 5; P[o] = this.W / 2 + x - l.w * k / 2; P[o + 1] = l.y + l.h / 2 - l.h * k / 2; P[o + 2] = l.w * k; P[o + 3] = l.h * k; P[o + 4] = 1;
  }
  // How large things are in a state, to give a zoom an even pace.
  scale(s) {
    if (s.lv === 'wall') return s.g.k; const b = this.blocks[s.b]; if (s.lv === 'line') return this.L.size / b.out[2] * s.g.k; const go = b.box.w / b.field.w; if (s.lv === 'field') return go * s.g.k;
    const i = s.lv === 'day' ? b.hand.i : b.seq[s.d]; return go * (s.rect || (s.lv === 'day' ? this.lines[b.slug].hero : this.fit(b, i))).w / b.inn[i * 4 + 2] * s.g.k;
  }

  // ---------- moves ----------
  same(a, b) { return a.lv === b.lv && a.b === b.b && (a.lv !== 'pic' || a.d === b.d) && !!a.rect === !!b.rect; }
  state(lv, slug, i) {
    if (lv === 'wall') return { lv, g: still() };
    const k = ORDER.indexOf(slug), b = this.blocks[k]; if (slug === STAIRS) return { lv: 'line', b: k, pos: i ?? LAND, g: still() };
    return lv === 'field' ? { lv, b: k, page: k, g: still() } : lv === 'day' ? { lv, b: k, pos: i, g: still() } : { lv, b: k, d: b.at[i], page: b.at[i], g: still() };
  }
  // Go to a state. from: a picture that is already on the page, { i, box }, to start from.  cut: be there at once.
  to(next, { cut = false, from = null, hand = false, v = 0, slow = 1 } = {}) {
    if (this.T?.t > .985 && !this.T.hand) this.T = null;                 // as good as there
    const s = this.S, T = this.T; this.fling = null; this.end = null; this.drop(); this.stir();
    if (next.lv === 'field' && (s.lv === 'pic' || s.lv === 'day') && s.b === next.b) { if (s.fg) next.g = { ...s.fg }; this.keepSeen(next, s.lv === 'day' ? this.blocks[s.b].hand.i : this.blocks[s.b].seq[s.d]); }        // back to where you were in the gallery
    if (from?.i != null && this.long(next)) this.keepSeen(next, from.i);
    if ((next.lv === 'pic' || next.lv === 'day') && s.b === next.b) next.fg = s.lv === 'field' ? { ...s.g } : s.fg;
    if (next.lv === 'day') { this.blocks[next.b].hand = { i: Math.round(next.pos), t: -1e4 }; this.said = -1; }
    if (T && T.A && !from && !cut && this.same(T.A, next)) {            // turned round on the way
      this.S = T.A; T.A = s; T.t = 1 - T.t; T.v = -(T.v || 0); T.r = 1 / T.r; T.hand = hand; this.S.g = this.whole(); this.S.peek = 0; this.on.go?.(this.S); return this.ask();
    }
    if (cut || calm.matches && !hand || !this.active) { this.T = null; this.S = next; this.on.go?.(next); return this.ask(); }
    if (from) {
      this.place(next, this.snap); for (let n = 0; n < this.N; n++) this.snap[n * 5 + 4] = 0;
      if (from.box) { const n = this.blocks[next.b].o + from.i; this.snap.set([from.box.left, from.box.top, from.box.width, from.box.height, 1], n * 5); }
    } else if (T) this.snap.set(this.D);
    const old = copy(s), r = clamp(this.scale(next) / this.scale(old), 1 / 60, 60);
    this.T = { A: from || T ? null : old, t: 0, tv: v, r: Math.abs(Math.log(r)) < .08 ? 1 : r, hand, tone: from || T ? [...this.bg] : null, was: old, w: (Math.abs(Math.log(r)) > 2.4 ? 7.4 : 8.6) * slow, lead: from?.i != null ? this.blocks[next.b].o + from.i : -1 };
    if (this.T.A && (old.lv === 'wall' && next.lv === 'line' || old.lv === 'line' && next.lv === 'wall')) this.T.clock = next.lv === 'line' ? UNROLL : ROLL;      // the stairs keep their own time
    else if (this.T.A && old.lv !== next.lv && [old, next].some(q => q.lv === 'wall') && [old, next].some(q => this.isGrove(q))) this.T.clock = next.lv === 'field' ? GROW : SINK;      // and so do the trees
    this.S = next; this.on.go?.(next); this.ask();
  }
  isGrove(s) { return s.lv === 'field' && this.blocks[s.b].kind === 'grove'; }
  // The gallery was zoomed in when the picture was opened. If that picture is no longer in view there, show the whole gallery instead. A long one scrolls to it.
  keepSeen(f, i) {
    const b = this.blocks[f.b]; if (b.more && f.g.k <= 1.02) return void (f.g = this.showing(f.g.y, b, i));
    const c = this.cam(f.g), x = (b.inn[i * 4] + b.inn[i * 4 + 2] / 2) * c.k + c.x, y = (b.inn[i * 4 + 1] + b.inn[i * 4 + 3] / 2) * c.k + c.y;
    if (x < 10 || y < 10 || x > this.W - 10 || y > this.H - 10) f.g = this.showing(0, b, i);
  }
  // A long gallery, moved no further from y than it takes to show the whole of picture i.
  showing(y, b, i) { const V = this.R.field, top = b.inn[i * 4 + 1], foot = top + b.inn[i * 4 + 3]; return { ...still(), y: b.more ? clamp(clamp(y, V.y - top, Math.max(V.y - top, V.y + V.h - foot)), -b.more, 0) : 0 }; }
  // One level back.
  back(how = {}) {
    const s = this.S; if (s.lv === 'wall') return false;
    const next = s.lv === 'field' || s.lv === 'line' ? this.state('wall') : this.state('field', ORDER[s.b]); this.to(next, how); this.on.moved?.(next, 'back'); return true;
  }
  // A click beside the picture does what Close does: that may lead to the page it was opened on.
  leave() { if (!this.on.leave?.()) this.back(); }
  open(lv, b, i, how) { const next = this.state(lv, b.slug, i); this.to(next, how); this.on.moved?.(next, 'in'); }
  // Into a series from outside. The stairs open at the picture you point to.
  goIn(b, x, y) { const i = b.kind === 'stairs' && this.D[b.o * 5 + 2] > 14 ? this.hit(b, x, y, 12) : -1; this.open('field', b, i < 0 ? undefined : i); }
  enter(b, i, how) { this.open(b.day ? 'day' : 'pic', b, i, how); }
  // The next picture, or the next gallery. n: how many further.
  turn(n, v = 0) {
    const s = this.S, end = this.lastOf(s);
    if (s.lv === 'line') { s.vel = 0; s.end = Math.round(s.end ?? s.pos) + n; if (calm.matches) { s.pos = s.end; s.end = null; } this.ask(); return true; }
    if (s.lv === 'day') return this.glide(Math.round(this.end ?? s.pos) + n);
    if (s.lv !== 'pic' && s.lv !== 'field') return false;
    const key = s.lv === 'pic' ? 'd' : 'b', to = clamp(s[key] + n, 0, end); this.stir();
    if (to !== s[key]) {
      if (s.g.k > 1.02) { this.snap.set(this.D); this.T = { A: null, t: 0, tv: 0, r: 1, tone: [...this.bg], was: copy(s), w: 10, lead: -1 }; }      // zoomed in: glide out and over at once
      if (s.lv === 'field' && this.blocks[to].kind === 'stairs') { this.blocks[s.b].slide = this.whole(s).y; const next = { ...this.state('line', STAIRS), page: s.page, pagev: v }; this.S = next; this.on.go?.(next, true); this.on.moved?.(next, 'on'); if (calm.matches) next.page = null; this.ask(); return true; }
      if (s.lv === 'field' && !calm.matches) this.blocks[s.b].slide = this.whole(s).y; s.g = s.lv === 'field' ? this.rest(this.blocks[to]) : still(); s[key] = to; if (s.lv === 'field') s.fg = null; this.on.go?.(s, true); this.on.moved?.(s, 'on');
    }
    s.pagev = v; if (calm.matches) s.page = to; this.ask(); return true;
  }
  // The last picture of a gallery, or the last gallery.
  lastOf(s) { return (s.lv === 'pic' || s.lv === 'day' ? this.blocks[s.b].count : this.blocks.length) - 1; }
  // Roll to a day and come to rest exactly on it.
  glide(i, { from = null } = {}) {
    const s = this.S; if (s.lv !== 'day') return; i = clamp(i, 0, this.lastOf(s));
    if (calm.matches) { s.pos = i; this.end = null; this.settleDay(); return this.ask(); }
    if (Math.abs(i - s.pos) > 46) s.pos = i - Math.sign(i - s.pos) * 46;                                     // a long way: only the last part of it is shown
    this.end = i; this.tau = 170; this.ask(); return true;
  }

  // A move that follows the hand: the opening picture. t: how far.
  lead(t) { if (this.T) { this.T.hand = true; this.T.t = clamp(t, 0, .97); this.T.tv = 0; } this.ask(); }
  unhand(v = 0) { if (this.T) { this.T.hand = false; this.T.tv = clamp(v, -.006, .006); } this.ask(); }

  // ---------- frame by frame ----------
  ask() { if (!this.raf && this.active) this.raf = requestAnimationFrame(t => { this.raf = 0; this.frame(t); }); }
  wake(on) { this.active = on; if (on) { this.size(); this.last = 0; this.ask(); } else { cancelAnimationFrame(this.raf); this.raf = 0; this.T = null; this.drop(); this.S.page != null && (this.S.page = this.S.lv === 'pic' ? this.S.d : this.S.b); } }
  // Something was touched: the controls may come back.
  stir() { this.on.stir?.(); }

  frame(now) {
    const dt = Math.min(40, now - (this.last || now - 16)), s = this.S, held = this.pointers.size > 0 && this.mode || this.wheeling; this.last = now; let busy = false;
    const T = this.T;
    if (T?.clock && !T.hand) { T.t += dt / T.clock; busy = true; if (T.t >= 1) this.T = null; }
    else if (T && !T.hand) { spring(T, 't', 1, T.w, dt); busy = true; if (Math.abs(T.t - 1) < .0006 && Math.abs(T.tv) < .00004) this.T = null; }
    if (s.lv === 'line') busy = this.stroll(s, dt, held) || busy; else if (!held) busy = this.relax(s, dt) || busy;
    if (s.lv === 'day') busy = this.roll(s, dt, now) || busy;
    tick(); this.place(s, this.PB); this.collect(this.PB, s);
    if (this.T) this.blend(); else { this.D.set(this.PB); this.ringed = false; }
    pump(); busy = this.draw(now) || busy; this.placeTags(); this.on.frame?.(this);
    const moving = busy || !!this.T || !!held; if (!moving && this.px !== this.full) { this.pace(now, false); this.draw(now); } else this.pace(now, moving);
    if (busy || this.T || waited()) { this.ask(); this.quietAt = 0; } else if (!this.quietAt) { this.quietAt = now; this.on.rest?.(s); }
    if (!busy) this.last = 0;
  }
  // Let go: everything finds its way back to a proper place.
  relax(s, dt) {
    const g = s.g; let busy = false; const near = (a, b, e) => Math.abs(a - b) < e;
    if (this.fling) {
      const f = this.fling, k = Math.exp(-dt / (f.long || 340)); g.x += f.x * dt; g.y += f.y * dt; f.x *= k; f.y *= k; const b = this.bounds(s);
      if (g.x < b.x0 || g.x > b.x1) { g.xv = f.x; f.x = 0; } if (g.y < b.y0 || g.y > b.y1) { g.yv = f.y; f.y = 0; }
      if (Math.hypot(f.x, f.y) < .02) this.fling = null; busy = true;
    }
    const b = this.bounds(s), tk = clamp(g.k, b.k0, b.k1), tx = clamp(g.x, b.x0, b.x1), ty = clamp(s.to ?? g.y, b.y0, b.y1);
    if (!near(g.k, tk, 1e-4) || !near(g.x, tx, .05) || !near(g.y, ty, .05)) {
      spring(g, 'k', tk, 13, dt); if (!this.fling?.x) spring(g, 'x', tx, 13, dt); if (!this.fling?.y) spring(g, 'y', ty, s.to != null ? 20 : 13, dt); busy = true;
    } else { s.to = null; g.k = tk; g.x = tx; g.y = ty; g.kv = g.xv = g.yv = 0; }
    if (s.peek) { spring(s, 'peek', 0, 15, dt); if (s.peek < .004) s.peek = s.peekv = 0; busy = true; }
    if (s.page != null) { const to = s.lv === 'pic' ? s.d : s.b; if (s.page !== to) { spring(s, 'page', to, 11.5, dt); if (near(s.page, to, .0006) && Math.abs(s.pagev) < 4e-5) { s.page = to; s.pagev = 0; } busy = true; } else if (s.lv === 'field') this.blocks.forEach(c => { c.slide = 0; }); }
    return busy;
  }
  // Along the stairs. pos: which picture is in the middle; it may go on for ever. vel: pictures a millisecond. end: a picture to come to rest on. near: how close.
  stroll(s, dt, held) {
    const g = s.g; let busy = false; if (s.page != null) { spring(s, 'page', s.b, 11.5, dt); if (Math.abs(s.page - s.b) < .0006) s.page = null; busy = true; } if (held) return true;
    if (s.end != null) { s.pos += (s.end - s.pos) * (1 - Math.exp(-dt / 190)); busy = true; if (Math.abs(s.end - s.pos) < .0006) { s.pos = s.end; s.end = null; } }
    else if (s.vel) { s.pos += s.vel * dt; s.vel *= Math.exp(-dt / 620); busy = true; if (Math.abs(s.vel) * this.L.size < .008) s.vel = 0; }
    const k = clamp(s.near ?? g.k, 1, this.L.most), b = this.lineBounds(k), y = clamp(g.y, -b, b);
    if (Math.abs(g.k - k) > 1e-4 || Math.abs(g.y - y) > .05) { spring(g, 'k', k, 11, dt); spring(g, 'y', y, 11, dt); busy = true; } else { g.k = k; g.y = y; g.kv = g.yv = 0; s.near = null; }
    return busy;
  }
  lineBounds(k) { const L = this.L, h = L.size * k, mid = this.H / 2 + (L.y - this.H / 2) * k; return h <= this.H ? Math.abs(mid - this.H / 2) * smooth((k - 1) * 4) : (h - this.H) / 2 + Math.abs(mid - this.H / 2); }
  // The way back lies under the fingers: pinch, or pull down, and the line rolls up as far as the hand goes. Let go early and it unrolls again.
  fold(t, now = performance.now()) {
    if (!this.folding) { const from = this.S; from.vel = 0; from.end = null; this.folding = { from, v: 0 }; this.to(this.state('wall'), { hand: true }); }
    const f = this.folding; if (f.now && now > f.now) f.v = lerp(f.v, (t - f.t) / (now - f.now), .5); f.t = clamp(t, 0, .97); f.now = now; this.lead(f.t);
  }
  unfold(now = performance.now(), cancel = false) {
    const f = this.folding; if (!f) return; this.folding = null; const v = now - f.now < 80 ? f.v : 0;
    if (!cancel && (f.t > .2 && v > -.0004 || v > .0009)) { if (this.T) this.T.hand = false; this.on.moved?.(this.S, 'back'); this.ask(); } else this.to(f.from);
  }
  // How far a zoomed picture or gallery may be moved: until its edge reaches the edge of its room, never further.
  bounds(s) {
    if (s.lv === 'wall' || s.lv === 'day') return { k0: 1, k1: 1, x0: 0, x1: 0, y0: 0, y1: 0 };
    const b = this.blocks[s.b], k = clamp(s.g.k, 1, this.most(s)), r = s.lv === 'field' ? b.box : s.rect || this.fit(b, b.seq[s.d]), V = s.lv === 'field' && k > 1.02 ? { x: 0, y: 0, w: this.W, h: this.H - 56 } : this.R[s.lv];       // under a gallery seen from close up there is a white line with the way back
    const side = (a, len, v, room, c) => { const lo = c + (a - c) * k, size = len * k; if (size <= room) return [v + (room - size) / 2 - lo, v + (room - size) / 2 - lo]; return [v + room - size - lo, v - lo]; };
    const [x0, x1] = side(r.x, r.w, V.x, V.w, this.C.x), [y0, y1] = side(r.y, r.h, V.y, V.h, this.C.y);
    return k === 1 ? { k0: 1, k1: this.most(s), x0: 0, x1: 0, y0: this.long(s) ? -b.more : 0, y1: 0 } : { k0: 1, k1: this.most(s), x0, x1, y0, y1 };
  }
  // The closest view: at 1.25 times a picture's own pixels, but always at least twice as large as it was.
  most(s) {
    const b = this.blocks[s.b]; if (s.lv === 'pic') { const i = b.seq[s.d], w = (s.rect || this.fit(b, i)).w; return Math.max(2, widest(b, i) / w); }
    let w = 0; for (let i = 0; i < Math.min(40, b.count); i++) w = Math.max(w, this.fit(b, i).w / b.inn[i * 4 + 2]); return Math.max(1.5, w * 1.05);
  }
  roll(s, dt, now) {
    let busy = false; const p = s.pos;
    if (this.end != null) { s.pos += (this.end - s.pos) * (1 - Math.exp(-dt / this.tau)); busy = true; if (Math.abs(this.end - s.pos) < .004) { s.pos = this.end; this.end = null; this.settleDay(); } }
    this.speed = dt ? Math.abs(s.pos - p) / dt * 1000 : 0;
    // The day in hand changes with the line, but never more than six times a second: the pictures jump between light and dark.
    const b = this.blocks[s.b], i = clamp(Math.round(s.pos), 0, this.lastOf(s)), h = b.hand;
    if (i !== h.i && (now - (h.t || 0) > 165 || (this.end == null && !this.mode))) { b.hand = { i, was: h.i, t: now }; busy = true; }
    if (i !== b.hand.i || now - b.hand.t < 180) busy = true;
    if (i !== this.said) { this.said = i; this.on.day?.(i, this.speed); }
    return busy;
  }
  settleDay() { const s = this.S; if (s.lv === 'day') this.on.moved?.(s, 'day'); }

  // Between two states. All pictures of a zoom share one pace, so they keep their places among each other all the way.
  blend() {
    const { T, D, PB } = this, s = this.S, t = T.t, A = T.A ? this.place(T.A, this.PA) : this.snap, u = T.r === 1 ? t : (T.r ** t - 1) / (T.r - 1);
    const out = 1 - smooth(t / .6), back = smooth((t - .4) / .6), old = T.A || T.was, lined = [s, old].filter(q => q.lv === 'day').map(q => this.blocks[q.b]);
    if (T.clock && T.A) return this.isGrove(s) || this.isGrove(T.A) ? this.growing(T.A, s, t) : this.rolling(T.A, s, t);
    this.ringed = !!T.A && this.closing(T.A, s, t);
    for (const b of this.blocks) {
      if (this.ringed && (b === this.blocks[0] || b.slug === SHARED.in)) continue;
      if (b.slug === FRAMED && T.A && this.kobe(b, t, u)) continue;
      const days = lined.includes(b), hero = days ? b.o + b.hand.i : -1;
      for (let n = b.o, e = b.o + b.count; n < e; n++) {
        const o = n * 5, k = days && n !== hero ? t : u, a = A[o + 4], c = PB[o + 4];
        D[o] = A[o] + (PB[o] - A[o]) * k; D[o + 1] = A[o + 1] + (PB[o + 1] - A[o + 1]) * k; D[o + 2] = A[o + 2] + (PB[o + 2] - A[o + 2]) * k; D[o + 3] = A[o + 3] + (PB[o + 3] - A[o + 3]) * k;
        D[o + 4] = a === c ? a : a > c ? c + (a - c) * out : a + (c - a) * back;
      }
    }
  }
  // The grid of the post office steps unrolls into its line, or the line rolls up again.
  rolling(A, B, t) {
    const out = B.lv === 'line', line = out ? B : A, grid = out ? this.PA : this.PB, s = out ? t : 1 - t, b = this.blocks[line.b], a = othersAt(s); this.ringed = false;
    this.D.set(grid); for (let n = 0; n < this.N; n++) this.D[n * 5 + 4] *= a;
    unroll(this.D, grid, b.o, this.L, line, s, this.W, this.H, this.R.field);
  }
  // Good Trees grows out of its grid, or goes back into it (see trees.js). If the gallery was pulled down by hand, it starts from where the hand left it.
  growing(A, B, t) {
    const out = B.lv === 'field', wall = out ? this.PA : this.PB, open = out ? this.PB : this.PA, s = out ? t : 1 - t, b = this.blocks[(out ? B : A).b], a = othersAt(s), c = smooth((s - .86) / .14); this.ringed = false;
    this.D.set(wall); for (let n = 0; n < this.N; n++) { const o = n * 5; if (c && open[o + 4]) { for (let q = 0; q < 4; q++) this.D[o + q] = open[o + q]; this.D[o + 4] = open[o + 4] * c; } else this.D[o + 4] *= a; }
    grow(this.D, wall, open, b.o, s, this.W, this.H);
  }
  // From the opening picture to 10 Years, and back. You step back, and the days come in from all four edges, in formation, and close round the
  // picture until only they are left. The same under a finger, as slowly as you like.
  closing(A, B, t) {
    const grid = B.rect ? A : B, pic = B.rect ? B : A, s = B.rect ? 1 - t : t, ten = this.blocks[0]; if (!pic.rect || grid.lv !== 'field' || grid.b !== 0) return false; this.near = s;
    const { D } = this, W = this.W / 2, H = this.H / 2, k = 2.5 ** (1 - s), m = this.over(this.cam(grid.g), this.cam({ k, x: 0, y: 0 })), open = 1.08 - 1.3 * smooth(s / .92) - .08 * s, berries = this.by[SHARED.in], r = pic.rect;
    for (let i = 0, o = ten.o * 5; i < ten.count; i++, o += 5) { this.put(D, ten.o + i, ten.inn, i, m, 0, 0, 1); const far = Math.max(Math.abs(D[o] + D[o + 2] / 2 - W) / W, Math.abs(D[o + 1] + D[o + 3] / 2 - H) / H); D[o + 4] = s > .999 ? 1 : smooth((far - open) / .16); }
    for (let i = 0; i < berries.count; i++) D[(berries.o + i) * 5 + 4] = 0; this.put(D, berries.o + berries.seq[pic.d], [r.x, r.y, r.w, r.h], 0, this.cam({ k: 1 - .3 * smooth(s), x: 0, y: 0 }), 0, 0, 1 - smooth((s - .62) / .25)); return true;
  }
  // Kobe opens or closes. The objects give way where they stand, his portrait crosses the empty field alone to the first place, and the
  // objects come up again in order. It is one picture, always whole, always on top.
  kobe(b, t, u) {
    const A = this.T.A, B = this.S, k = this.blocks.indexOf(b), inside = s => s.lv === 'field' && s.b === k; if (!(A.lv === 'wall' && inside(B)) && !(B.lv === 'wall' && inside(A))) return false;
    const { D, PA, PB } = this, opening = inside(B), s = opening ? t : 1 - t, from = opening ? A : B, F = b.field, O = b.box, mid = (x, y) => lerp(x, y, opening ? u : 1 - u), g = this.cam((opening ? B : A).g), gw = this.cam(from.g);
    const box = { x: mid(F.x, O.x), y: mid(F.y, O.y), w: mid(F.w, O.w), h: mid(F.h, O.h) }, m1 = this.over(this.into(F, box), mid(0, 1) > .5 ? g : gw), m2 = this.over({ k: box.w / O.w, x: box.x - O.x * box.w / O.w, y: box.y + box.h / 2 - (O.y + O.h / 2) * box.w / O.w }, g);
    for (let i = 0; i < b.count; i++) {
      const n = b.o + i, o = n * 5; if (!i) { for (let q = 0; q < 4; q++) D[o + q] = lerp(PA[o + q], PB[o + q], u); D[o + 4] = 1; continue; }
      const out = 1 - s / .26, back = (s - .62 - .2 * (i - 1) / (b.count - 1)) / .18;
      if (out > 0) this.put(D, n, b.out, i, m1, F.x, F.y, smooth(out) * (from.peek ?? 1)); else this.put(D, n, b.inn, i, m2, 0, 0, smooth(back));
    }
    return true;
  }

  // ---------- drawing ----------
  sources(b) {
    if (b.src) return b.src; const L = 5; b.src = { url: [], s: [], res: [] };
    for (let l = 0; l < L; l++) { b.src.url.push([]); b.src.s.push(new Float32Array(b.count * 4)); b.src.res.push(new Float32Array(b.count)); }
    for (let i = 0; i < b.count; i++) { const list = sourcesFor(b.slug, i); for (let l = 0; l < L; l++) { const q = list[Math.min(l, list.length - 1)]; b.src.url[l][i] = q.url; b.src.s[l].set([q.sx, q.sy, q.sw, q.sh], i * 4); b.src.res[l][i] = q.res; } }
    return b.src;
  }
  level(src, i, px, top = 3) { for (let l = 0; l < top; l++) if (src.res[l][i] * 1.15 >= px) return l; return top; }
  // Only the day in hand is ever drawn from its own large file.
  finest(b, i) { const s = this.S; return s.lv === 'day' && b === this.blocks[s.b] && i === b.hand.i ? 4 : 3; }
  // The files the state we are going to needs.
  collect(P, s) {
    SMALL.forEach((u, k) => want(u, k - 9)); if (s.lv !== 'pic' || !s.rect) MEDIUM.forEach((u, k) => want(u, 900 + k));
    for (const b of this.blocks) {
      const src = this.sources(b);
      for (let i = 0, o = b.o * 5; i < b.count; i++, o += 5) {
        if (P[o + 4] < .01 || P[o] > this.W || P[o + 1] > this.H || P[o] + P[o + 2] < 0 || P[o + 1] + P[o + 3] < 0) continue;
        const l = this.level(src, i, P[o + 2] * this.full, this.finest(b, i)); if (b.day && l >= 3 && this.speed > 9) continue;
        want(src.url[l][i], 10 + Math.hypot(P[o] + P[o + 2] / 2 - this.C.x, P[o + 1] + P[o + 3] / 2 - this.C.y) / 20 + l);
      }
    }
    if (s.lv === 'pic') {                                             // the pictures beside it
      const b = this.blocks[s.b], src = this.sources(b); for (const d of [s.d + 1, s.d - 1, s.d + 2]) { const i = b.seq[d]; if (i == null) continue; const w = this.fit(b, i).w * this.full, l = this.level(src, i, w); if (l === 3 && b.items) want(src.url[2][i], 90 + d - s.d); want(src.url[l][i], 100 + Math.abs(d - s.d)); }
    }
    if (s.lv === 'day' && !(this.speed > 9)) { const b = this.blocks[s.b], src = this.sources(b), i = Math.round(this.end ?? s.pos), n = PER[b.slug]; for (const [j, p] of [[i, -5], [i + 1, 60], [i - 1, 61], [i + n, 80]]) if (src.url[4][j]) want(src.url[4][j], p); }
    if (this.lift && this.lift.i >= 0) { const l = this.lift, src = this.sources(l.b); want(src.url[2][l.i], -4); if (performance.now() - l.since > 170) want(src.url[3][l.i], -3); }
  }
  // One picture. Uses the right size if it is here, otherwise the best one that is, and fades the sharper one in.
  one(b, i, x, y, w, h, a, now, under, over) {
    const src = this.sources(b), p = this.px, l = this.level(src, i, w * this.full, this.finest(b, i)), top = ready(src.url[l][i]), age = top ? (now - top.at) / 240 : 0; let low = null, k = 0;
    if (age < 1) { if (l === 3 && has(src.url[4][i])) { low = ready(src.url[4][i]); k = 4; } for (let j = l - 1; j >= 0 && !low; j--) { low = ready(src.url[j][i]); k = j; } for (let j = l + 1; j < 5 && !low; j++) if (has(src.url[j][i])) { low = ready(src.url[j][i]); k = j; } }
    const add = (to, f, lv, al) => { const s = src.s[lv], q = i * 4; if (to) { let r = to.get(f); if (!r) to.set(f, r = []); r.push(s[q], s[q + 1], s[q + 2], s[q + 3], x * p, y * p, w * p, h * p, al); } else this.card.quad(f, s[q], s[q + 1], s[q + 2], s[q + 3], x * p, y * p, w * p, h * p, al); };
    if (low && age < 1) add(under, low, k, a); if (top) add(over, top, l, low ? a * Math.max(0, Math.min(1, age)) : a * Math.min(1, Math.max(0, age)));
    if (top && age < 1 || !top) this.fading = this.fading || !!top;
  }
  tone(s) {
    const blend = (a, b, t) => a.map((v, k) => lerp(v, b[k], t)), home = k => this.blocks[k]?.slug === DUSK ? LOOKS.dusk : WHITE;
    if (s.lv === 'field' || s.lv === 'line' && s.page != null) { const f = Math.floor(s.page); return blend(blend(home(f), home(f + 1), s.page - f), WHITE, s.peek || 0); }
    if (s.lv !== 'pic') return WHITE; const b = this.blocks[s.b], f = Math.floor(s.page), a = b.tone(b.seq[clamp(f, 0, b.count - 1)]), c = b.tone(b.seq[clamp(f + 1, 0, b.count - 1)]), t = smooth(s.page - f);
    return blend([...blend(a, c, t), b.slug === DUSK ? HALF : 0], home(s.b), s.peek || 0);
  }
  draw(now) {
    const { D, card, px, T, S } = this, blocks = this.blocks; this.fading = false;
    const t = T ? smooth(T.t) : 1, to = this.tone(S), old = T && (T.tone || this.tone(T.A)); this.bg = T ? to.map((v, k) => lerp(old[k], v, t)) : to;
    const open = S.lv === 'pic' && blocks[S.b].slug === DUSK ? blocks[S.b].seq[S.d] : -1, dusk = this.bg[3] > .002;
    card.begin(...this.bg.slice(0, 3).map(Math.round), dusk ? 0 : 1); wear(this.bg, open);
    // On top: the picture you open, or come back from.
    const top = []; for (const s of this.ringed ? [] : [T && (T.A || T.was), S]) if (s && s.b != null) { if (s.lv === 'pic') top.push(blocks[s.b].o + blocks[s.b].seq[s.d]); if (s.lv === 'day') top.push(blocks[s.b].o + blocks[s.b].hand.i); if (s.lv === 'field' && blocks[s.b].slug === FRAMED) top.push(blocks[s.b].o); }
    if (T && T.lead >= 0) top.push(T.lead);
    const focus = this.ringed ? 0 : S.b ?? T?.was.b, order = blocks.map((b, k) => k).sort((a, b) => (a === focus) - (b === focus)), press = this.press;
    for (const k of order) {
      const b = blocks[k], under = new Map(), over = new Map();
      for (let i = 0, n = b.o; i < b.count; i++, n++) {
        const o = n * 5, a = D[o + 4]; if (a < .004 || n === this.lifted || top.includes(n)) continue; let x = D[o], y = D[o + 1], w = D[o + 2], h = D[o + 3];
        if (press && press.t > .001 && press.b === b && (press.i < 0 || press.i === i)) { const q = 1 - press.t * (press.i < 0 ? .03 : .06), cx = press.i < 0 ? b.field.x + b.field.w / 2 : x + w / 2, cy = press.i < 0 ? b.field.y + b.field.h / 2 : y + h / 2; x = cx + (x - cx) * q; y = cy + (y - cy) * q; w *= q; h *= q; }
        if (x > this.W || y > this.H || x + w < 0 || y + h < 0) continue;
        if (b.kind === 'stairs') w += 1 / px;                    // each one reaches a hair under the next, so that no white shows in the joins
        this.one(b, i, x, y, w, h, a, now, under, over);
      }
      for (const m of [under, over]) for (const [f, r] of m) for (let j = 0; j < r.length; j += 9) card.quad(f, r[j], r[j + 1], r[j + 2], r[j + 3], r[j + 4], r[j + 5], r[j + 6], r[j + 7], r[j + 8]);
    }
    if (S.lv === 'day' || (T?.A || T?.was)?.lv === 'day') this.drawDay(now);
    for (const n of new Set(top)) {
      const b = blocks.find(c => n >= c.o && n < c.o + c.count), o = n * 5; if (D[o + 4] < .004 || n === this.lifted) continue; const h = b.hand, age = h?.was != null && !T ? (now - h.t) / 150 : 1;
      if (age < 1) this.one(b, h.was, D[o], D[o + 1], D[o + 2], D[o + 3], 1, now); this.one(b, n - b.o, D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4] * Math.min(1, age), now);
    }
    let busy = this.fading; if (press) { spring(press, 't', press.on ? 1 : 0, press.on ? 34 : 16, 16); if (!press.on && press.t < .002) this.press = null; busy = true; }
    busy = this.drawLift(now) || busy; card.end(); return busy;
  }
  // The day in hand also keeps its place in the line.
  drawDay(now) {
    const S = this.S.lv === 'day' ? this.S : this.T.A || this.T.was, a = this.S.lv === 'day' ? this.T ? smooth((this.T.t - .3) / .6) : 1 - (S.peek || 0) : 1 - smooth(this.T.t / .3), P = this.spare ||= new Float32Array(5), b = this.blocks[S.b]; if (a <= .01) return;
    this.slot(P, 0, b.hand.i - S.pos, this.lines[b.slug]); this.one(b, b.hand.i, P[0], P[1], P[2], P[3], a, now);
  }
  // Under a day held up stands its date, and in Check Ins sometimes the time as well.
  liftWide(day) { return Object.keys(day.times).length ? 168 : 138; }
  // A picture held up to look closer: under a finger that stays down, or beside the pointer.
  drawLift(now) {
    const l = this.lift; this.cardAt = null; if (!l) { if (!this.liftName.hidden) this.liftName.hidden = true; return false; }
    spring(l, 't', l.on ? 1 : 0, l.on ? 20 : 26, 16); if (!l.on && l.t < .02) { this.lift = null; this.liftName.hidden = true; return true; }
    const b = l.b, o = (b.o + l.i) * 5, D = this.D, t = b.tall(l.i), w = Math.min(widest(b, l.i), b.day ? this.liftWide(b.day) : t > 1.2 ? 150 : 214), h = w * t, touch = l.type !== 'mouse';
    let x = touch ? l.x - w / 2 : l.x + 26, y = touch ? l.y - h - 58 : l.y - h / 2; if (!touch && x + w > this.W - 10) x = l.x - w - 26; if (touch && y < 8) { y = 8; x = l.x > this.W / 2 ? l.x - w - 44 : l.x + 44; }
    x = clamp(x, 8, this.W - w - 8); y = clamp(y, 8, this.H - h - 34); l.px ??= x; l.py ??= y; l.px += (x - l.px) * .34; l.py += (y - l.py) * .34;
    const e = smooth(l.t), X = lerp(D[o], l.px, e), Y = lerp(D[o + 1], l.py, e), W = lerp(D[o + 2], w, e), H = lerp(D[o + 3], h, e), p = this.px, m = 5 * e, text = this.on.name(b, l.i);
    this.card.quad(this.ink, 1, 1, 2, 2, (X - m - .75) * p, (Y - m - .75) * p, (W + 2 * m + 1.5) * p, (H + 2 * m + 1.5 + (text ? 25 * e : 0)) * p, .22 * e); this.card.quad(this.white, 1, 1, 2, 2, (X - m) * p, (Y - m) * p, (W + 2 * m) * p, (H + 2 * m + (text ? 25 * e : 0)) * p, e); this.one(b, l.i, X, Y, W, H, 1, now);
    this.cardAt = { x: X - m, y: Y - m, w: W + 2 * m, h: H + 2 * m + (text ? 25 * e : 0) }; const n = this.liftName; n.hidden = !text; if (n.textContent !== text) n.textContent = text; n.style.opacity = e; n.style.transform = `translate(${X.toFixed(1)}px, ${(Y + H).toFixed(1)}px)`; n.style.maxWidth = W + 'px'; return true;
  }
  drop() { if (this.lift) { this.lift.on = false; this.ask(); } this.scan = false; }

  // ---------- names ----------
  makeTags() {
    this.tags = this.blocks.map(b => {
      const a = document.createElement('a'), n = document.createElement('span'); a.className = 'tag'; a.href = b.day ? gridOf(b.slug) : '#' + b.slug; a.draggable = false; n.textContent = b.count.toLocaleString('en-US'); const w = document.createElement('span'); w.className = 'tag-when'; w.textContent = span(b.slug); a.when = w; a.append(b.name + '\u00a0', n, w); this.tagHost.append(a); return a;
    });
  }
  // A name hangs over the top left corner of its field. When the gallery opens, the same words become its heading.
  tagAt(s, k) {
    const f = this.blocks[k].field, g = this.cam(s.g), H = this.head;
    if (s.lv === 'wall') return { x: f.x * g.k + g.x, y: f.y * g.k + g.y - this.rise, z: this.tagSize, a: 1, w: 1, room: f.room };
    if (s.lv === 'field') { const d = k - s.page; if (k === s.b || Math.abs(d) < 1 && s.page !== s.b) return { x: H.x + d * this.step + (k === s.b ? s.g.x : 0), y: H.y + (k === s.b ? s.g.y : this.blocks[k].slide || 0), z: this.headSize(k), a: s.g.k > 1.02 ? clamp(1 - (s.g.k - 1.02) * 14, 0, 1) : 1, room: H.room }; const m = this.T ? this.over(this.into(this.blocks[s.b].field, this.blocks[s.b].box), g) : still(); return { x: f.x * m.k + m.x, y: f.y * m.k + m.y - this.rise, z: this.tagSize, a: s.peek || 0, w: 1, room: f.room, on: true }; }
    if (s.lv === 'line') return k === s.b || s.page != null && Math.abs(k - s.page) < 1 ? { x: H.x + (s.page == null ? 0 : (k - s.page) * this.step), y: H.y, z: this.headSize(k), a: clamp(1 - (s.g.k - 1.02) * 14, 0, 1), room: H.room } : { x: f.x, y: f.y - this.rise, z: this.tagSize, a: 0, room: f.room };
    if (k === s.b) return { x: H.x, y: H.y, z: this.headSize(k), a: 0, room: H.room }; return { x: f.x, y: f.y - this.rise, z: this.tagSize, a: 0, room: f.room };
  }
  // One size for all headings; only a name too long for the line is set smaller.
  headSize(k) { const H = this.head, c = this.heads ||= {}; return c[k + '/' + H.room + '/' + H.size] ??= Math.min(H.size, (H.room - 2) / (this.nameWidth(ORDER[k]) / this.tagSize) * (H.size > 30 ? 1.02 : .985)); }
  placeTags() {
    const { T, S } = this, t = T ? T.t : 1, was = T && (T.A || T.was);
    this.tags.forEach((el, k) => {
      let p = this.tagAt(S, k);
      if (T) { const q = this.tagAt(was, k), e = q.on || p.on ? T.r === 1 ? t : (T.r ** t - 1) / (T.r - 1) : smooth(t), a = q.a > p.a ? p.a + (q.a - p.a) * (1 - smooth(t / .35)) : q.a + (p.a - q.a) * smooth((t - .4) / .6), z = lerp(q.z, p.z, e); p = { x: lerp(q.x, p.x, e), y: lerp(q.y, p.y, e), z, a, w: p.on || q.on ? 1 : q.w || p.w ? (q.w ? 1 - smooth(t / .22) : 0) + (p.w ? smooth((t - .72) / .28) : 0) : 0, room: p.room };
        const own = T.clock && T.A && (S.lv === 'wall' ? T.A : S).b;      // the series that moves in its own way
        if (T.clock && T.A && k !== own) p = { ...this.tagAt(this.state('wall'), k), a: othersAt(S.lv === 'wall' ? 1 - t : t) };
        if (T.clock && T.A && k === own) p = t < .5 ? { ...q, a: 1 - smooth(t / .12) } : { ...this.tagAt(S, k), a: smooth((t - .82) / .18) };      // out of the way of the flights
      }
      const c = this.cardAt, z0 = p.z * 2.5, off = p.a < .01 || p.x > this.W || p.y < 0 || c && p.x < c.x + c.w && p.x + p.room > c.x && p.y - z0 < c.y + c.h && p.y + this.whenRoom > c.y; if (el.hidden !== off) el.hidden = off; if (off) return;
      const w = Math.min(1, p.w || 0).toFixed(3); if (el.w !== w) { el.when.style.opacity = w; el.w = w; }      // only on the whole wall: a heading has its years elsewhere
      const z = p.z.toFixed(2); if (el.z !== z) { el.style.fontSize = z + 'px'; el.z = z; el.classList.toggle('big', p.z > this.tagSize * 1.3); } const r = Math.floor(p.room); if (el.r !== r) { el.style.maxWidth = r + 'px'; el.r = r; }
      el.style.opacity = p.a > .995 ? '' : p.a.toFixed(3); el.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) translateY(-100%)`;
    });
  }

  // ---------- what is under a point ----------
  fieldAt(x, y, by = 0) { return this.blocks.find(b => { const f = b.field; return x >= f.x - by && x <= f.x + f.w + by && y >= f.y - by && y <= f.y + f.h + by; }); }
  // The picture under a point, as drawn now. by: how far beside it still counts.
  hit(b, x, y, by = 0) {
    let best = -1, d = by + .01; const D = this.D;
    for (let i = 0, o = b.o * 5; i < b.count; i++, o += 5) { if (D[o + 4] < .5) continue; const k = Math.hypot(clamp(x, D[o], D[o] + D[o + 2]) - x, clamp(y, D[o + 1], D[o + 1] + D[o + 3]) - y); if (k < d) { d = k; best = i; if (!k) break; } }
    return best;
  }
  rectOf(slug, i) { const b = this.by[slug], o = (b.o + i) * 5, D = this.D; return { left: D[o], top: D[o + 1], width: D[o + 2], height: D[o + 3], a: D[o + 4] }; }

  // ---------- fingers, pointer, wheel ----------
  bind() {
    const c = this.canvas, at = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', e => {
      if (e.button > 0) return; const p = at(e), s = this.S; try { c.setPointerCapture(e.pointerId); } catch {}
      this.pointers.set(e.pointerId, { ...p, x0: p.x, y0: p.y, type: e.pointerType }); this.on.touch?.();
      if (this.pointers.size === 1) {
        this.mode = ''; this.trail = [{ ...p, t: e.timeStamp }]; s.to = null; this.stopped = !!this.fling?.long; this.caught = !!this.fling || this.end != null || Math.abs((s.page ?? 0) - (s.lv === 'pic' ? s.d : s.b ?? 0)) > .02; this.fling = null; if (s.lv === 'day') this.end = null; if (s.lv === 'line') { this.walking = Math.abs(s.vel || 0) * this.L.size > .06; s.vel = 0; s.end = null; s.near = null; }
        const touch = e.pointerType !== 'mouse'; clearTimeout(this.hold); if (this.lift && !touch) this.drop();
        if (!this.T) { if (s.lv === 'wall') { const b = this.fieldAt(p.x, p.y, 8); if (b) this.press = { b, i: -1, on: true, t: 0 }; } else if (s.lv === 'field') { const b = this.blocks[s.b], i = this.hit(b, p.x, p.y, touch ? 22 : 0); if (i >= 0 && this.D[(b.o + i) * 5 + 2] > 40) this.press = { b, i, on: true, t: 0 }; } this.ask(); }
        if (touch && (s.lv === 'wall' || s.lv === 'field')) this.hold = setTimeout(() => { if (this.pointers.size === 1 && !this.mode && !this.T) { this.mode = 'scan'; this.look(p, 'touch'); if (this.press) this.press.on = false; } }, 330);
      } else if (this.pointers.size === 2) { clearTimeout(this.hold); this.drop(); if (this.press) this.press.on = false; this.pinchFrom(); }
    });
    c.addEventListener('pointermove', e => {
      const p = at(e), q = this.pointers.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') this.hover(p); return; }
      q.x = p.x; q.y = p.y; if (this.mode === 'scan') { this.look(p, 'touch'); return; }
      if (this.pointers.size === 2 && this.mode === 'pinch') { const [m, n] = [...this.pointers.values()], z = this.z0; this.zoomAt(z.k * Math.hypot(m.x - n.x, m.y - n.y) / z.d, (m.x + n.x) / 2, (m.y + n.y) / 2, z); const now = e.timeStamp; this.pull2 = this.pull2 && now - this.pull2.t < 90 ? this.pull2 : { k: this.S.g.k, t: now }; this.ask(); return; }
      if (this.pointers.size !== 1) return; const now = e.timeStamp; this.trail.push({ ...p, t: now }); while (this.trail.length > 2 && now - this.trail[0].t > 90) this.trail.shift();
      let dx = p.x - q.x0, dy = p.y - q.y0;
      if (!this.mode) { const slack = q.type === 'mouse' ? 4 : 8; if (Math.hypot(dx, dy) < slack) return; clearTimeout(this.hold); this.begin(dx, dy, q); if (this.press) this.press.on = false; dx = p.x - q.x0; dy = p.y - q.y0; }
      this.drag(dx, dy); this.ask();
    });
    const up = e => {
      const q = this.pointers.get(e.pointerId); if (!q) return; this.pointers.delete(e.pointerId); clearTimeout(this.hold); if (this.press) this.press.on = false; const real = e.type === 'pointerup';
      if (this.mode === 'scan') { const l = this.lift; this.mode = ''; this.drop(); if (l && l.i >= 0 && real) this.enter(l.b, l.i); this.ask(); return; }
      if (this.mode === 'pinch') { if (this.pointers.size === 1) { this.mode = 'spent'; this.release(false, e.timeStamp); } else if (!this.pointers.size) this.mode = ''; this.ask(); return; }
      if (this.pointers.size) return; const mode = this.mode; this.mode = '';
      if (mode && mode !== 'spent') { const a = this.trail[0], z = this.trail[this.trail.length - 1], dt = z.t - a.t, live = e.timeStamp - z.t < 70 && dt > 8; this.let(mode, live ? clamp((z.x - a.x) / dt, -5, 5) : 0, live ? clamp((z.y - a.y) / dt, -5, 5) : 0, real); }
      else if (!mode && real) this.tap(q.x, q.y, q.type); this.ask();
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', () => { if (!this.pointers.size) this.drop(); });
    c.addEventListener('contextmenu', e => { if (matchMedia('(pointer: coarse)').matches) e.preventDefault(); });
    // No page scroll, and no late click after a tap: it would land on a control that the tap has only just brought up.
    for (const t of ['touchmove', 'touchend']) c.addEventListener(t, e => e.cancelable && e.preventDefault(), { passive: false });
    this.stage.addEventListener('wheel', e => { e.preventDefault(); this.wheel(e, at(e)); }, { passive: false });
    c.addEventListener('blur', () => { this.mark = null; this.on.ring?.(null); });
  }
  // The first few pixels say what a drag is.
  begin(dx, dy, q) {
    const s = this.S, side = Math.abs(dx) > Math.abs(dy);
    if (s.lv === 'line') { q.x0 += Math.sign(dx) * Math.min(8, Math.abs(dx)); q.y0 += Math.sign(dy) * Math.min(8, Math.abs(dy)); this.pos0 = s.pos; this.g0 = { ...s.g }; if (this.T && this.T.t > .8) this.T = null; this.mode = side || s.g.k > 1.02 || dy < 0 ? 'walk' : 'fold'; return; } q.x0 += Math.sign(dx) * Math.min(8, Math.abs(dx)); q.y0 += Math.sign(dy) * Math.min(8, Math.abs(dy)); this.g0 = { ...s.g }; this.page0 = s.page; this.pos0 = s.pos; s.g.xv = s.g.yv = s.g.kv = 0; this.drop();
    this.mode = s.lv === 'wall' ? 'nudge' : s.lv !== 'day' && s.g.k > 1.02 ? 'pan' : side ? s.lv === 'day' ? 'roll' : 'page' : this.long(s) && (dy < 0 || s.g.y < -1) ? 'scroll' : 'pull';      // a long gallery is pulled down only from its top
    if (this.T && this.mode !== 'roll') { if (this.T.t > (this.mode === 'scroll' ? .97 : .8)) this.T = null; }
  }
  drag(dx, dy) {
    const s = this.S, g = s.g, W = this.W, H = this.H;
    if (this.mode === 'fold') { if (calm.matches) { if (dy > H * .13) { this.mode = 'spent'; this.back(); } return; } return this.fold(dy / (H * .62)); }
    if (this.mode === 'walk') { s.pos = this.pos0 - dx / (this.L.size * g.k); if (this.g0.k > 1.02) { const b = this.lineBounds(g.k), y = this.g0.y + dy; g.y = Math.abs(y) > b ? Math.sign(y) * b + rubber(y - Math.sign(y) * b, H) : y; } return; }
    if (this.mode === 'scroll') { if (this.T?.clock) { this.g0.y = g.y - dy; return; } const end = -this.blocks[s.b].more, y = this.g0.y + dy; g.y = y > 0 ? rubber(y, H) : y < end ? end + rubber(y - end, H) : y; }      // not before it has grown
    else if (this.mode === 'nudge') { g.x = rubber(dx, W) * .3; g.y = rubber(dy, H) * .3; }
    else if (this.mode === 'pan') { const b = this.bounds(s), soft = (v, a, z, n) => v < a ? a + rubber(v - a, n) : v > z ? z + rubber(v - z, n) : v; g.x = soft(this.g0.x + dx, b.x0, b.x1, W); g.y = soft(this.g0.y + dy, b.y0, b.y1, H); }
    else if (this.mode === 'page') { const end = this.lastOf(s), v = this.page0 - dx / this.step; s.page = v < 0 ? rubber(v * W, W) / W : v > end ? end + rubber((v - end) * W, W) / W : v; }
    else if (this.mode === 'roll') { const end = this.lastOf(s), v = this.pos0 - dx / this.pitch; s.pos = v < 0 ? rubber(v * 40, 200) / 40 : v > end ? end + rubber((v - end) * 40, 200) / 40 : v; this.on.scrub?.(); }
    else if (this.mode === 'pull') { const up = dy < 0 && s.lv !== 'pic', y = up ? rubber(dy, H) * .3 : dy; g.x = up ? 0 : dx * .9; g.y = y; const far = clamp(Math.abs(y) / (H * .42), 0, 1); g.k = up ? 1 : 1 - .34 * far; s.peek = up ? 0 : smooth(far * 1.5); }
  }
  // Let go of a drag. vx, vy: pixels a millisecond.
  let(mode, vx, vy, real) {
    const s = this.S, g = s.g;
    if (mode === 'fold') { this.unfold(performance.now(), !real); return; }
    if (mode === 'walk') { if (real && !calm.matches) s.vel = -vx / (this.L.size * g.k); return; }
    if (mode === 'scroll') { if (real && !calm.matches && Math.abs(vy) > .08 && !this.T?.clock) this.fling = { x: 0, y: vy, long: 480 }; }
    else if (mode === 'pan') { if (real && !calm.matches && Math.hypot(vx, vy) > .08) this.fling = { x: vx, y: vy }; }
    else if (mode === 'page') { const key = s.lv === 'pic' ? 'd' : 'b', far = s.page - s[key], aim = far - vx * 190 / this.step, n = real && (Math.abs(aim) > .5 || Math.abs(far) > .2 && far * vx <= .02) ? Math.sign(aim) : 0; this.turn(n, -vx / this.step); }
    else if (mode === 'roll') { const end = this.lastOf(s), v = calm.matches ? 0 : -vx / this.pitch; this.tau = Math.abs(v) > .004 ? 620 : 130; this.end = clamp(Math.round(s.pos + (Math.abs(v) > .004 ? v * 1.35 * this.tau : 0)), 0, end); if (this.end === s.pos) { this.end = null; this.settleDay(); } }
    else if (mode === 'pull') { const dy = g.y, go = s.lv === 'pic' ? Math.abs(dy) > this.H * .13 && dy * vy >= -.05 || Math.abs(vy) > .55 && dy * vy > 0 : dy > this.H * .13 && vy > -.2 || vy > .55; g.yv = vy; g.xv = vx; if (go && real) this.back(); }
    else if (mode === 'nudge') { g.xv = vx * .2; g.yv = vy * .2; }
  }
  // Two fingers: the point between them stays between them.
  pinchFrom() { const [m, n] = [...this.pointers.values()], s = this.S; this.mode = 'pinch'; this.fling = null; this.pull2 = null; if (this.T && this.T.t > .7) this.T = null; if (s.page != null) s.page = s.lv === 'pic' ? s.d : s.b; this.z0 = { ...s.g, pos: s.pos, d: Math.hypot(m.x - n.x, m.y - n.y), mx: (m.x + n.x) / 2, my: (m.y + n.y) / 2 }; }
  zoomAt(k, x, y, z) {
    if (this.folding) return this.fold((.97 - k) / .6);
    if (this.S.lv === 'line') {
      const s = this.S, w = this.L.size, most = this.L.most; if (k < .97 && s.g.k < 1.1) { if (calm.matches) { if (k < .8) { this.mode = 'spent'; this.back(); } return; } return this.fold((.97 - k) / .6); }
      k = clamp(k, .97, most * 1.15); s.pos = (z.mx - this.W / 2) / (w * z.k) + z.pos - (x - this.W / 2) / (w * k); s.g.y = y - this.C.y - (z.my - this.C.y - z.y) / z.k * k; s.g.k = k; s.near = null; return;
    }
    const s = this.S, g = s.g, most = s.lv === 'wall' ? 2.6 : s.lv === 'day' ? 1 : this.most(s); if (k > most) k = most * (1 + (1 - 1 / ((k / most - 1) * .55 + 1)) * .6); if (s.lv === 'wall' && k < 1) k = 1 - (1 - 1 / ((1 / k - 1) * .5 + 1)) * .3; k = Math.max(.22, k);
    const qx = (z.mx - this.C.x - z.x) / z.k, qy = (z.my - this.C.y - z.y) / z.k; g.k = k; g.x = x - this.C.x - qx * k; g.y = y - this.C.y - qy * k; g.kv = g.xv = g.yv = 0; s.peek = s.lv === 'wall' ? 0 : smooth((1 - k) / .42); this.spot = { x, y };
  }
  // Fingers off, or the wheel at rest: in, out, or back to rest.
  release(wheel, now = performance.now()) {
    if (this.folding) { this.wheeling = false; return this.unfold(now); } if (this.S.lv === 'line') { this.wheeling = false; return; }
    const s = this.S, g = s.g, p = this.spot || this.C, rate = this.pull2 && now - this.pull2.t > 12 ? (g.k - this.pull2.k) / (now - this.pull2.t) : 0; this.wheeling = false;
    if (s.lv === 'wall') { if (g.k > (wheel ? 1.08 : 1.16) && rate > -.002) { const c = this.cam(g), b = this.fieldAt((p.x - c.x) / c.k, (p.y - c.y) / c.k, 60); if (b) this.goIn(b, p.x, p.y); } return; }
    if (g.k < (wheel ? .93 : .84) && rate < .0015 || rate < -.0022 && g.k < .97) return this.back();
    if (s.lv === 'field' && g.k > 1.3) { const b = this.blocks[s.b], i = this.hit(b, p.x, p.y, 30), o = (b.o + i) * 5; if (i >= 0 && this.D[o + 2] > this.fit(b, i).w * .72) this.enter(b, i); }
  }
  wheel(e, p) {
    const now = e.timeStamp, rest = now - (this.wheelAt ?? -1e4) > 160, u = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1; let dx = e.deltaX * u, dy = e.deltaY * u; if (e.shiftKey && !dx) { dx = dy; dy = 0; } this.wheelAt = now; if (rest && now > (this.deafTo || 0)) { this.deaf = false; this.axis = ''; }
    if (this.deaf || this.pointers.size) return;                      // what is left of a push that has already led somewhere
    const s = this.S; this.drop(); this.fling = null; this.axis ||= !e.ctrlKey && Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y'; const later = (f, ms) => { clearTimeout(this.wheelTimer); this.wheelTimer = setTimeout(f, ms); }; later(() => { this.wheeling = false; this.ask(); }, 150);
    if (s.lv === 'line' || this.folding) {
      this.wheeling = true; if (this.T && !this.folding) { if (this.T.t < .75) return; this.T = null; }
      if (e.ctrlKey) { const f = Math.exp(-clamp(dy, -160, 160) * .011), g = s.g, k = this.pinchK = (this.folding ? this.pinchK : g.k) * f; this.zoomAt(k, p.x, p.y, { ...g, pos: s.pos, mx: p.x, my: p.y }); if (this.folding?.t > .55) { this.shut(); this.release(true); return; } later(() => { this.release(true); this.ask(); }, 150); return this.ask(); }
      if (this.folding) return; s.vel = 0; s.end = null; s.pos += clamp(this.axis === 'x' ? dx : dy, -300, 300) / (this.L.size * s.g.k); later(() => { this.wheeling = false; this.ask(); }, 90); return this.ask();
    }
    if (s.lv === 'day' && !e.ctrlKey) { const end = this.lastOf(s), d = this.axis === 'x' ? dx : dy; this.end = null; this.mode = 'roll'; s.pos = clamp(s.pos + clamp(d, -240, 240) / this.pitch * (Math.abs(d) >= 100 && e.deltaX === 0 ? .6 : .8), 0, end); this.on.scrub?.(); later(() => { this.mode = ''; this.end = Math.round(s.pos); this.tau = 110; this.ask(); }, 90); return this.ask(); }
    if (s.g.k > 1.02 && !e.ctrlKey && this.axis === 'x') { this.wheeling = true; const b = this.bounds(s); s.g.x = clamp(s.g.x - dx, b.x0, b.x1); s.g.y = clamp(s.g.y - dy, b.y0, b.y1); later(() => { this.wheeling = false; this.ask(); }, 120); return this.ask(); }
    if (this.axis === 'x') {
      if (s.lv !== 'pic' && s.lv !== 'field') return; const key = s.lv === 'pic' ? 'd' : 'b'; this.wheeling = true; const end = this.lastOf(s); s.page = clamp(s.page + dx / Math.min(this.W, 1100) * .9, Math.max(-.12, s[key] - 1), Math.min(end + .12, s[key] + 1));
      const far = s.page - s[key]; if (Math.abs(far) > .3) { this.wheeling = false; this.shut(); this.turn(Math.sign(far), Math.sign(far) * .0022); return; }
      later(() => { this.wheeling = false; this.turn(0); }, 130); return this.ask();
    }
    if (this.long(s) && !e.ctrlKey && s.g.k < 1.02) { if (this.T?.clock) return; s.to = clamp((s.to ?? s.g.y) - clamp(dy, -400, 400), -this.blocks[s.b].more, 0); if (calm.matches) { s.g.y = s.to; s.to = null; } return this.ask(); }
    const g = s.g; if (!this.wheeling || !this.zw) this.zw = null; this.wheeling = true; const z = { ...g, mx: p.x, my: p.y }; this.pull2 = null; if (this.T) { if (this.T.t < .75) return; this.T = null; }
    this.zoomAt(g.k * Math.exp(-clamp(dy, -160, 160) * (e.ctrlKey ? .011 : .0021)), p.x, p.y, z); this.stir();
    if (s.lv === 'wall' ? g.k > 1.42 : g.k < .74) { this.shut(); this.release(true); return; }
    later(() => { this.release(true); this.ask(); }, 150); this.ask();
  }
  // One push of the wheel leads one step on. What is left of it is not listened to.
  shut(ms = 700) { this.deaf = true; this.wheelAt = performance.now(); this.deafTo = this.wheelAt + ms; }
  // With a mouse: a small picture is held up beside the pointer.
  hover(p) {
    const s = this.S, c = this.canvas; this.stir(); if (this.T) return; let cursor = 'default';
    if (s.lv === 'wall') cursor = this.fieldAt(p.x, p.y) ? 'pointer' : 'default';
    else if (s.lv === 'field') { const b = this.blocks[s.b], i = this.hit(b, p.x, p.y, b.kind === 'single' ? 0 : b.gap); cursor = i >= 0 ? 'pointer' : 'default'; if (i >= 0 && this.D[(b.o + i) * 5 + 2] < 90) { this.look(p, 'mouse'); } else this.drop(); }
    else if (s.lv === 'pic') { const b = this.blocks[s.b]; cursor = this.hit(b, p.x, p.y) >= 0 ? s.g.k > 1.02 ? 'grab' : this.most(s) > 1.15 ? 'zoom-in' : 'default' : 'default'; }
    else if (s.lv === 'line') cursor = this.hit(this.blocks[s.b], p.x, p.y) >= 0 ? 'grab' : 'default';
    else if (s.lv === 'day') cursor = p.y > this.lines[this.blocks[s.b].slug].y - 12 ? 'grab' : 'default';
    if (c.style.cursor !== cursor) c.style.cursor = cursor;
  }
  look(p, type) {
    const s = this.S, b = s.lv === 'wall' ? this.fieldAt(p.x, p.y, type === 'mouse' ? 0 : 14) || this.lift?.b : this.blocks[s.b]; if (!b) return; const i = this.hit(b, p.x, p.y, type === 'mouse' ? b.gap : 60);
    if (i < 0) { if (type === 'mouse') this.drop(); return; } const l = this.lift; if (l && l.on && l.b === b) { if (l.i !== i) { l.i = i; l.since = performance.now(); } l.x = p.x; l.y = p.y; } else this.lift = { b, i, x: p.x, y: p.y, type, t: 0, on: true, since: performance.now() }; clearTimeout(this.sharp); this.sharp = setTimeout(() => this.ask(), 190); this.ask();
  }
  tap(x, y, type) {
    const s = this.S, mouse = type === 'mouse', now = performance.now(), twice = this.tapped && now - this.tapped.t < 300 && Math.hypot(x - this.tapped.x, y - this.tapped.y) < 36; this.tapped = twice ? null : { x, y, t: now, s };
    if (s.lv === 'wall') { const c = this.cam(s.g), b = this.fieldAt((x - c.x) / c.k, (y - c.y) / c.k, mouse ? 4 : 12); if (b) this.goIn(b, x, y); return; }
    if (this.T && this.T.t < .55) return;
    if (s.lv === 'line') {                                            // a picture at the side comes to the middle; the one in the middle comes closer, and goes back
      if (this.walking) return; const i = this.hit(this.blocks[s.b], x, y); if (i < 0) return void (mouse && this.leave()); const w = this.L.size * s.g.k, d = (x - this.W / 2) / w;
      if (s.g.k > 1.02) { if (mouse || twice) this.aim(still()); } else if (Math.round(s.pos + d) !== Math.round(s.pos)) { s.end = Math.round(s.pos + d); if (calm.matches) { s.pos = s.end; s.end = null; } } else if (mouse || twice) { s.end = Math.round(s.pos); this.aim({ k: this.L.most, x: 0, y: 0 }); }
      return this.ask();
    }
    if (s.lv === 'field' && this.stopped) return;                      // the finger only stopped the scrolling
    if (s.lv === 'field') { const b = this.blocks[s.b], i = this.hit(b, x, y, mouse ? Math.max(b.gap, 3) : 26); if (i >= 0) this.enter(b, i); else if (mouse) this.leave(); return; }
    if (this.caught) return;
    if (s.lv === 'day') { const b = this.blocks[s.b], l = this.lines[b.slug]; if (y > l.y - 14 && y < l.y + l.h + 14) { let d = (x - this.W / 2) / l.pitch; d = Math.abs(d) < .8 ? 0 : d - Math.sign(d) * (l.w * (l.big - 1) / 2 + l.air) / l.pitch; if (Math.round(d)) { this.on.scrub?.(); this.glide(Math.round(s.pos + d)); } } else if (this.hit(b, x, y) >= 0) this.on.beat?.(); else if (mouse) this.leave(); return; }
    const on = this.hit(this.blocks[s.b], x, y) >= 0;
    if (mouse) { if (!on) return void this.leave(); return void this.magnify(x, y); }
    if (twice) { clearTimeout(this.tapTimer); return void this.magnify(x, y); } this.tapTimer = setTimeout(() => { if (this.S !== s) return; s.g.k > 1.02 ? this.aim(still()) : this.on.chrome?.(); }, 260);
  }
  // Closer to one point of the picture, or back to the whole of it.
  magnify(x, y) {
    const s = this.S, g = s.g, most = this.most(s); if (s.lv !== 'pic') return; if (g.k > 1.02) { this.aim(still()); return; } if (most < 1.15) return;
    const k = Math.min(most, 2.6), old = { ...g }; this.zoomAt(k, x, y, { ...g, mx: x, my: y }); const b = this.bounds(s), to = { k, x: clamp(g.x, b.x0, b.x1), y: clamp(g.y, b.y0, b.y1) }; Object.assign(g, old); this.aim(to);
  }
  // A short flight of the camera inside one state.
  aim(to) { const s = this.S; if (s.lv === 'line') { s.near = to.k; if (calm.matches) { s.g.k = to.k; s.g.y = 0; } return this.ask(); } if (calm.matches) { Object.assign(s.g, to); return this.ask(); } const A = copy(s); this.T = { A, t: 0, tv: 0, r: to.k / A.g.k, was: A, w: 11, lead: -1 }; this.S = { ...s, g: to, peek: 0 }; this.on.go?.(this.S); this.ask(); }
  zoomBy(f) { const s = this.S; if (s.lv === 'wall') { if (f > 1) { this.open('field', this.mark?.b || this.blocks[0]); } return; } if (s.lv === 'line') { const k = (s.near ?? s.g.k) * f; return void (k < .99 ? this.back() : this.aim({ k: Math.min(k, this.L.most) })); } if (s.lv === 'day') return void (f < 1 && this.back()); const k = s.g.k * f; if (k < .99 && s.g.k < 1.02) return void this.back(); const old = { ...s.g }; this.zoomAt(clamp(k, 1, this.most(s)), this.C.x, this.C.y, { ...old, mx: this.C.x, my: this.C.y }); const b = this.bounds(s), g = s.g, to = g.k <= 1.01 ? { ...this.whole({ ...s, g: old }) } : { k: g.k, x: clamp(g.x, b.x0, b.x1), y: clamp(g.y, b.y0, b.y1) }; Object.assign(s.g, old); this.aim(to); }

  // ---------- keys (main.js listens for them) ----------
  key(k) {
    if (this.on.key?.(k)) return true; const s = this.S, side = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (k === '+' || k === '=') { this.zoomBy(1.6); return true; } if (k === '-' || k === '_') { this.zoomBy(1 / 1.6); return true; }
    if (s.lv === 'line') { if (side) return this.turn(side[0] || side[1] * 10); return false; }      // up and down: one flight
    if (s.lv === 'day' && side) { this.on.scrub?.(); this.turn(side[0] || side[1] * 30); return true; }
    if (s.lv === 'pic') { if (side && s.g.k > 1.02) { const to = { k: s.g.k, x: s.g.x - side[0] * this.W * .22, y: s.g.y - side[1] * this.H * .22 }, b = this.bounds(s); this.aim({ k: to.k, x: clamp(to.x, b.x0, b.x1), y: clamp(to.y, b.y0, b.y1) }); return true; } if (side?.[0]) return this.turn(side[0]); if (side?.[1]) return true; if (k === ' ' || k === 'Enter') { this.on.chrome?.(); return true; } return false; }
    if (side) { this.markNext(side); return true; }
    if (k === 'Enter' || k === ' ') { const m = this.mark; if (!m) { this.markNext([0, 0]); return true; } s.lv === 'wall' ? this.open('field', m.b) : this.enter(m.b, m.i); return true; }
    return false;
  }
  // The arrow keys walk a ring over the fields, or over the pictures of the open gallery.
  markNext([dx, dy]) {
    const s = this.S, list = s.lv === 'wall' ? this.blocks.map(b => ({ b, r: b.field })) : this.blocks[s.b].seq.map(i => { const b = this.blocks[s.b], c = this.cam({ ...s.g, y: s.to ?? s.g.y }), [x, y, w, h] = b.inn.subarray(i * 4, i * 4 + 4); return { b, i, r: { x: x * c.k + c.x, y: y * c.k + c.y, w: w * c.k, h: h * c.k } }; }), mid = r => [r.x + r.w / 2, r.y + r.h / 2], now = this.mark && list.find(m => m.b === this.mark.b && m.i === this.mark.i);
    let best = now || list[0]; if (now && (dx || dy)) { const [x, y] = mid(now.r); let d = Infinity; for (const m of list) { const [a, c] = mid(m.r), along = (a - x) * dx + (c - y) * dy, side = Math.abs((a - x) * dy) + Math.abs((c - y) * dx); if (m !== now && along > 1 && along + side * 2.4 < d) { d = along + side * 2.4; best = m; } } }
    if (this.long(s) && s.g.k < 1.02) { const from = s.to ?? s.g.y, to = this.showing(from, best.b, best.i).y; best.r.y += to - from; if (calm.matches) s.g.y = to; else s.to = to; }      // it comes into view
    this.mark = { b: best.b, i: best.i }; this.on.ring?.(best.r, best); this.ask();
  }
}
