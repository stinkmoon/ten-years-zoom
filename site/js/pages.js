// One page for each series: every picture whole, in his order, with its caption.
import { singles, portraits, daily } from './data.js';
import { words } from './words.js';
import { isDaily, longDate, dayAddress, gridOf, spoken } from './days.js';
import { ORDER, nameOf } from './layout.js';
import { BIG } from './hang.js';
import { at } from './where.js';
import { arrive } from './arrive.js';
import { DUSK } from './dusk.js';
import { STAIRS, stairs, stairFile } from './stairs.js';
import { TREES, trees, treeItems } from './trees.js';
export { ORDER };

// Pictures per row, by hand. The order never changes.
const ROWS = {
  'still-lifes': [1, 1, 3, 1, 2, 1, 1, 2, 1, 2, 4, 2, 2, 1, 1, 1],
  'kobe': [1, 2, 4, 4, 3, 1],
  'removed-vantage-point': [2, 2, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1],
  'for-the-eye': [1, 1, 1, 2, 2, 2],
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

// The years a series covers, as [first, last]. 10 Years is still going, so it has no last year.
function years(slug) {
  if (slug === 'ten-years') return [+daily[slug].dates[0].slice(0, 4), Infinity];
  if (slug === 'counter-portraits') return [2017, 2021];
  if (slug === STAIRS) return [2021, 2021]; if (slug === TREES) return trees.years;
  const y = (isDaily(slug) ? daily[slug].dates.map(d => d.slice(0, 4)) : singles.find(s => s.slug === slug).items.map(i => i.year)).filter(Boolean).map(Number);
  return [Math.min(...y), Math.max(...y)];
}
// Years only, in the same form for every series. The pages give the fuller dates.
export function span(slug) {
  if (!years(slug)) return ''; const [a, b] = years(slug);
  return b === Infinity ? `${a} to now` : a === b ? `${a}` : `${a} to ${b}`;
}
// The Series list has an order of its own, by hand: from the latest to the oldest, with Counter Portraits and Still lifes where Greg wants them. Everything else follows ORDER.
export const LATEST = ['ten-years', STAIRS, 'nobody-shoots-film-this-way', 'counter-portraits', 'sunsets-in-venice', 'check-ins', 'still-lifes', 'for-the-eye', 'kobe', 'removed-vantage-point', TREES];

const quote = (id, cls = '', ...by) => el('blockquote', { className: 'said ' + cls }, el('p', {}, words[id]), ...by.map(t => el('cite', {}, t)));

const soon = () => el('div', { className: 'said said-lead said-long' }, el('p', {}, 'Statement coming soon.'));

function head(slug, lines) {
  const meta = el('div', { className: 'page-facts' }, ...lines.map(t => el('p', {}, t)));
  const go = el('a', { className: 'plain', href: isDaily(slug) ? gridOf(slug) : '#' + slug }, 'See it on the wall');
  return el('header', { className: 'page-head' }, el('h1', { id: 'page-title', tabIndex: -1 }, seriesName(slug)), el('div', { className: 'page-side' }, meta, go, ...(isDaily(slug) ? [el('a', { className: 'plain', href: '#' + slug }, 'Step through the days')] : [])));
}

function figure(slug, it) {
  const label = it.title || `${seriesName(slug)}, picture ${it.n}`;
  const img = el('img', { crossorigin: 'anonymous', src: at(it.src), width: it.w, height: it.h, alt: it.alt, loading: 'lazy', decoding: 'async' });
  const big = BIG[it.src.slice(4)]; img.dataset.n = it.n; if (big) { img.srcset = `${at(it.src)} ${it.w}w, ${at(it.src.replace('img/', 'img/big/'))} ${big[0]}w`; img.sizes = 'auto, (max-width: 759px) 94vw, 60vw'; }
  if (it.n === 1) { img.loading = 'eager'; img.decoding = 'sync'; }      // the first picture arrives from the wall: it must be there at once
  const a = el('a', { href: `#${slug}-${it.n}`, 'aria-label': `${label}. ${it.alt} Open on the wall.` }, img);
  const cap = el('figcaption');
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

function singlesPage(slug, root) {
  const s = singles.find(x => x.slug === slug);
  root.append(el('div', { className: 'arrival' }, head(slug, facts(slug))));      // the title rests inside this box: see arrive.js
  if (words[slug + '-line']) { const q = quote(slug + '-line', 'said-lead'); if (slug === 'removed-vantage-point') q.firstChild.style.maxWidth = '10em'; root.append(q); }
  if (slug === DUSK) root.append(soon());      // the statement goes here, in its place
  const box = rowsOf(slug, s.items, ROWS[slug]);
  root.append(box); arrive(slug, box);
  if (slug === 'for-the-eye') root.append(el('section', { className: 'said said-read', 'aria-label': 'Artist statement' }, el('h2', {}, 'Artist statement'), ...words['for-the-eye-statement'].split('\n\n').map(t => el('p', {}, t))));
}

// Small pictures out of sheets, as links. Each sheet is fetched when its first picture comes near.
function fromSheets(grid, per, url) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const n = +e.target.dataset.sheet; for (const a of [...grid.children].slice(n * per, n * per + per)) a.style.backgroundImage = `url("${at(url(n + 1))}")`; }), { rootMargin: '700px' });
  for (let n = 0; n * per < grid.children.length; n++) { const c = grid.children[n * per]; c.dataset.sheet = n; io.observe(c); }
}

function portraitsPage(root) {
  root.append(head('counter-portraits', facts('counter-portraits')));
  root.append(el('div', { className: 'said said-lead said-long' }, ...words['counter-portraits-statement'].split('\n\n').map(t => el('p', {}, t))));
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
  root.append(head(slug, facts(slug)), quote('check-ins-lesson', 'said-lead', 'Gregory Diamond'), yearLinks(slug));
  s.dates.forEach((d, i) => shots.append(el('a', { href: dayAddress(s, i), className: 'shot', 'aria-label': spoken(s, i), style: `--c:${i % 11};--r:${Math.floor(i % 22 / 11)}` })));
  root.append(shots); fromSheets(shots, 22, n => `a/check/mid/s${String(n).padStart(2, '0')}.webp`);
}

function tenPage(root) {
  const { dates } = daily['ten-years'];
  root.append(head('ten-years', ['2,163 pictures', 'October 31, 2016 to December 21, 2026', 'One picture a day, on the days I was there', 'iPhone', 'Not cropped. Not straightened.']));
  root.append(quote('ten-years-law-of-averages', 'said-lead'), yearLinks('ten-years'));
  const wall = el('div', { className: 'grids' });
  for (let g = 0; g < 18; g++) {
    const first = g * 121, last = Math.min(dates.length, first + 121) - 1, range = `${longDate(dates[first])} to ${longDate(dates[last])}`;
    const img = el('img', { crossorigin: 'anonymous', src: at(`a/ten/mid/g${String(g + 1).padStart(2, '0')}.jpg`), width: 1076, height: 1428, loading: 'lazy', decoding: 'async', alt: `Grid ${g + 1} of 18: ${last - first + 1} pictures of the same roofline, ${range}` });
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
  root.append(head(STAIRS, facts(STAIRS)), soon(), line);      // the statement goes here, in its place
}

function treesPage(root) {
  root.append(head(TREES, facts(TREES)), soon(), rowsOf(TREES, treeItems, ROWS[TREES]));      // the statement goes here, in its place
}

export function renderPage(slug, root) {
  root.replaceChildren(); root.dataset.series = slug;
  const own = { 'ten-years': tenPage, 'check-ins': checksPage, 'counter-portraits': portraitsPage, [STAIRS]: stairsPage, [TREES]: treesPage }[slug]; own ? own(root) : singlesPage(slug, root);
  const k = ORDER.indexOf(slug), next = ORDER[(k + 1) % ORDER.length];
  root.append(el('nav', { className: 'page-foot', 'aria-label': 'Next series' }, el('a', { className: 'next', href: '#page-' + next }, el('span', { className: 'next-word' }, 'Next series'), el('span', { className: 'next-name' }, seriesName(next))), el('a', { className: 'plain', href: '#index' }, 'Open the index')));
}
