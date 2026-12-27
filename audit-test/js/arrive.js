// Quiet scrolling, only on the pages of the six smaller series (26 pictures or fewer). 10 Years, Counter Portraits,
// Check Ins and the index don't use this file. The title's rest is in site.css, under "arrival".
// Each picture fades in the first time it comes into view: only its opacity changes, so nothing moves and the scroll itself is
// left alone. A picture that was seen once stays, also after coming back to the page.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), seen = new Set();
const WAIT = 1500;                            // a slow picture holds its caption back no longer than this

let io = null;
export function arrive(slug, box) {
  io?.disconnect(); io = null; if (calm.matches || !('IntersectionObserver' in window)) return;
  const name = f => slug + '/' + (f.querySelector('img')?.dataset.n ?? 'words of ' + f.closest('figure').querySelector('img').dataset.n), mine = io = new IntersectionObserver((list, me) => {
    for (const e of list) {
      const f = e.target, passed = e.boundingClientRect.bottom < 0;      // a fast flick went past it: it is simply there
      if (!e.isIntersecting && !passed) continue;
      me.unobserve(f); seen.add(name(f)); passed ? f.classList.remove('unseen') : show(f);
    }
  }, { rootMargin: '0px 0px -36px 0px' });
  // The first picture travels here from the wall, so it is never hidden. Where a picture has words of its own, it comes first, and the words when you reach them.
  [...box.querySelectorAll('figure:not(.work), .work-pics, .work figcaption')].forEach((f, i) => { if (!i) seen.add(name(f)); if (seen.has(name(f))) return; f.classList.add('unseen'); mine.observe(f); });
  box.addEventListener('focusin', e => { const f = e.target.closest('.unseen'); if (f) { mine.unobserve(f); seen.add(name(f)); f.classList.remove('unseen'); } });
}
// Fade once the picture is really there, not an empty space first and then a jump.
function show(f) {
  const img = f.querySelector('img'), go = () => {
    clearTimeout(late); if (!f.classList.contains('unseen')) return;
    f.classList.add('showing'); f.classList.remove('unseen'); f.addEventListener('transitionend', () => f.classList.remove('showing'), { once: true });
  }, late = setTimeout(go, WAIT);
  !img || img.complete ? go() : ['load', 'error'].forEach(t => img.addEventListener(t, go, { once: true }));
}
