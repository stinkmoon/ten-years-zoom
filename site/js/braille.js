// The braille turns into words. On a click they are read from left to right, as if by a finger: each dot gives
// way, takes the colour of what the picture is made of, and comes apart into grains. The grains cross over and set as the letters, in black. It also runs backwards.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const INK = [22, 24, 28], rgb = h => [1, 3, 5].map(n => parseInt(h.slice(n, n + 2), 16)), clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const mix = (a, b, k) => a + (b - a) * k, ease = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
const GIVE = 170;                             // how long a dot gives way under the finger before it comes apart

function grains(line, svg, p, dyes) {
  const at = line.getBoundingClientRect(), size = parseFloat(getComputedStyle(p).fontSize), padX = 16, padY = size, dpr = Math.min(devicePixelRatio || 1, 2);
  const w = at.width + padX * 2, h = at.height + padY * 2, ox = at.left - padX, oy = at.top - padY;
  const sheet = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const x = c.getContext('2d'); x.scale(dpr, dpr); return [c, x]; };

  // where the dots are
  const box = svg.getBoundingClientRect(), k = box.width / svg.viewBox.baseVal.width, R = parseFloat(getComputedStyle(svg).strokeWidth) / 2 * k;
  const dots = [...svg.querySelector('path').getAttribute('d').matchAll(/M(\d+) (\d+)/g)].map((m, i) => ({ x: box.left - ox + m[1] * k, y: box.top - oy + m[2] * k, dye: rgb(dyes[i % dyes.length]), n: 0 }));
  const sweep = Math.min(900, 160 + dots.length * 19); dots.forEach((d, i) => d.t = dots.length > 1 ? i / (dots.length - 1) * sweep : 0);

  // where the letters are, each at its own place, also when the line breaks
  const style = getComputedStyle(p), font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, letters = [], range = document.createRange(), text = p.firstChild;
  const [probe, ink] = sheet(); ink.font = font; const up = ink.measureText('H').fontBoundingBoxAscent;
  [...text.data].forEach((c, i) => { if (!c.trim()) return; range.setStart(text, i); range.setEnd(text, i + 1); const r = range.getBoundingClientRect(); letters.push({ c, x: r.left - ox, y: r.top - oy, w: r.width, h: r.height, end: 0 }); });
  letters.forEach(l => ink.fillText(l.c, l.x, l.y + up));
  const px = ink.getImageData(0, 0, probe.width, probe.height), step = Math.max(1.7, size * .058), all = [];
  letters.forEach((l, i) => {
    for (let row = 0, y = l.y; y < l.y + l.h; y += step * .87, row++) for (let x = l.x + (row % 2) * step / 2; x < l.x + l.w; x += step) {
      if (px.data[(Math.round(y * dpr) * px.width + Math.round(x * dpr)) * 4 + 3] < 120) continue;
      all.push({ x, y, l, i });
    }
  });
  all.sort((a, b) => a.i - b.i || a.x - b.x).forEach((g, j) => { g.d = dots[Math.floor(j / all.length * dots.length)]; g.q = g.d.n++; });          // every dot gives the same number
  let end = 0;
  for (const g of all) {
    const a = g.q * 2.39996, r = R * Math.sqrt((g.q + .5) / g.d.n);          // packed like a sunflower, so that together they are the dot
    g.sx = g.d.x + Math.cos(a) * r; g.sy = g.d.y + Math.sin(a) * r; g.r = Math.min(R, R / Math.sqrt(g.d.n) * 1.3);
    g.t = g.d.t + GIVE + Math.random() * 110; g.for = 640 + Math.random() * 240; g.lift = size * (Math.random() * 1.3 - .75); g.side = size * (Math.random() - .5) * .7;
    g.l.end = Math.max(g.l.end, g.t + g.for);
  }
  letters.forEach(l => end = Math.max(end, l.end + 180));

  const [canvas, c] = sheet(); canvas.style.cssText = `left:${-padX}px;top:${-padY}px;width:${w}px;height:${h}px`; line.append(canvas);
  const disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }, dye = (d, k) => `rgb(${d.map((v, i) => Math.round(mix(v, INK[i], k)))})`;
  const draw = t => {
    c.clearRect(0, 0, w, h);
    for (const d of dots) {
      const s = (t - d.t) / GIVE;
      if (s < 1) { const press = clamp(s); c.fillStyle = dye(d.dye, 1 - press); disc(d.x, d.y, R * (1 - Math.sin(press * Math.PI) * .34 + press * .12)); }
      const o = (s - 1) * GIVE / 380; if (o > 0 && o < 1) { c.strokeStyle = dye(d.dye, 0); c.globalAlpha = (1 - o) * .45; c.lineWidth = 1; c.beginPath(); c.arc(d.x, d.y, R * (1.1 + (1 - (1 - o) ** 3) * 1.5), 0, 7); c.stroke(); c.globalAlpha = 1; }
    }
    for (const g of all) {
      if (t < g.d.t + GIVE) continue;
      const set = clamp((t - g.l.end + 90) / 240); if (set >= 1) continue;
      const m = clamp((t - g.t) / g.for), e = ease(m), away = Math.sin(m * Math.PI);
      c.fillStyle = dye(g.d.dye, clamp((m - .62) / .38)); disc(mix(g.sx, g.x, e) + away * g.side, mix(g.sy, g.y, e) + away * g.lift, mix(g.r, step * .6, e) * (1 - set * .7));
    }
    c.fillStyle = dye(INK, 1); c.font = font;
    for (const l of letters) { const a = clamp((t - l.end + 90) / 240); if (a) { c.globalAlpha = a; c.fillText(l.c, l.x, l.y + up); } }
    c.globalAlpha = 1;
  };
  return { canvas, draw, end };
}

// Six dots to a cell, 1 2 3 down the left and 4 5 6 down the right.
function drawn(dots) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'), cells = dots.split(' '), w = cells.length * 24 - 6;
  path.setAttribute('d', cells.map((c, i) => c === '_' ? '' : [...c].map(n => `M${4 + i * 24 + (n > 3 ? 10 : 0)} ${4 + (n - 1) % 3 * 10}h0`).join('')).join(''));
  svg.setAttribute('class', 'braille'); svg.setAttribute('viewBox', `0 0 ${w} 28`); svg.setAttribute('aria-hidden', 'true'); svg.style.setProperty('--w', w); svg.append(path); return svg;
}

export function braille(dots, dyes, words) {
  const make = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const svg = drawn(dots), p = make('p', {}, words), line = make('div', { className: 'told-line' }, svg, p), button = make('button', { type: 'button', className: 'plain' }, 'Translate the braille'), slot = make('div', { className: 'told' }, line, button);
  line.setAttribute('aria-live', 'polite');
  let open = false, run = null;
  const rest = () => { if (run) { cancelAnimationFrame(run.frame); run.canvas.remove(); run = null; removeEventListener('resize', rest); } slot.classList.remove('turning'); slot.classList.toggle('open', open); };
  const tick = now => {
    if (!slot.isConnected) return rest();
    run.t += Math.min(40, now - run.last) * (open ? 1 : -1.7); run.last = now;
    if (open ? run.t >= run.end : run.t <= 0) return rest();
    run.draw(run.t); run.frame = requestAnimationFrame(tick);
  };
  const turn = () => {
    open = !open; button.textContent = open ? 'Back to the braille' : 'Translate the braille';
    if (run) return;                          // it turns round where it is
    if (calm.matches) return rest();
    try { run = grains(line, svg, p, dyes); } catch { return rest(); }
    run.t = open ? 0 : run.end; run.draw(run.t); slot.classList.add('turning'); run.last = performance.now(); run.frame = requestAnimationFrame(tick); addEventListener('resize', rest);
  };
  button.addEventListener('click', turn); line.addEventListener('click', () => { if (!open) turn(); });
  return slot;
}
