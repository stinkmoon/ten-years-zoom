// One page for each series: every picture whole, in his order, with its caption.
import { singles, portraits, daily } from './data.js';
import { words } from './words.js';
import { isDaily, longDate, dayAddress, gridOf, spoken } from './days.js';
import { ORDER, nameOf, span } from './layout.js';
import { BIG } from './hang.js';
import { at } from './where.js';
import { arrive } from './arrive.js';
import { DUSK } from './dusk.js';
import { STAIRS, stairs, stairFile } from './stairs.js';
import { TREES, trees, treeItems } from './trees.js';
import { NOTES } from './notes.js';
export { ORDER, span };

// Pictures per row, by hand. The order never changes.
const ROWS = {
  'still-lifes': [1, 1, 3, 1, 2, 1, 1, 2, 1, 2, 4, 2, 2, 1, 1, 1],
  'kobe': [1, 2, 4, 4, 3, 1],
  'removed-vantage-point': [2, 2, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1],
  'sunsets-in-venice': [2, 3, 3, 3],
  'nobody-shoots-film-this-way': [1, 3, 3, 1],
  [TREES]: [1, 2, 3, 2, 2, 3, 2, 3, 2, 3, 1, 3, 3, 1, 2],
};
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'style' ? n.style.cssText = v : k in n ? n[k] = v : n.setAttribute(k, v); n.append(...kids); return n; };

export const seriesName = slug => nameOf(slug).name, seriesCount = slug => nameOf(slug).count;
export function facts(slug) {
  const n = seriesCount(slug), list = [`${n.toLocaleString('en-US')} ${n === 1 ? 'picture' : 'pictures'}`];
  if (slug === STAIRS) return [...list, stairs.when]; if (slug === TREES) return trees.years ? [...list, span(slug)] : list;
  if (isDaily(slug)) { const { dates } = daily[slug]; list.push(`${longDate(dates[0])} to ${longDate(dates[dates.length - 1])}`); }
  else if (slug !== 'counter-portraits') {
    const y = singles.find(s => s.slug === slug).items.map(i => i.year).filter(Boolean).sort();
    if (y.length && !/\d{4}/.test(seriesName(slug))) list.push(y[0] === y[y.length - 1] ? y[0] : `${y[0]} to ${y[y.length - 1]}`);
  } else list.push('2017 to 2021');
  return list;
}

const quote = (id, cls = '') => el('blockquote', { className: 'said ' + cls }, el('p', {}, words[id]));
// His words have two places, both between the title and the pictures: a short line, large, and under it the whole statement, always in one size.
// A statement that is still to come holds its place.
const LINES = { 'ten-years': 'ten-years-law-of-averages', 'check-ins': 'check-ins-lesson' }, SOON = [DUSK, STAIRS, TREES];
function said(slug) {
  const line = LINES[slug] || slug + '-line', all = words[slug + '-statement'], list = [];
  if (words[line]) list.push(quote(line, 'said-lead'));
  if (all) list.push(el('section', { className: 'said said-lead said-long', 'aria-labelledby': 'said-title' }, el('h2', { id: 'said-title' }, 'Artist statement'), ...all.split('\n\n').map(t => el('p', {}, t))));
  else if (SOON.includes(slug)) list.push(el('div', { className: 'said said-lead said-long' }, el('p', {}, 'Statement coming soon.')));
  return list;
}

function head(slug, lines) {
  const meta = el('div', { className: 'page-facts' }, ...lines.map(t => el('p', {}, t))), way = (href, t) => el('a', { className: 'plain', href }, t);
  const ways = el('div', { className: 'page-ways' }, way(isDaily(slug) ? gridOf(slug) : '#' + slug, 'See it on the wall'), ...(isDaily(slug) ? [way('#' + slug, 'Step through the days')] : []));
  return el('header', { className: 'page-head' }, el('h1', { id: 'page-title', tabIndex: -1 }, seriesName(slug)), el('div', { className: 'page-side' }, meta, ways));
}

function picture(slug, it) {
  const label = it.title || `${seriesName(slug)}, picture ${it.n}`;
  const img = el('img', { crossorigin: 'anonymous', src: at(it.src), width: it.w, height: it.h, alt: it.alt, loading: 'lazy', decoding: 'async' });
  const big = BIG[it.src.slice(4)]; img.dataset.n = it.n; if (big) { img.srcset = `${at(it.src)} ${it.w}w, ${at(it.src.replace('img/', 'img/big/'))} ${big[0]}w`; img.sizes = 'auto, (max-width: 759px) 94vw, 60vw'; }
  if (it.n === 1) { img.loading = 'eager'; img.decoding = 'sync'; }      // the first picture arrives from the wall: it must be there at once
  return el('a', { href: `#${slug}-${it.n}`, 'aria-label': `${label}. ${it.alt} Open on the wall.` }, img);
}

function figure(slug, it) {
  const a = picture(slug, it), cap = el('figcaption');
  if (it.title) cap.append(el('strong', {}, it.title));
  it.lines.forEach(l => cap.append(el('span', {}, l)));
  const f = el('figure', { style: `--a:${(it.w / it.h).toFixed(4)}` }, a);
  if (cap.childNodes.length) f.append(cap);
  return f;
}

// Pictures in rows, row by row: how many stand in each.
function rowsOf(slug, items, counts) {
  const box = el('div', { className: 'rows rows-' + slug }); let i = 0;
  for (const n of counts) {
    const set = items.slice(i, i + n), sum = set.reduce((t, p) => t + p.w / p.h, 0), tall = Math.min(...set.map(p => p.h));
    box.append(el('div', { className: 'row row-' + n, style: `--sum:${sum.toFixed(4)};--n:${n};--tall:${Math.round(tall * 1.1)}` }, ...set.map(p => figure(slug, p)))); i += n;
  }
  return box;
}

// Words about one picture stay with that picture, after it and smaller than the words about a whole series. What its braille says is
// a secret he lets people in on: it is told only when asked for.
function tell([lead, message]) {
  const b = el('button', { type: 'button', className: 'plain' }, 'Translate the braille'), slot = el('div', { className: 'told' }, b);
  b.addEventListener('click', () => { const p = el('p', { tabIndex: -1 }, message); slot.replaceChildren(p); p.focus({ preventScroll: true }); });
  return [el('p', {}, lead), slot];
}
function worksOf(slug, items) {
  const box = el('div', { className: 'rows works' });
  for (const { pics, words: said, says } of NOTES[slug]) {
    const set = pics.map(n => items[n - 1]), sum = set.reduce((t, p) => t + p.w / p.h, 0), named = set.find(p => p.title), cap = el('figcaption', {}, el('div', { className: 'work-name' }, el('strong', {}, named.title), ...named.lines.map(l => el('span', {}, l))));
    if (said) cap.append(el('div', { className: 'note' }, ...said.map(t => el('p', {}, t)), ...(says ? tell(says) : [])));
    box.append(el('figure', { className: 'work' + (sum < 1 ? ' work-tall' : ''), style: `--sum:${sum.toFixed(4)};--n:${set.length};--tall:${Math.round(Math.min(...set.map(p => p.h)) * 1.1)}` },
      el('div', { className: 'work-pics' }, ...set.map(p => { const a = picture(slug, p); a.style.flex = `${Math.round(p.w / p.h * 1000)} 1 0`; return a; })), cap));
  }
  return box;
}

function singlesPage(slug, root) {
  const s = singles.find(x => x.slug === slug);
  root.append(el('div', { className: 'arrival' }, head(slug, facts(slug))));      // the title rests inside this box: see arrive.js
  const box = NOTES[slug] ? worksOf(slug, s.items) : rowsOf(slug, s.items, ROWS[slug]);
  root.append(...said(slug), box); arrive(slug, box);
}

// Small pictures out of sheets, as links. Each sheet is fetched when its first picture comes near.
function fromSheets(grid, per, url) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const n = +e.target.dataset.sheet; for (const a of [...grid.children].slice(n * per, n * per + per)) a.style.backgroundImage = `url("${at(url(n + 1))}")`; }), { rootMargin: '700px' });
  for (let n = 0; n * per < grid.children.length; n++) { const c = grid.children[n * per]; c.dataset.sheet = n; io.observe(c); }
}

function portraitsPage(root) {
  root.append(head('counter-portraits', facts('counter-portraits')), ...said('counter-portraits'));
  root.append(el('p', { className: 'read' }, el('a', { href: 'https://www.bhphotovideo.com/explora/photography/features/bh-used-department-portraits-gregory-diamond', target: '_blank', rel: 'noopener' }, 'From the B&H Used Department: Portraits by Gregory Diamond', el('span', { className: 'sr' }, ' (opens in a new tab)')), el('span', {}, 'Article by Allan Weitz, B&H Explora, 2017')));
  const grid = el('div', { className: 'faces' });
  for (let i = 0; i < portraits.count; i++) {
    const k = i % 137;
    grid.append(el('a', { href: `#counter-portraits-${i + 1}`, className: 'face', 'aria-label': `Portrait ${i + 1} of ${portraits.count}: a person holding a camera to one eye`, style: `--c:${k % 10};--r:${Math.floor(k / 10)}` }));
  }
  root.append(grid);
  fromSheets(grid, 137, n => `a/portraits/mid-${n}.webp`);
}

function yearLinks(slug) {
  const s = daily[slug], years = el('nav', { className: 'year-links', 'aria-label': 'Go to a year' });
  for (const y of new Set(s.dates.map(d => d.slice(0, 4)))) {
    const at = s.dates.findIndex(d => d.startsWith(y)); years.append(el('a', { href: dayAddress(s, at) }, y + ' ', el('span', {}, String(s.dates.filter(d => d.startsWith(y)).length))));
  }
  return years;
}

// Check Ins: one field without a break, every picture a link to its day.
function checksPage(root) {
  const slug = 'check-ins', s = daily[slug], shots = el('div', { className: 'shots' });
  root.append(head(slug, facts(slug)), ...said(slug), yearLinks(slug));
  s.dates.forEach((d, i) => shots.append(el('a', { href: dayAddress(s, i), className: 'shot', 'aria-label': spoken(s, i), style: `--c:${i % 11};--r:${Math.floor(i % 22 / 11)}` })));
  root.append(shots); fromSheets(shots, 22, n => `a/check/mid/s${String(n).padStart(2, '0')}.webp`);
}

function tenPage(root) {
  const { dates } = daily['ten-years'], grids = Math.ceil(dates.length / 121);
  root.append(head('ten-years', [...facts('ten-years'), 'One picture a day, on the days I was there', 'iPhone', 'Not cropped. Not straightened.']));
  root.append(...said('ten-years'), yearLinks('ten-years'));
  const wall = el('div', { className: 'grids' });
  for (let g = 0; g < grids; g++) {
    const first = g * 121, last = Math.min(dates.length, first + 121) - 1, range = `${longDate(dates[first])} to ${longDate(dates[last])}`;
    const img = el('img', { crossorigin: 'anonymous', src: at(`a/ten/mid/g${String(g + 1).padStart(2, '0')}.jpg`), width: 1076, height: 1428, loading: 'lazy', decoding: 'async', alt: `Grid ${g + 1} of ${grids}: ${last - first + 1} pictures of the same roofline, ${range}` });
    const a = el('a', { href: '#ten-years-' + dates[first], className: 'grid' }, img);
    a.addEventListener('click', e => {                         // open the day under the pointer
      if (!e.clientX && !e.clientY) return;
      const r = img.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / r.width * 11), w = Math.floor((e.clientY - r.top) / r.height * 11), i = first + w * 11 + c;
      if (c >= 0 && c < 11 && w >= 0 && w < 11 && i <= last) a.setAttribute('href', '#ten-years-' + dates[i]);
    });
    wall.append(el('figure', {}, a, el('figcaption', {}, range)));
  }
  root.append(wall, quote('hate-endings', 'said-last'));
}

// Steps of the Post Office: the line, to scroll by hand.
function stairsPage(root) {
  const line = el('div', { className: 'flight', tabIndex: 0, role: 'group', 'aria-label': `${stairs.count} photographs joined in one line. Scroll sideways.` });
  for (let i = 0; i < stairs.count; i++) line.append(el('a', { href: `#${STAIRS}-${i + 1}`, 'aria-label': `Picture ${i + 1} of ${stairs.count}` }, el('img', { crossorigin: 'anonymous', src: at(stairFile(i)), width: 1000, height: 1000, alt: '', loading: i < 3 ? 'eager' : 'lazy', decoding: 'async' })));
  root.append(head(STAIRS, facts(STAIRS)), ...said(STAIRS), line);
}

function treesPage(root) {
  root.append(head(TREES, facts(TREES)), ...said(TREES), rowsOf(TREES, treeItems, ROWS[TREES]));
}

export function renderPage(slug, root) {
  root.replaceChildren(); root.dataset.series = slug;
  const own = { 'ten-years': tenPage, 'check-ins': checksPage, 'counter-portraits': portraitsPage, [STAIRS]: stairsPage, [TREES]: treesPage }[slug]; own ? own(root) : singlesPage(slug, root);
  const k = ORDER.indexOf(slug), next = ORDER[(k + 1) % ORDER.length];
  root.append(el('nav', { className: 'page-foot', 'aria-label': 'Next series' }, el('a', { className: 'next', href: '#page-' + next }, el('span', { className: 'next-word' }, 'Next series'), el('span', { className: 'next-name' }, seriesName(next))), el('a', { className: 'plain', href: '#index' }, 'Open the index')));
}
