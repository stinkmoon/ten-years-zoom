// The index: the same pictures as the wall, as a plain list. Works from the rows already in the page.
import { daily, portraits } from './data.js';
import { Frame } from './frame.js';
import { itemOf } from './tiles.js';
import { isDaily, monthName, clock, dayLabel, dayAddress, spoken, MANY } from './days.js';
import { ORDER, seriesName, seriesCount } from './pages.js';
import { STAIRS, stairs } from './stairs.js';
import { TREES, trees, treeItems } from './trees.js';

export class Index {
  constructor(root) {
    this.root = root; const $ = s => root.querySelector(s);
    this.body = $('.list tbody'); this.rows = [...this.body.rows]; this.table = $('.list');
    this.pick = $('.by-series'); this.word = $('.by-word'); this.found = $('.found'); this.none = $('.none');
    this.sort = { key: 'series', dir: 1 };
    const place = r => ORDER.indexOf(r.dataset.in.split(':')[0]); this.rows.sort((a, b) => place(a) - place(b));      // the series in their one order
    this.rows.forEach((r, k) => {
      r.k = k; r.at = Object.fromEntries(r.dataset.in.split(' ').map(s => { const [a, b] = s.split(':'); return [a, +b]; }));
      r.title = ''; r.name = r.querySelector('.t').textContent; r.words = r.textContent.toLowerCase();
      r.querySelectorAll('[data-go]').forEach(a => a.setAttribute('href', '#' + a.dataset.go));
    });
    for (const s of ORDER) this.pick.append(new Option(`${seriesName(s)} (${seriesCount(s).toLocaleString('en-US')})`, s));
    root.querySelectorAll('th[data-sort]').forEach(th => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = th.textContent; th.replaceChildren(b);
      b.addEventListener('click', () => {
        const same = this.sort.key === th.dataset.sort; this.sort = { key: th.dataset.sort, dir: same ? -this.sort.dir : 1 };
        root.querySelectorAll('th[aria-sort]').forEach(x => x.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', this.sort.dir > 0 ? 'ascending' : 'descending'); this.draw();
      });
    });
    $('.finder').addEventListener('submit', e => e.preventDefault());
    this.pick.addEventListener('change', () => this.draw()); this.word.addEventListener('input', () => this.draw());
    for (const s of Object.values(daily)) this.makeDays(s); this.makeNumbers(); this.makeStairs(); this.makeTrees(); this.makePeek();
    this.longs = [...root.querySelectorAll('.long')].map(x => { x.querySelector('h2 span').textContent = seriesCount(x.dataset.series).toLocaleString('en-US'); return seriesName(x.dataset.series); }); this.draw();
  }

  draw() {
    const s = this.pick.value, w = this.word.value.trim().toLowerCase(), { key, dir } = this.sort;
    const show = this.rows.filter(r => (!s || s in r.at) && (!w || r.words.includes(w)));
    // His order unless a column is chosen. Untitled and undated pictures go last.
    const val = r => key === 'title' ? r.name.toLowerCase() : key === 'year' ? r.dataset.year : s ? r.at[s] : r.k;
    show.sort((a, b) => { const x = val(a), y = val(b); if (x === '' || y === '') return (x === '') - (y === '') || a.k - b.k; return (typeof x === 'number' ? x - y : x.localeCompare(y, 'en', { numeric: true })) * dir || a.k - b.k; });
    const set = new Set(show); this.rows.forEach(r => { r.hidden = !set.has(r); });
    this.body.append(...show);
    // A picture that hangs in two series opens in the one you are filtering by.
    this.rows.forEach(r => { const slug = s && s in r.at ? s : Object.keys(r.at)[0]; r.querySelectorAll('[data-go]').forEach(a => a.setAttribute('href', `#${slug}-${r.at[slug]}`)); });
    const long = isDaily(s) || s === 'counter-portraits' || s === STAIRS || s === TREES;
    this.table.hidden = long || !show.length; this.none.hidden = long || show.length > 0;
    this.root.querySelectorAll('.long').forEach(x => { x.hidden = !(!w && (!s || s === x.dataset.series)); });
    const n = long ? seriesCount(s) : show.length;
    this.found.textContent = `${n.toLocaleString('en-US')} ${n === 1 ? 'picture' : 'pictures'}` + (!s && !w ? ', then ' + this.longs.join(', ').replace(/, ([^,]*)$/, ' and $1') : '');
  }

  makeDays(s) {
    const { dates } = s, host = this.root.querySelector(`.long[data-series=${s.slug}] .days`), years = [...new Set(dates.map(d => d.slice(0, 4)))];
    const bar = document.createElement('div'); bar.className = 'day-years'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Year');
    const list = document.createElement('div'); list.className = 'day-list';
    const show = y => {
      bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.value === y)); list.replaceChildren();
      const own = dates.map((d, i) => [d, i]).filter(([d]) => d.startsWith(y));
      for (let m = 1; m <= 12; m++) {
        const set = own.filter(([d]) => +d.slice(5, 7) === m); if (!set.length) continue;
        const row = document.createElement('div'); row.className = 'day-month'; const h = document.createElement('h3'); h.textContent = monthName(m); const box = document.createElement('p');
        for (const [d, i] of set) { const t = clock(s, i), a = document.createElement('a'); a.href = dayAddress(s, i); a.textContent = +d.slice(8) + (t && `* ${t}`); if (t) a.className = 'many'; a.dataset.day = i; a.dataset.series = s.slug; a.setAttribute('aria-label', spoken(s, i)); box.append(a, ' '); }
        row.append(h, box); list.append(row);
      }
    };
    for (const y of years) { const b = document.createElement('button'); b.type = 'button'; b.value = y; b.textContent = y; b.addEventListener('click', () => show(y)); bar.append(b); }
    host.append(bar, list); show(years[years.length - 1]);
    if (Object.keys(s.times).length) { const p = document.createElement('p'); p.className = 'many-note'; p.textContent = MANY; host.append(p); }
  }
  makeNumbers() {
    const box = this.root.querySelector('.numbers');
    for (let i = 0; i < portraits.count; i++) { const a = document.createElement('a'); a.href = `#counter-portraits-${i + 1}`; a.textContent = i + 1; a.dataset.face = i; a.setAttribute('aria-label', `Counter Portraits ${i + 1}`); box.append(a, ' '); }
  }

  makeStairs() {
    const first = this.root.querySelector('.long'), box = document.createElement('section'), h = document.createElement('h2'), a = document.createElement('a'), n = document.createElement('span'), p = document.createElement('p');
    box.className = 'long'; box.dataset.series = STAIRS; a.href = '#page-' + STAIRS; a.textContent = stairs.name; h.append(a, ' ', n); p.className = 'numbers'; box.append(h, p); first.after(box);      // after 10 Years, as on the wall
    for (let i = 0; i < stairs.count; i++) { const l = document.createElement('a'); l.href = `#${STAIRS}-${i + 1}`; l.textContent = i + 1; l.dataset.step = i; l.setAttribute('aria-label', `${stairs.name} ${i + 1}`); p.append(l, ' '); }
  }

  makeTrees() {
    const all = this.root.querySelectorAll('.long'), box = document.createElement('section'), h = document.createElement('h2'), a = document.createElement('a'), n = document.createElement('span'), p = document.createElement('p');
    box.className = 'long'; box.dataset.series = TREES; a.href = '#page-' + TREES; a.textContent = trees.name; h.append(a, ' ', n); p.className = 'numbers'; box.append(h, p); all[all.length - 1].after(box);      // last, as on the wall
    treeItems.forEach((it, i) => { const l = document.createElement('a'); l.href = `#${TREES}-${i + 1}`; l.textContent = i + 1; l.dataset.tree = i; l.setAttribute('aria-label', `${trees.name} ${i + 1}: ${it.alt}`); p.append(l, ' '); });
  }

  // Beside the list, on wide screens: the picture for the row, day or number you are on.
  makePeek() {
    const p = this.root.querySelector('.peek'); this.frame = new Frame(p.querySelector('canvas'));
    const title = p.querySelector('.peek-title'), line = p.querySelector('.peek-line');
    const show = (slug, i, w, h, t, l) => {
      const room = p.clientWidth; if (!room) return;
      const k = Math.min(room / w, Math.min(560, innerHeight - 220) / h, 1.25);
      this.frame.set(slug, i, Math.round(w * k), Math.round(h * k)); title.textContent = t; line.textContent = l;
    };
    const on = e => {
      const a = e.target.closest('[data-day], [data-face], [data-step], [data-tree], tbody tr'); if (!a || a === this.at) return; this.at = a;
      if (a.dataset.day) { const i = +a.dataset.day, d = daily[a.dataset.series]; show(d.slug, i, d.pixels, d.pixels * d.shape, dayLabel(d, i), d.name); }
      else if (a.dataset.face) { const i = +a.dataset.face; show('counter-portraits', i, 600, portraits.oddHeights[i] || 398, '', `Counter Portraits ${i + 1} of ${portraits.count}`); }
      else if (a.dataset.step) show(STAIRS, +a.dataset.step, 1000, 1000, '', `${stairs.name} ${+a.dataset.step + 1} of ${stairs.count}`);
      else if (a.dataset.tree) { const i = +a.dataset.tree, it = treeItems[i]; show(TREES, i, it.w, it.h, '', `${trees.name} ${i + 1} of ${trees.count}`); }
      else { const slug = Object.keys(a.at)[0], i = a.at[slug] - 1, it = itemOf(slug, i); show(slug, i, it.w, it.h, it.title, it.lines.join('  ')); }
    };
    this.root.querySelector('.index-lists').addEventListener('pointerover', on); this.root.querySelector('.index-lists').addEventListener('focusin', on);
    this.start = () => { if (!this.at) { this.at = null; const it = itemOf('still-lifes', 0); show('still-lifes', 0, it.w, it.h, it.title, it.lines.join('  ')); } };
  }
}
