// Addresses, the words round the pictures, the menu, and the moves between the wall and the ordinary pages.
import { daily } from './data.js';
import { Wall, FONT } from './wall.js';
import { Time } from './time.js';
import { isDaily, starred, clock, dayLabel, dayAddress, gridOf, findDay } from './days.js';
import { stats, seed, want, pump, tick } from './tiles.js';
import { span, renderPage, seriesName, seriesCount, facts } from './pages.js';
import { Index } from './index-view.js';
import { ORDER, MAX, SHARED, itemsOf } from './layout.js';
import { TONES } from './hang.js';
import { DUSK, LOOKS, look, become, halt } from './dusk.js';
import { STAIRS, stairs } from './stairs.js';
import { TREES } from './trees.js';
import { key as short } from './where.js';
import { here, url, nameOfLink, realLinks, onMove, add, change, settle, canonical } from './address.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
const num = n => n.toLocaleString('en-US'), phone = () => innerWidth < 760;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const link = (href, text, cls) => { const a = el('a', cls, text); a.href = url(href); return a; };
const views = { opening: $('.view-opening'), wall: $('.view-wall'), page: $('.view-page'), index: $('.view-index'), about: $('.view-about') };

// ---------- addresses: #opening, #wall, #ten-years-grid, #kobe, #kobe-3, #ten-years, #ten-years-2019-06-14, #check-ins-2014-06-30b, #page-kobe, #index, #about ----------
const GRID = gridOf('ten-years');              // the 10 Years gallery, all of it; #ten-years is the day by day view
const ALIAS = { 'current-work': 'still-lifes', '10-years': 'ten-years' };
// Blueberreyes had a series of its own once. Its old addresses, page included, lead to the picture where it hangs now.
const MOVED = /^(page-)?(blueberreyes|home)(-.*)?$/;
function parse(hash) {
  let h = hash.replace(/^#/, '').toLowerCase();
  if (!h || h === 'opening') return { view: 'opening' };
  if (h === 'index' || h === 'about') return { view: h };
  if (MOVED.test(h)) h = 'still-lifes-1';
  const page = h.startsWith('page-'); if (page) h = h.slice(5);
  for (const a in ALIAS) if (h === a || h.startsWith(a + '-')) h = ALIAS[a] + h.slice(a.length);
  const slug = ORDER.find(s => h === s || h.startsWith(s + '-'));
  if (!slug) return { view: 'wall', lv: 'wall' };
  if (page) return { view: 'page', slug };
  const rest = h.slice(slug.length + 1);
  if (isDaily(slug)) {
    if ('#' + h === gridOf(slug)) return { view: 'wall', lv: 'field', slug };
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})-?([a-z]?)$/.exec(rest), d = m ? [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].join('-') : '';
    return { view: 'wall', lv: 'day', slug, asked: d, i: d ? findDay(daily[slug], d, m[4]) : -1 };
  }
  const i = parseInt(rest, 10) - 1; if (slug === STAIRS) return { view: 'wall', lv: 'line', slug, i: i >= 0 && i < stairs.count ? i : undefined };
  return i >= 0 && i < seriesCount(slug) ? { view: 'wall', lv: 'pic', slug, i } : { view: 'wall', lv: 'field', slug };
}
const slugOf = s => ORDER[s.b], home = slug => isDaily(slug) ? gridOf(slug) : '#' + slug;
const indexOf = s => s.lv === 'day' ? time.i : wall.blocks[s.b].seq[s.d];
const address = s => s.rect ? '#opening' : s.lv === 'wall' ? '#wall' : s.lv === 'field' || s.lv === 'line' ? home(slugOf(s)) : s.lv === 'day' ? dayAddress(daily[slugOf(s)], Math.round(s.pos)) : `#${slugOf(s)}-${indexOf(s) + 1}`;

// The browser's own history, kept in step. Closing a picture goes back in it when that is where you came from, so Back never loops.
settle();
const trail = [here() || '#opening']; let pending = false, after = null, mine = '';
function push(h) { if (pending) { after = () => push(h); return; } if (here() === h) return; trail.push(h); mine = h; add(h); ways(); }
function swap(h) { if (pending) { after = () => swap(h); return; } if (here() === h) return; trail[trail.length - 1] = h; mine = h; change(h); }
function up(h) { if (trail.length > 1 && trail[trail.length - 2] === h) { trail.pop(); pending = true; setTimeout(() => { if (pending) { pending = false; after = null; route(); } }, 700); history.back(); ways(); } else push(h); }
onMove(() => {
  const h = here(); if (pending) { pending = false; const f = after; after = null; if (f) return f(); if (h === address(wall.S) || view !== 'wall') return; }
  if (mine === h) { mine = ''; if (view === 'wall' && !clicked) return; }      // the wall wrote this itself, and may be on its way to the next picture by now
  else if (h === trail[trail.length - 2]) trail.pop(); else if (h !== trail[trail.length - 1]) trail.push(h);      // two quick steps: the second one told late
  route();
});
function go(h) { if (here() === h) route(); else { trail.push(h); mine = h; clicked = true; add(h); } }
// A picture or a day that was opened on an ordinary page: which page. Close and Escape lead back there, as Back does, however many pictures further you are by now.
function cameFrom(s = wall.S) {
  const from = trail.length > 1 ? trail[trail.length - 2] : '', open = s.lv === 'day' || s.lv === 'pic' && !s.rect || s.lv === 'line' && parse(trail[trail.length - 1]).i != null;
  return open && from && /^(page|index|about)$/.test(parse(from).view) ? from : '';
}
let left = 0; const leave = () => { if (!cameFrom()) return false; if (performance.now() - left > 700) { left = performance.now(); time.pause(); clearTimeout(dayTimer); history.back(); } return true; };

// ---------- the wall ----------
const dock = $('.dock'), strip = $('.strip'), ring = $('.ring'), factsLine = $('.facts-line'); let been = false, view = '', clicked = false;
views.wall.hidden = false;
const pictureName = (b, i) => b.day ? dayLabel(b.day, i) : b.kind === 'stairs' ? '' : b.kind === 'portraits' || b.kind === 'grove' ? `${i + 1} of ${b.count}` : b.items[i].title;
// How wide the longest date of a series gets, in parts of the size of its letters. The digits are all equally wide.
const probe = el('canvas').getContext('2d'), longest = {};
function dateWidth(s) {
  if (longest[s.slug]) return longest[s.slug]; const seen = new Set(s.dates.map((d, i) => [starred(s, i), clock(s, i)].join('|').replace(/\d/g, '0'))), wide = (w, t) => { probe.font = `${w} 100px ${FONT}`; return probe.measureText(t).width / 100; };
  return longest[s.slug] = Math.max(...[...seen].map(t => { const [d, h] = t.split('|'); return wide(500, d) - .038 * d.length + (h ? .16 + .5 * wide(400, h) : 0); }));
}
// The date of the day in hand stands beside the picture when there is room for it, and above it when there is not. It is never cut off.
const heads = {}; let headed = '';
function placeHead(slug = headed) { headed = slug; const h = heads[slug]; if (!h) return; for (const k in h.at) views.wall.style.setProperty('--' + k, h.at[k] + 'px'); root.classList.toggle('narrow', h.above); }
// The room each state leaves for the words round it.
function rooms(W, H, small) {
  const top = W < 760 ? 52 : 64, edge = W < 760 ? 16 : 28, low = H < 480, size = low ? 21 : small ? 27 : 38, head = { x: edge, y: top + size * (low ? 1.05 : small ? 1.3 : 1.24), size, room: W - edge * 2 };
  root.style.setProperty('--headline', head.y + 'px');
  const lines = {}, letters = low || W < 360 ? 28 : small ? 34 : 44; for (const s of Object.values(daily)) {
    const rail = 58, acts = low ? 42 : 52, tw = low ? 21 : small ? 30 : 42, th = tw * s.shape, big = small ? 1.32 : 1.36, stripY = H - acts - rail - (low ? 4 : small ? 12 : 18) - th * (1 + (big - 1) / 2), up = low ? 10 : small ? 14 : 40, need = dateWidth(s);
    const plan = above => {
      const dateRoom = above ? small ? 84 : 96 : 0, top = above || low ? up : 20, free = stripY - (small ? 16 : 26) - top - dateRoom - (big - 1) * th / 2, w = Math.min(Math.max(90, free) / s.shape, (!small && s.held || s.pixels) * MAX, W - 2 * edge), h = w * s.shape, y = top + dateRoom + Math.max(0, free - h) * .5;
      const x = W / 2 + w / 2 + (small ? 20 : 44), room = above ? W - 2 * edge : W - x - edge; return { above, w, h, y, room, at: { 'hand-b': H - y - h, 'hand-x': x, 'date-t': top + Math.max(0, free - h) * .3, 'date-size': Math.min(letters, room / need) } };
    };
    let p = plan(!low && (small || W < 900)); if (!low && p.at['date-size'] < 24) p = plan(true); heads[s.slug] = p;
    lines[s.slug] = { hero: { x: Math.round(W / 2 - p.w / 2), y: Math.round(p.y), w: p.w, h: p.h }, w: tw, h: th, pitch: tw + (small ? 3 : 4), y: stripY, big, air: small ? 4 : 6 };
  }
  root.classList.toggle('low', low); placeHead();
  return {
    head, lines,
    wall: { t: top + (small ? 2 : 4), b: low ? 34 : small ? 58 : 56, l: edge, r: edge, spare: low ? 22 : small ? 40 : 28 },
    field: { t: head.y + (low ? 8 : small ? 30 : 38), b: low ? 44 : small ? 66 : 74, l: edge, r: edge },
    pic: low ? { t: 8, b: 56, l: 8, r: 8 } : small ? { t: 12, b: 148, l: 0, r: 0 } : { t: 28, b: 120, l: 28, r: 28 },      // under it the caption, and under that the row of controls
  };
}
const wall = new Wall({
  stage: $('.stage'), canvas: $('.field'), tags: $('.tags'), name: $('.lift-name'),
  on: {
    rooms, name: pictureName, rect: () => openingBox(),
    words: c => { root.classList.toggle('tenth', !!c); if (c) for (const k in c) strip.style.setProperty('--' + k, c[k] + 'px'); },      // under the wall, or in its tenth place
    size: () => { chrome(wall.S); ring.hidden = true; },
    go: (s, on) => { chrome(s, on); if (s.lv !== 'day') time.pause(); },
    moved: (s, how) => {
      if (how === 'day') { time.arrived(Math.round(s.pos)); if (time.playing) return; nameDay(); clearTimeout(dayTimer); dayTimer = setTimeout(() => wall.S === s && view === 'wall' && wall.end == null && swap(address(s)), 260); return; }
      if (view !== 'wall') return; how === 'in' ? push(address(s)) : how === 'back' ? up(address(s)) : swap(address(s));
    },
    day: i => { time.set(i); if (!time.playing) naming ||= setTimeout(nameDay, 160); }, scrub: () => { time.pause(); time.asked = ''; }, beat: () => time.playing ? time.pause() : time.play(),
    leave, touch: () => closeMenu(), stir: () => coarse.matches || awake(), chrome: () => { root.classList.contains('quiet') ? awake() : hush(); },
    ring: r => { ring.hidden = !r; if (r) { ring.style.transform = `translate(${r.x}px, ${r.y}px)`; ring.style.width = r.w + 'px'; ring.style.height = r.h + 'px'; } },
    key: k => { if (k === 'Home' || k === '0') { go('#wall'); return true; } if (k === ' ' && wall.S.lv === 'day') { time.playing ? time.pause() : time.play(); return true; } return false; },
    rest: s => atRest(s), frame: w => { const long = w.long(w.S), y = long && !w.zoomed ? w.S.g.y : 0; const under = long || !!w.T?.A && w.long(w.T.A); if (under !== w.wasLong) { w.wasLong = under; root.classList.toggle('scrolls', under); } if (y !== w.slid) { w.slid = y; factsLine.style.transform = y ? `translateY(${y}px)` : ''; } const u = !!w.T?.clock && !!w.T.A && (w.S.lv === 'wall' ? 1 - w.T.t : w.T.t) > .08; if (u !== w.unrolled) { w.unrolled = u; root.classList.toggle('rolling', u); } const up = !!w.T?.clock && !!w.T.A && w.isGrove(w.S) && w.T.t < .84; if (up !== w.up) { w.up = up; root.classList.toggle('growing', up); } const c = !!w.cardAt && w.cardAt.y < 48; if (c !== w.under) { w.under = c; root.classList.toggle('lifting', c); } const f = !!w.cardAt && w.cardAt.y < w.head.y + 24; if (f !== w.onFacts) { w.onFacts = f; root.classList.toggle('on-facts', f); } const q = w.ringed && w.near > .06 && w.near < .84; if (q !== w.cleared) { w.cleared = q; root.classList.toggle('ringed', q); } const z = (w.S.lv === 'field' || w.S.lv === 'line') && w.S.g.k > 1.03, near = w.S.lv === 'pic' && (w.S.g.k > 1.02 || w.S.peek > .1); if (z !== w.zoomed) { w.zoomed = z; root.classList.toggle('zoomed', z); } if (near !== w.closeup) { w.closeup = near; root.classList.toggle('closeup', near); } },
  },
});
let dayTimer = 0, naming = 0;
// The tab says which day it is: a few times a second while you go through them by hand, and not at all while they play.
function nameDay() { clearTimeout(naming); naming = 0; const s = wall.S; if (s.lv === 'day' && !time.playing) titled(dayTitle(s)); }
const dayTitle = s => { const b = wall.blocks[s.b]; return `${dayLabel(b.day, Math.max(0, Math.min(b.count - 1, Math.round(s.pos))))}, ${b.name}, Gregory Diamond`; };
const time = new Time(views.wall, wall);

// While you look, the controls go. They come back when the pointer moves, on a tap, and for the keyboard.
let idle = 0;
function hush() { if (wall.S.lv === 'pic' && !dock.contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)) root.classList.add('quiet'); }
function awake(ms = 2800) { root.classList.remove('quiet'); clearTimeout(idle); if (wall.S.lv === 'pic') idle = setTimeout(hush, ms); }
dock.addEventListener('focusin', () => awake(8000));

// ---------- the words round the pictures ----------
const caption = $('.cap'), title = $('.cap-title'), lines = $('.cap-lines'), count = $('.count'), close = $('.close'), prev = $('.prev'), next = $('.next-one'), more = $('.more'), how = $('.how'); let shown = '', told = false;
prev.addEventListener('click', () => { wall.turn(-1); awake(); }); next.addEventListener('click', () => { wall.turn(1); awake(); });
const dayClose = $('.day-close'); for (const a of [close, dayClose]) a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); if (leave()) return; wall.back(); $('.field').focus({ preventScroll: true }); });
// What the way out is called, and where it leads.
function ways() {
  const s = wall.S; if (s.b == null || s.rect) return; const from = cameFrom(s), out = s.lv === 'field' || s.lv === 'line' && !from;
  close.textContent = out ? 'Whole wall' : 'Close'; close.href = url(from || (out ? '#wall' : home(slugOf(s)))); dayClose.href = url(from || home(slugOf(s)));
}
// The one heading of the wall, for those who listen: how many pictures, or the name of the gallery that is open.
const heading = $('h1', views.wall), all = `${num(ORDER.reduce((n, s) => n + seriesCount(s), 0) - Object.keys(SHARED.pairs).length)} pictures`;
heading.textContent = all; { const n = $('.strip-count'); if (n) n.textContent = all; } $('.field').setAttribute('aria-label', `Wall of ${all} in ${ORDER.length} series`); $('.opener .sr').textContent = `, the grid of ${num(seriesCount('ten-years'))} pictures`;
const titled = t => { if (view === 'wall') document.title = t; };
function chrome(s, on) {
  const lv = s.rect ? 'open' : s.lv, b = s.b == null ? null : wall.blocks[s.b], i = lv === 'pic' ? b.seq[s.d] : -1, key = lv + (b?.slug || '') + i, was = root.dataset.lv; ring.hidden = true; wall.mark = null;
  root.dataset.lv = lv; if (lv === 'pic' ? !on : true) awake(told ? 2800 : 5200); if (shown === key) return; shown = key;
  const dark = lv === 'pic' && parseInt((typeof TONES[b.slug] === 'string' ? TONES[b.slug] : TONES[b.slug][i]).slice(1, 3), 16) < 60; root.classList.toggle('dark', dark);
  if (lv !== 'open') { const h = b ? b.name : all; if (heading.textContent !== h) heading.textContent = h; ways(); }
  if (lv === 'wall') {
    $('.strip-hint p').textContent = coarse.matches ? 'Tap to go in. Pull down to come back.' : 'Click a series to go in. Escape brings you back.';
    titled('Gregory Diamond Photography'); return;
  }
  if (lv === 'open') return; been = been || !(lv === 'field' && b.slug === 'ten-years' && was === 'open');
  const name = b.name;
  if (lv === 'field') { more.replaceChildren(...(b.day ? [link('#' + b.slug, 'Step through the days')] : []), link('#page-' + b.slug, 'Series page')); titled(`${name}, Gregory Diamond`); factsLine.textContent = facts(b.slug)[1] || ''; }
  if (lv === 'line') { prev.disabled = next.disabled = false; more.replaceChildren(link('#page-' + b.slug, 'Series page')); titled(`${name}, Gregory Diamond`); factsLine.textContent = facts(b.slug)[1]; }
  if (lv === 'day') { time.use(b.slug); placeHead(b.slug); titled(dayTitle(s)); time.set(Math.round(s.pos)); }
  if (lv !== 'pic') return;
  const it = b.items?.[i], write = () => { title.textContent = it ? it.title : ''; lines.replaceChildren(...(it ? it.lines : []).map(t => el('li', '', t))); $('.cap-alt').textContent = it ? it.alt : `${name}: a person holding a camera to one eye`; caption.classList.remove('gone'); };
  clearTimeout(writing); if (on || was === 'pic') { caption.classList.add('gone'); writing = setTimeout(write, calm.matches ? 0 : 150); } else write();
  count.textContent = `${num(s.d + 1)} of ${num(b.count)}`; prev.disabled = !s.d; next.disabled = s.d === b.count - 1;
  if (on) told = true; how.hidden = told || !coarse.matches; how.textContent = 'Swipe to go on. Pull down to come back.'; root.classList.toggle('hinted', !how.hidden);      // said once, and only to fingers
  titled(`${it?.title || `${name}, ${i + 1} of ${b.count}`}, Gregory Diamond`);
}
let writing = 0;
const tint = $('meta[name=theme-color]');
function atRest(s) {
  if (view === 'wall') { const c = `rgb(${wall.bg.slice(0, 3).map(Math.round).join(', ')})`; root.style.setProperty('--ground', c); tint.content = c; }
  if (s.rect && view === 'opening' && !hand) uncover();
  if (view === 'wall' && s.lv === 'pic' && !told && coarse.matches) setTimeout(() => { if (wall.S.lv === 'pic') { told = true; how.classList.add('gone'); setTimeout(() => root.classList.remove('hinted'), 500); } }, 4000);
}

// ---------- views ----------
let last = null, index = null, first = true, entry = null; const kept = new Map();
function show(name, r) {
  if (view && view !== 'wall' && last != null) kept.set(last, { y: scrollY, focus: document.activeElement?.closest?.('[href], button') });
  const was = view, key = here(); view = name; left = 0; if (name !== 'wall') shown = ''; root.dataset.view = name; const back = !clicked && kept.get(key);
  for (const k in views) if (k !== 'wall') views[k].hidden = k !== name;
  $$('[data-nav]').forEach(a => a.dataset.nav === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const on = name === 'wall' || name === 'opening'; if (!on) { time.pause(); if (was === 'wall') leaveWall(); wall.wake(false); root.classList.remove('dark', 'quiet'); const dusk = name === 'page' && r.slug === DUSK; if (dusk || look()[3]) tint.content = dusk ? `rgb(${LOOKS.dusk.slice(0, 3)})` : '#ffffff'; become(dusk, first || name === 'about'); }
  else { halt(); if (was && was !== 'wall' && was !== 'opening') wall.bg = look()[3] ? look() : LOOKS.day; wall.wake(true); }
  if (name === 'page') { renderPage(r.slug, views.page); realLinks(views.page); document.title = `${seriesName(r.slug)}, Gregory Diamond`; }
  if (name === 'index') { index ||= new Index(views.index); index.start(); document.title = 'Index, Gregory Diamond'; }
  if (name === 'about') document.title = 'About and contact, Gregory Diamond';
  if (!on) {
    scrollTo(0, back ? back.y : 0); if (!first && was !== name && !calm.matches) entry = views[name].animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: was === 'wall' ? 90 : 0, easing: 'ease-out', fill: 'backwards' });
    if (back) { const f = back.focus, again = f && (f.isConnected ? f : f.getAttribute('href') && $(`a[href="${f.getAttribute('href')}"]`, views[name])); again?.focus({ preventScroll: true }); }
    else if (!first) $('h1', views[name])?.focus({ preventScroll: true });
  }
  last = key; clicked = false;
}
// The wall stays behind for a moment and fades.
let fade = null;
function leaveWall() { if (calm.matches) return; views.wall.classList.add('leaving'); fade?.cancel(); fade = views.wall.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }); const end = () => { views.wall.classList.remove('leaving'); fade?.cancel(); fade = null; }; if (fade) fade.onfinish = end; else end(); }

let picked = null;                            // a picture that was clicked on a page or in the index: it travels to the wall
function route() {
  closeMenu(); canonical(); const r = parse(here()), was = view, s = wall.S; settled();
  if (r.view !== 'wall') {
    if (r.view === 'opening') return toOpening(was);
    const from = was === 'wall' && r.view === 'page' && s.lv !== 'wall' && slugOf(s) === r.slug ? lift(r.slug, s.lv === 'pic' ? indexOf(s) : 0) : null; show(r.view, r); if (from) toPage(from); first = false; return;
  }
  if (r.lv === 'day' && r.i < 0) r.i = time.s?.slug === r.slug ? time.i : time.at[r.slug] || 0;
  const goal = wall.state(r.lv, r.slug, r.i); let from = null;
  if (was !== 'wall' && was !== 'opening' && !first) from = picked && picked.slug === r.slug && (r.lv === 'pic' || r.lv === 'day') ? { i: r.i, box: picked.box } : was === 'page' && r.lv === 'field' && views.page.dataset.series === r.slug ? onPage() : { i: null };
  picked = null; const key = clicked; if (was !== 'wall') show('wall', r); clicked = false; if (was === 'opening' && !hand) cover();
  if (r.lv === 'day') { const missed = r.asked && daily[r.slug].dates[r.i] !== r.asked ? r.asked : ''; time.use(r.slug); time.asked = missed; if (wall.S.lv === 'day' && wall.S.b === goal.b && was === 'wall') { if (Math.round(wall.end ?? wall.S.pos) !== r.i) wall.glide(r.i); else time.arrived(r.i); first = false; return; } }
  if (!first && was === 'wall' && wall.same(wall.S, goal)) return;
  if (was === 'wall' && goal.lv === 'pic' && wall.S.lv === 'pic' && wall.S.b === goal.b && Math.abs(goal.d - wall.S.d) === 1) wall.turn(goal.d - wall.S.d); else wall.to(goal, { cut: first, from, slow: was === 'opening' ? .8 : 1 });
  if (r.lv === 'day') time.arrived(r.i); if (!first && key && was !== 'wall') $('.field').focus({ preventScroll: true }); first = false;
}

// ---------- pictures that travel between the wall and a series page ----------
let settled = () => {};
// The picture that is open goes back to its own place on the page; a gallery sends its first one.
function lift(slug, i) { if (calm.matches || !itemsOf(slug)) return null; const r = wall.rectOf(slug, i), n = wall.by[slug].o + i; r.i = i; if (r.a < .9 || r.left + r.width < 0 || r.left > innerWidth || r.top + r.height < 0 || r.top > innerHeight) return null; wall.lifted = n; wall.draw(performance.now()); wall.lifted = -1; return r; }
function toPage(box) {
  const img = $(`.rows img[data-n="${box.i + 1}"]`, views.page), start = () => {
    const to = img?.animate && img.getBoundingClientRect(); if (!to?.width || to.top > innerHeight || to.bottom < 0) return wall.draw(performance.now());      // its place is not in view: it fades with the wall
    img.loading = 'eager'; img.decoding = 'sync'; img.classList.add('arriving');
    // It is there from the first moment, on top of the wall. Everything round it comes up as the whole page would.
    entry?.cancel(); for (let n = img; n !== views.page; n = n.parentNode) for (const o of n.parentNode.children) if (o !== n) o.animate([{ opacity: 0, offset: 0 }], { duration: 420, delay: 90, easing: 'ease-out', fill: 'backwards' });
    const m = img.animate([{ transform: `translate(${box.left - to.left}px, ${box.top - to.top}px) scale(${box.width / to.width})` }, { transform: 'none' }], { duration: 720, easing: 'cubic-bezier(.3, .1, .1, 1)' });
    settled = () => { settled = () => {}; m.cancel(); img.classList.remove('arriving'); }; m.onfinish = () => settled();
  };
  start();
}
// The picture that fills most of the page now, to take back to the wall.
function onPage() {
  let best = null, most = .12; for (const img of $$('.rows img', views.page)) { const b = img.getBoundingClientRect(), v = Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 52)) * b.width / (innerHeight * innerWidth); if (img.complete && img.naturalWidth && v > most) { most = v; best = { i: +img.dataset.n - 1, box: b, img }; } }
  if (best && !calm.matches) seed(short(best.img.getAttribute('src')), best.img); return best || { i: null };
}

// ---------- the opening: one picture, and one way on ----------
const opener = $('.opener'), picture = $('img', views.opening);
for (const id of ['opening', GRID.slice(1)]) document.getElementById(id)?.removeAttribute('id');   // with scripts, a jump to an id would only move the keyboard focus away
function openingBox() { const b = picture.getBoundingClientRect(); if (b.width) return { x: b.left, y: b.top, w: b.width, h: b.height }; const hid = views.opening.hidden; views.opening.hidden = false; const c = picture.getBoundingClientRect(); views.opening.hidden = hid; return { x: c.left, y: c.top, w: c.width, h: c.height }; }
const openState = () => ({ ...wall.state('pic', 'still-lifes', 0), rect: openingBox() });
// cover: the wall takes the picture over exactly where it is on the screen. uncover: the page has it again.
function cover() { root.classList.add('handed'); }
function uncover() { root.classList.remove('handed'); }
function toOpening(was) {
  root.dataset.view = 'opening'; const s = openState(); show('opening', {}); document.title = 'Gregory Diamond Photography'; shown = '';
  if (was === 'wall' && !calm.matches) { cover(); wall.to(s); } else { uncover(); wall.to(s, { cut: true }); }
  first = false; if (document.activeElement !== document.body) opener.focus({ preventScroll: true }); behind(); listen();
}
// While the picture is up, the files for the grid behind it load, so the grid is there the moment it is opened.
async function behind() {
  try { await picture.decode(); } catch { return; }                    // the picture itself comes first
  seed(short(picture.getAttribute('src')), picture); tick(); ['a/ten/small.webp', 'a/ten/medium.webp', 'a/still/far.webp', 'a/portraits/small.webp', 'a/check/small.webp', 'a/still/mid-1.webp'].forEach((u, i) => want(u, i)); pump(); wall.ask();
}
// Push, pull or scroll the picture away: it goes exactly as far as the hand does, and springs on or back when you let go.
let hand = null;
function take() { if (hand) return; hand = { t: 0 }; cover(); wall.to(wall.state('field', 'ten-years'), { hand: true }); }
function follow(t) { if (hand) { hand.t = t; wall.lead(t); } }
function letGo(v = 0) {
  if (!hand) return; const on = hand.t > .16 || v > .0011; wall.unhand(on ? v : 0); hand = null;
  if (on) { show('wall', {}); push(GRID); wall.shut(1100); } else { const s = openState(); wall.to(s); root.dataset.lv = 'open'; }
}
let from = null;
views.opening.addEventListener('pointerdown', e => { if (e.isPrimary && !hand) from = { x: e.clientX, y: e.clientY, id: e.pointerId, mouse: e.pointerType === 'mouse' }; });
addEventListener('pointermove', e => {
  if (!from || e.pointerId !== from.id) return; const d = Math.hypot(e.clientX - from.x, e.clientY - from.y), now = e.timeStamp; if (!hand && d < 9) return;
  if (!hand) { if (calm.matches) { from = null; return go(GRID); } take(); from.d0 = d; from.log = []; dragged = true; } const t = Math.max(0, d - from.d0) / (Math.max(innerWidth, innerHeight) * .62); follow(t); from.log.push([now, t]); while (from.log.length > 2 && now - from.log[0][0] > 90) from.log.shift();
}, { passive: true });
let dragged = false;
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (!from || e.pointerId !== from.id) return; const l = from.log; from = null; if (hand && l?.length) { const a = l[0], z = l[l.length - 1], v = e.timeStamp - z[0] < 70 ? (z[1] - a[1]) / Math.max(8, z[0] - a[0]) : 0; letGo(v); } setTimeout(() => { dragged = false; }, 60); });
opener.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopImmediatePropagation(); } });
let wheelEnd = 0, lastWheel = -1e4, stale = false; const wheelOptions = { passive: false, capture: true };
function listen() { stale = performance.now() - lastWheel < 200; document.addEventListener('wheel', onWheel, wheelOptions); }
function onWheel(e) {
  const now = e.timeStamp, fresh = now - lastWheel > 170; lastWheel = now; if (fresh) stale = false;
  if (view !== 'opening') { document.removeEventListener('wheel', onWheel, wheelOptions); return; }
  if (e.target.closest?.('.menu')) return; e.preventDefault(); e.stopPropagation(); if (stale || from) return;
  if (calm.matches) { stale = true; return go(GRID); }
  take(); follow(hand.t + Math.min(160, Math.abs(e.deltaY || e.deltaX) * (e.deltaMode ? 18 : 1)) / 900 * (e.ctrlKey ? 6 : 1)); clearTimeout(wheelEnd);
  if (hand.t > .42) { letGo(.001); return; } wheelEnd = setTimeout(() => letGo(hand?.t > .09 ? .0012 : 0), 130);
}
let held = '';                                // the key that opened the grid, for as long as it is held down
document.addEventListener('keydown', e => {
  if (e.repeat && e.key === held) { e.preventDefault(); e.stopPropagation(); return; } held = '';
  if (view !== 'opening' || !menu.hidden || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !['Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) return;
  const at = e.target.closest?.('a, button'); if (at && at !== opener && (e.key === 'Enter' || e.key === ' ')) return;
  e.preventDefault(); held = e.key; clicked = true; go(GRID);
}, true);

// ---------- menu ----------
const menu = $('#menu'), menuButton = $('.menu-button');
// How far inside its box a character starts, in parts of the type size. It differs by letter and by font, so it is measured in the font in use.
const inset = (() => { const c = document.createElement('canvas').getContext('2d'); return (t, weight) => { c.font = `${weight} 1000px ${FONT}`; return (-c.measureText(t[0]).actualBoundingBoxLeft / 1000).toFixed(4); }; })();
for (const s of ORDER) { const li = el('li'), a = link(home(s), ''); /* the count always follows the last word */ a.append(el('span', 'm-name', seriesName(s)), el('span', 'm-n', '\u00a0' + num(seriesCount(s))), el('span', 'sr', ' pictures, '), el('span', 'm-when', span(s))); a.style.setProperty('--letter', inset(seriesName(s), 500)); a.style.setProperty('--digit', inset(span(s), 400)); li.append(a); $('.menu-list').append(li); }
function closeMenu(focus) { if (menu.hidden) return; menu.hidden = true; root.classList.remove('menu-open'); menuButton.setAttribute('aria-expanded', 'false'); menuButton.textContent = 'Series'; if (focus) menuButton.focus(); }
// The titles are as large as lets the whole list stand on the screen, however many series there are. They never go under 21 pixels: then the list scrolls, and fades at its foot.
function fitMenu() {
  if (menu.hidden) return; const over = () => [...menu.children].reduce((t, n) => t + n.offsetHeight, 0) - menu.clientHeight, set = (z, air) => { menu.style.setProperty('--title', z + 'px'); menu.style.setProperty('--air', air); };
  let z = Math.max(27, Math.min(60, innerWidth * .046)), much; for (set(z, .15); (much = over()) > 0 && z > 21;) set(z = Math.max(21, z - .5), .15);
  if (much < 0) set(z, Math.min(.26, .15 - (much + 2) / (2 * ORDER.length * z))); below();      // what is left over goes between the titles
}
const below = () => { menu.classList.toggle('longer', menu.scrollHeight - menu.clientHeight - menu.scrollTop > 18); menu.classList.toggle('scrolled', menu.scrollTop > 2); };
menu.addEventListener('scroll', below, { passive: true }); addEventListener('resize', fitMenu);
menuButton.addEventListener('click', () => { if (!menu.hidden) return closeMenu(); menu.hidden = false; menu.scrollTop = 0; fitMenu(); root.classList.add('menu-open'); menuButton.setAttribute('aria-expanded', 'true'); menuButton.textContent = 'Close'; });
document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu, .top')) closeMenu(); }, true);
menu.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('#menu, .menu-button')) closeMenu(); });
menu.addEventListener('click', e => { if (!e.target.closest('a')) closeMenu(); });

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return; if (!menu.hidden) return closeMenu(true);
  if (view === 'wall' && !e.target.closest('input:not([type=range]), select')) { if (wall.S.g.k > 1.02) wall.aim(wall.whole()); else leave() || wall.back(); }
});
// The keys of the wall work from the first moment, wherever the focus is. Fields keep their own keys, and Enter and Space stay with the button or link that has the focus.
document.addEventListener('keydown', e => {
  if (view !== 'wall' || !menu.hidden || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey && (e.key.length > 1 || e.key === ' ')) return;
  const at = e.target.closest?.('a, button, input, select, textarea'), press = e.key === 'Enter' || e.key === ' '; if (at && (press || !at.matches('a, button'))) return;
  if (!wall.key(e.key)) return; e.preventDefault(); if (wall.mark) $('.field').focus({ preventScroll: true }); wall.ask();      // the ring is the wall's own: Enter must open what it stands round
});
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'), h = a && nameOfLink(a); if (!h || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return; clicked = true;
  const pic = a.querySelector('img') || a.closest('tr')?.querySelector('.thumb i') || (a.matches('.shot') ? a : null); if (pic && view !== 'wall') { const r = parse(h); if (r.view === 'wall') { if (pic.tagName === 'IMG' && pic.closest('.row, .work')) seed(short(pic.getAttribute('src')), pic); picked = { slug: r.slug, box: pic.getBoundingClientRect() }; if (pic.closest('.grids')) picked = null; } }
  e.preventDefault(); go(h);
});

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
root.classList.add('js'); realLinks(document);
if (!here()) { trail[0] = '#opening'; mine = '#opening'; location.replace('#opening'); }     // so that Back has a name to return to
route();
window.__wall = { wall, time, stats, trail };          // for testing by hand in the console
