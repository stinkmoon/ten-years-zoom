// One picture shown whole on its own small canvas, beside the index. It works without the wall.
import { sourcesFor, pick } from './tiles.js';
import { at } from './where.js';

const kept = new Map();
const image = url => { let i = kept.get(url); if (!i) { i = new Image(); i.crossOrigin = 'anonymous'; i.src = at(url); kept.set(url, i); if (kept.size > 40) kept.delete(kept.keys().next().value); } return i; };

export class Frame {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false }); }
  // w and h are CSS pixels and must match the picture's own proportions.
  set(slug, i, w, h) {
    const d = Math.min(2, devicePixelRatio || 1), c = this.canvas, list = sourcesFor(slug, i), k = pick(list, w * d), me = this.now = {};
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px'; }
    let shown = -1;
    for (const j of [Math.min(1, k), k]) {
      const s = list[j], img = image(s.url), show = () => { if (this.now !== me || j < shown || !img.naturalWidth) return; shown = j; this.ctx.imageSmoothingQuality = 'high'; this.ctx.drawImage(img, s.sx, s.sy, s.sw, s.sh, 0, 0, c.width, c.height); };
      if (img.complete) show(); else img.addEventListener('load', show, { once: true });
    }
  }
}
