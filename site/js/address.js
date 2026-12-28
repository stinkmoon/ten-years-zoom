// The address bar. Inside the code every place has a short name: #kobe-3, #page-kobe, #about.
// On gregorydiamondphotography.com the liveBooks footer block sets window.gdPaths, and then the places that have a page
// of their own there show under its real address (#page-kobe is /photographs/kobe), so search engines can list each one.
// A picture, a day or an opened gallery adds its # name to the page of its series: /photographs/kobe#kobe-3. The rest stays at the front address. Without gdPaths, as on GitHub, all names are plain # addresses.
const P = window.gdPaths || null;             // { root: '' or '/preview', pages: { 'page-kobe': '/photographs/kobe', ... }, also: { '/contact': 'about', ... } }
const names = {}; if (P) { Object.assign(names, P.also); for (const n in P.pages) names[P.pages[n]] = n; }
const named = path => names[path.slice(P.root.length).replace(/\/+$/, '') || '/'];

// The short name of the place the address bar shows now.
export const here = () => location.hash.length > 1 || !P ? location.hash : '#' + (named(location.pathname) || 'opening');
// The page a place belongs to: a gallery opened on the wall, or one of its pictures or days, belongs to the page of its series.
const page = n => P.pages[n] || P.pages[Object.keys(P.pages).find(k => k.startsWith('page-') && (n + '-').startsWith(k.slice(5) + '-'))];
// A short name as a link. #kobe-3 becomes /photographs/kobe#kobe-3, so that a message with the link shows the page of that series.
export const url = h => !P ? h : P.root + (P.pages[h.slice(1)] || (page(h.slice(1)) || '/') + h);
// A link of this site as a short name, or '' when it leads somewhere else.
export function nameOfLink(a) {
  const h = a.getAttribute('href') || ''; if (h[0] === '#') return h;
  if (!P || h[0] !== '/') return '';
  const n = named(a.pathname); return n ? a.hash || '#' + n : '';
}
// Links in the page's own markup, and in pages just made, get their real address.
export function realLinks(root) { if (P) root.querySelectorAll('a[href^="#"]').forEach(a => { const h = a.getAttribute('href'); if (P.pages[h.slice(1)]) a.setAttribute('href', url(h)); }); }

let told = () => {};
export function onMove(f) { told = f; addEventListener(P ? 'popstate' : 'hashchange', f); }
function put(h, how) {
  try { history[how](null, '', url(h)); } catch { return; }     // Safari refuses more than 100 changes in 30 seconds; the picture still moves
  setTimeout(told, 0);                                            // as hashchange does: afterwards, not at once
}
export const add = h => { P ? put(h, 'pushState') : location.hash = h; };
export const change = h => { P ? put(h, 'replaceState') : location.replace(h); };
// On arrival: old addresses such as /#page-kobe and /contact turn into the page's own.
export function settle() { if (P) history.replaceState(null, '', url(here())); }
// One canonical address for each page. Single pictures and days belong to the page of their series, the index to the front page.
export function canonical() {
  const l = P && document.querySelector('link[rel=canonical]'); if (l) l.href = 'https://www.gregorydiamondphotography.com' + (page(here().slice(1)) || '/');
}
