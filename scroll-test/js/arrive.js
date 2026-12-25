// Quiet scrolling, only in the index and on the pages of the six smaller series (26 pictures or fewer). The pages of 10 Years,
// Counter Portraits and Check Ins don't use this file. The title's rest is in site.css, under "arrival".
// Each picture fades in the first time it comes into view: only its opacity changes, so nothing moves and the scroll itself is
// left alone. A picture that was seen once stays, also after coming back to the page.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), seen = new Set();
const WAIT = 1500;                            // a slow picture holds its caption back no longer than this

let io = null;
export function arrive(slug, box) {
  io?.disconnect(); io = null; if (calm.matches || !('IntersectionObserver' in window)) return;
  const name = f => slug + '/' + f.querySelector('img').dataset.n, mine = io = new IntersectionObserver((list, me) => {
    for (const e of list) {
      const f = e.target, passed = e.boundingClientRect.bottom < 0;      // a fast flick went past it: it is simply there
      if (!e.isIntersecting && !passed) continue;
      me.unobserve(f); seen.add(name(f)); passed ? f.classList.remove('unseen') : show(f);
    }
  }, { rootMargin: '0px 0px -36px 0px' });
  // The first picture travels here from the wall, so it is never hidden.
  [...box.querySelectorAll('figure')].forEach((f, i) => { if (!i) seen.add(name(f)); if (seen.has(name(f))) return; f.classList.add('unseen'); mine.observe(f); });
  box.addEventListener('focusin', e => { const f = e.target.closest('.unseen'); if (f) { mine.unobserve(f); seen.add(name(f)); f.classList.remove('unseen'); } });
}
// Fade once the picture is really there, not an empty space first and then a jump.
function show(f) {
  const img = f.querySelector('img'), go = () => {
    clearTimeout(late); if (!f.classList.contains('unseen')) return;
    f.classList.add('showing'); f.classList.remove('unseen'); f.addEventListener('transitionend', () => f.classList.remove('showing'), { once: true });
  }, late = setTimeout(go, WAIT);
  img.complete ? go() : ['load', 'error'].forEach(t => img.addEventListener(t, go, { once: true }));
}

// The index: only the small pictures, and quickly. The titles, places and years beside them are never held back. The rows on the screen
// at the start are simply there, and as soon as someone searches or sorts, so is everything else.
export function arriveIndex(root) {
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const all = [...root.querySelectorAll('.list .thumb')]; let first = true;
  const me = new IntersectionObserver(list => {
    for (const e of list) { if (!e.isIntersecting && e.boundingClientRect.bottom >= 0) continue; me.unobserve(e.target); if (first || !e.isIntersecting) e.target.classList.add('at-once'); e.target.classList.remove('unseen'); }
    first = false;
  });
  all.forEach(t => { t.classList.add('unseen'); me.observe(t); });
  const done = () => { me.disconnect(); all.forEach(t => { if (t.classList.contains('unseen')) t.classList.add('at-once'); t.classList.remove('unseen'); }); };
  for (const [s, t] of [['.finder', 'input'], ['.finder', 'change'], ['.list thead', 'click']]) root.querySelector(s).addEventListener(t, done);
}
