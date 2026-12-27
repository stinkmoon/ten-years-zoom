// The Venice sunsets hang in the dark. When that series opens, the white of the whole site turns into a night sky that keeps moving,
// and it turns back in the same way when you leave.
//
// There is one sky, on a canvas behind everything: the wall and the series page lie on it, so nothing changes between the two.
// The page behind it carries the plain colour. A look is [red, green, blue, sky]: that plain colour, and how much of the sky there is, 0 to 1.
// On the wall the look comes with the move itself (wall.js), so it can be stopped, dragged and turned round like the move. On a page it runs by the clock.

export const DUSK = 'sunsets-in-venice', DEEP = [13, 10, 18], DAY = [255, 255, 255];
// Four colours from each of the eleven evenings, in the order of the pictures: from high in the sky down to the last light. Hues measured
// in the photographs, then set as dark as night, so that white words can be read on all of them.
const SKIES = [
  ['2b0f1f', '57202a', '7a2f22', '8a401c'], ['1a1f3d', '3d2748', '6b3048', '833f34'], ['0a2138', '14364f', '2a4a63', '6a4038'], ['0b2340', '2b3350', '6b3a38', '86472a'],
  ['231a45', '44275a', '3a2f66', '7c3a58'], ['221538', '5a1730', '86262a', '8c3a1e'], ['08223f', '17365a', '3a3a58', '804420'], ['0a2036', '1b3048', '4a3440', '84481f'],
  ['1c1426', '4c121f', '7d1e22', '8c3518'], ['351b33', '602f3c', '7d3c38', '86482a'], ['1a2140', '4e1f3a', '802830', '8a3c20'],
].map(s => s.flatMap(h => [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16) / 255)));
const EVENING = 13000;                        // how long the sky takes from one evening to the next

const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, k) => lerp(v, b[k], t)), css = c => `rgb(${c.slice(0, 3).map(Math.round).join(', ')})`;
// The words in both lights: name, by day, by night.
const WORDS = [['--ink', [22, 24, 28], [255, 255, 255]], ['--soft', [90, 94, 102], [214, 208, 216]], ['--count', [65, 69, 77], [222, 217, 224]], ['--line', [217, 219, 223], [84, 74, 92]]];

const VS = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 V; uniform float t; uniform vec3 c[4]; uniform vec3 deep; out vec4 o;
void main() {
  vec2 q = vec2(gl_FragCoord.x, V.y - gl_FragCoord.y) / V;          // 0 to 1, from the top left
  float x = q.x * clamp(V.x / V.y, .6, 1.9);
  // The bands bend slowly, each at its own pace, so the pattern never visibly starts again.
  float w = .105 * sin(x * 1.9 + t * .21) + .075 * sin(x * 3.1 - t * .16 + 1.7) + .05 * sin(x * 1.3 + q.y * 4.2 + t * .27);
  float y = q.y + w, lean = .5 + .5 * sin(x * 1.45 - t * .12 + q.y * 1.6);
  vec3 a = mix(c[0], c[1], smoothstep(.02, .46, y + .16 * (lean - .5)));
  a = mix(a, c[2], smoothstep(.34, .76, y + .42 * (lean - .5)));
  a = mix(a, c[3], smoothstep(.56, .98, y + .3 * (lean - .5)) * (.3 + .7 * lean));
  a = mix(deep, a, smoothstep(-.12, .3, q.y) * (1. - .55 * smoothstep(.86, 1.06, q.y)));      // night at the top, where the screen ends, and the ground below
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));      // a grain finer than one step of colour: no bands
  o = vec4(a + (n - .5) / 255., 1.);
}`;

let room = null, canvas = null, gl = null, at = {}, raf = 0, before = 0, clock = 0, sky = null, near = -1, now = [...DAY, 0], run = 0;

function build() {
  room = document.createElement('div'); room.className = 'dusk-room'; room.setAttribute('aria-hidden', 'true'); canvas = document.createElement('canvas'); room.append(canvas); document.body.prepend(room);
  try { setup(); } catch { gl = null; }       // without WebGL a still gradient stands there: see site.css
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); canvas.addEventListener('webglcontextrestored', () => { setup(); paint(); });
  addEventListener('resize', () => now[3] && paint()); addEventListener('scroll', () => root.classList.toggle('sunk', scrollY > 6), { passive: true }); document.addEventListener('visibilitychange', () => { before = 0; });
}
function setup() {
  const g = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!g) return;
  const p = g.createProgram(); for (const [type, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return; g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  at = Object.fromEntries(['V', 't', 'c', 'deep'].map(n => [n, g.getUniformLocation(p, n)])); gl = g;
}
// The colours of this moment: the evenings one after the other, or the one evening whose picture is open.
function goal() {
  if (near >= 0) return SKIES[near]; const e = clock / EVENING, i = Math.floor(e); return mix(SKIES[i % SKIES.length], SKIES[(i + 1) % SKIES.length], smooth(e - i));
}
function paint() {
  if (!gl) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  const k = Math.min(1, Math.sqrt(2.4e6 / (w * h))), W = Math.round(w * k), H = Math.round(h * k); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.viewport(0, 0, W, H); gl.uniform2f(at.V, W, H); gl.uniform1f(at.t, clock / 1000 + 40); gl.uniform3fv(at.c, sky); gl.uniform3fv(at.deep, DEEP.map(v => v / 255)); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// About thirty times a second, which is plenty for something this slow. It stops when the sky is gone, and with the browser tab.
function turn(t) {
  raf = requestAnimationFrame(turn); if (before && t - before < 30) return; const dt = before ? Math.min(100, t - before) : 0; before = t;
  clock = (clock + dt) % (EVENING * SKIES.length * 1000); sky = mix(sky, goal(), 1 - Math.exp(-dt / 900)); paint();
}

// Put a look on the whole page. open: the number of the sunset that is open, or -1.
export function wear(look, open = -1) {
  const a = look[3], had = now[3] > 0; now = a > .002 ? [...look] : [...look.slice(0, 3), 0]; if (!now[3] && !had) return;
  if (!now[3]) {
    cancelAnimationFrame(raf); raf = 0; for (const [n] of WORDS) root.style.removeProperty(n); root.style.removeProperty('--paper'); root.style.removeProperty('--ground');
    root.classList.remove('dusk', 'night'); canvas.width = canvas.height = 1; return;
  }
  if (!room) build(); if (near !== open) { near = open; if (calm.matches && sky) { sky = goal(); paint(); } }
  if (!had) { root.classList.add('dusk'); sky = goal(); before = 0; paint(); if (!calm.matches) raf = requestAnimationFrame(turn); }
  room.style.opacity = a > .998 ? '' : a.toFixed(3);
  const light = lerp(.299 * look[0] + .587 * look[1] + .114 * look[2], 45, a), k = smooth((150 - light) / 40);      // the words change over quickly, half way
  for (const [n, day, night] of WORDS) root.style.setProperty(n, css(mix(day, night, k))); root.style.setProperty('--paper', css(look)); root.style.setProperty('--ground', css(look));
  root.classList.toggle('night', k > .5);
}
export const look = () => [...now];
export const LOOKS = { day: [...DAY, 0], dusk: [...DEEP, 1] };
// On the ordinary pages: to dusk, or back to white, from whatever there is now.
export function become(dusk, cut) {
  halt(); const to = dusk ? LOOKS.dusk : LOOKS.day, from = look(); if (!now[3]) from.splice(0, 3, ...DAY); if (cut || calm.matches || !dusk && !now[3]) return wear(to);
  let t0 = 0; const step = t => { t0 ||= t; const u = clamp((t - t0) / 900, 0, 1); run = u < 1 ? requestAnimationFrame(step) : 0; wear(mix(from, to, smooth(u))); }; run = requestAnimationFrame(step);
}
export function halt() { cancelAnimationFrame(run); run = 0; }
