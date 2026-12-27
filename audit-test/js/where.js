// Where the picture files live. The site can run on a page at another address, so files are asked for by their full address.
// This test copy has no pictures of its own: it shows the ones in site/.
const ROOT = new URL('../../site/', import.meta.url).href, NEAR = '../site/';
export const at = u => ROOT + u;                                              // 'img/a.jpg' -> its full address
export const key = u => u.startsWith(ROOT) ? u.slice(ROOT.length) : u.startsWith(NEAR) ? u.slice(NEAR.length) : u;        // and back, to the short name the loader knows
