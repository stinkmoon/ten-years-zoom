// 10 Years and Check Ins, day by day: the date, the line of years, play, and going to a date. One set of controls for both; use() says for which.
// The pictures themselves are drawn on the wall.
import { daily } from './data.js';
import { sharpest, has } from './tiles.js';
import { longDate, starred, clock, dayLabel, spoken, findDay, MANY } from './days.js';

export class Time {
  constructor(root, wall) {
    this.wall = wall; this.i = 0; this.at = {}; this.playing = false;
    const $ = s => root.querySelector(s), e = this.el = { root, date: $('.day-on'), hour: $('.day-hour'), many: $('.day-many'), count: $('.day-count'), play: $('.play'), prev: $('.day-prev'), next: $('.day-next'), line: $('.dateline input'), years: $('.years'), speed: $('.speed select'), jump: $('.day-date input'), said: $('.day-said'), note: $('.jump-note') };
    e.many.textContent = MANY;
    e.speed.value = matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '6';
    e.play.addEventListener('click', () => this.playing ? this.pause() : this.play());
    e.prev.addEventListener('click', () => { this.pause(); wall.turn(-1); }); e.next.addEventListener('click', () => { this.pause(); wall.turn(1); });
    // The line of years follows the finger exactly; the line of days below the picture rolls along.
    e.line.addEventListener('input', () => { this.pause(); this.free = true; wall.S.pos = +e.line.value; wall.end = null; wall.ask(); });
    e.line.addEventListener('change', () => { this.free = false; wall.settleDay(); });
    e.jump.addEventListener('click', () => { try { e.jump.showPicker?.(); } catch {} });
    e.jump.addEventListener('change', () => { if (!/^\d{4}-\d\d-\d\d$/.test(e.jump.value)) return; this.pause(); this.asked = e.jump.value; wall.glide(findDay(this.s, this.asked, '', this.i)); });
    document.addEventListener('visibilitychange', () => document.hidden && this.pause()); new ResizeObserver(() => this.layYears()).observe(e.years);
  }
  // The series the controls stand for now, and the day it was left on.
  use(slug) {
    if (this.s?.slug === slug) return; this.pause(); clearTimeout(this.sayTimer); if (this.s) this.at[this.s.slug] = this.i;
    const s = this.s = daily[slug], e = this.el, { dates } = s; this.i = this.at[slug] || 0; this.year = ''; this.asked = ''; e.note.textContent = '';
    e.line.max = dates.length - 1; e.jump.min = dates[0]; e.jump.max = dates[dates.length - 1]; e.years.replaceChildren(); let last = '';
    dates.forEach((d, i) => {
      const y = d.slice(0, 4); if (y === last) return; last = y;
      const n = dates.filter(x => x.startsWith(y)).length, b = document.createElement('button');
      b.type = 'button'; b.innerHTML = `<span class="y4">${y}</span><span class="y2">${y.slice(2)}</span>`; b.at = i / dates.length;
      b.setAttribute('aria-label', `Go to the first picture of ${y}`); b.dataset.y = y; if (n < 60) b.className = 'short';
      b.addEventListener('click', () => { this.pause(); this.wall.glide(i); }); e.years.append(b);
    });
    e.years.classList.toggle('few', e.years.children.length < 4); this.layYears();
  }
  // Every year gets a strip wide enough for a finger, also one with only a few pictures: the first takes what it lacks from the margin, the others from the next one. The names stand where the years begin.
  layYears() {
    const LEAST = 25, host = this.el.years, w = host.clientWidth, list = [...host.children], own = list.map(b => b.at * w); if (!w || !list.length) return;
    const from = [Math.min(0, (own[1] ?? w) - LEAST)]; for (let k = 1; k < list.length; k++) from[k] = Math.max(own[k], from[k - 1] + LEAST); from.push(Math.max(w, from[list.length - 1] + LEAST));
    list.forEach((b, k) => { b.style.left = from[k] + 'px'; b.style.width = from[k + 1] - from[k] + 'px'; b.style.setProperty('--in', own[k] - from[k] + 'px'); });
  }
  // The day in the middle of the line has changed.
  set(i) {
    const e = this.el, { dates } = this.s, d = dayLabel(this.s, i), t = clock(this.s, i), moved = i !== this.i; this.i = i; e.date.textContent = starred(this.s, i); e.hour.textContent = t && ' ' + t; e.many.hidden = !t; e.count.textContent = `${(i + 1).toLocaleString('en-US')} of ${dates.length.toLocaleString('en-US')}`; if (moved && !this.asked) e.note.textContent = '';
    if (!this.free) e.line.value = i; e.line.setAttribute('aria-valuetext', d); e.line.style.setProperty('--at', i / (dates.length - 1) * 100 + '%');
    const y = dates[i].slice(0, 4); if (y !== this.year) { this.year = y; for (const b of e.years.children) b.classList.toggle('now', b.dataset.y === y); }
    e.prev.disabled = i === 0; e.next.disabled = i === dates.length - 1;
    clearTimeout(this.sayTimer); if (!this.playing) this.sayTimer = setTimeout(() => { e.said.textContent = spoken(this.s, i); e.jump.value = dates[i]; }, 250);
  }
  // Say so when the date asked for has no picture.
  missing(d) { this.el.note.textContent = d && /^\d{4}-(0[1-9]|1[0-2])-\d\d$/.test(d) && this.s.dates[this.i] !== d ? `No picture on ${longDate(d)}. This is the closest one.` : ''; }
  arrived(i) { this.set(i); if (this.asked) { this.missing(this.asked); this.asked = ''; } }
  play() {
    if (this.playing) return; const w = this.wall; if (w.S.lv !== 'day') return;
    const n = this.s.dates.length; if (this.i >= n - 1) w.glide(0);
    this.playing = true; this.el.play.textContent = 'Pause'; let due = performance.now() + 250, held = 0, last = 0;
    const run = now => {
      if (!this.playing) return;
      if (now >= due) {
        const gap = 1000 / +this.el.speed.value, next = Math.round(w.end ?? w.S.pos) + 1; if (next >= n) return this.pause();
        // Wait for the sharp file, but not longer than a second.
        if (has(sharpest(this.s.slug, next)) || held > 1000) { w.end = next; w.tau = Math.min(120, gap / 3); w.ask(); due = Math.max(due + gap, now + gap * .5); held = 0; } else held += now - (last || now);
      }
      last = now; this.timer = requestAnimationFrame(run);
    };
    this.timer = requestAnimationFrame(run);
  }
  pause() { if (!this.playing) return; this.playing = false; cancelAnimationFrame(this.timer); this.el.play.textContent = 'Play'; this.wall.settleDay(); }
}
