// Where the picture files live. The site can run on a page at another address, so files are asked for by their full address.
const ROOT = new URL('../', import.meta.url).href;
export const at = u => ROOT + u;                                              // 'img/a.jpg' -> its full address
export const key = u => u.startsWith(ROOT) ? u.slice(ROOT.length) : u;        // and back, to the short name the loader knows
