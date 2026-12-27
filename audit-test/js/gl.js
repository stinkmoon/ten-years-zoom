// Draws pictures. Two ways to do the same thing: on the graphics card (WebGL 2), where all 2,163 days are one
// call, and on a plain canvas for browsers that refuse the first. Both take the same quads, in device pixels.

const VS = `#version 300 es
layout(location=0) in vec2 p;
layout(location=1) in vec4 r;      // where on the screen: x, y, w, h
layout(location=2) in vec4 s;      // which part of the file, 0 to 1
layout(location=3) in float a;
uniform vec2 V; uniform vec2 T;    // size of the screen, size of the file
out vec2 at; out vec2 uv; flat out vec2 size; flat out vec4 lim; flat out float alpha;
void main() {
  vec2 pos = r.xy - 1. + p * (r.zw + 2.);
  at = pos - r.xy; size = r.zw; alpha = a;
  uv = s.xy + at / r.zw * s.zw;
  vec2 edge = min(.5 * max(vec2(1.), s.zw * T / r.zw), s.zw * T * .25) / T;   // never read the neighbour in a sheet
  lim = vec4(s.xy + edge, s.xy + s.zw - edge);
  gl_Position = vec4(pos / V * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 at; in vec2 uv; flat in vec2 size; flat in vec4 lim; flat in float alpha;
uniform sampler2D img; out vec4 o;
void main() {
  vec2 d = clamp(min(at, size - at) + .5, 0., 1.);                            // soft edges at any fraction of a pixel, so slow moves glide
  float c = d.x * d.y * alpha;
  o = vec4(texture(img, clamp(uv, lim.xy, lim.zw), -.6).rgb * c, c);
}`;

export class Card {
  constructor(canvas, lost) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.data = new Float32Array(9 * 6000); this.runs = []; this.n = 0;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.dead = false; this.setup(); lost(); });
    this.setup();
  }
  setup() {
    const { gl } = this, make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, VS)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.uV = gl.getUniformLocation(p, 'V'); this.uT = gl.getUniformLocation(p, 'T');
    const corner = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corner); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (const k of [1, 2, 3]) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
  }
  // Hands the file over to the graphics card and lets go of the copy in memory.
  load(f) {
    const { gl } = this, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    f.tex = t; f.img.close?.(); f.img = null; this.bound = null;
  }
  drop(f) { if (f.tex) this.gl.deleteTexture(f.tex); f.tex = null; }
  // a: 1 for a plain ground, 0 for none, where the sky behind the wall shows (see dusk.js).
  begin(r, g, b, a = 1) {
    const { gl, canvas } = this; this.n = 0; this.runs.length = 0;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(r / 255 * a, g / 255 * a, b / 255 * a, a); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  quad(f, sx, sy, sw, sh, x, y, w, h, a) {
    let run = this.runs[this.runs.length - 1];
    if (!run || run.f !== f) this.runs.push(run = { f, from: this.n, n: 0 });
    if ((this.n + 1) * 9 > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    const d = this.data, k = this.n * 9;
    d[k] = x; d[k + 1] = y; d[k + 2] = w; d[k + 3] = h; d[k + 4] = sx / f.w; d[k + 5] = sy / f.h; d[k + 6] = sw / f.w; d[k + 7] = sh / f.h; d[k + 8] = a;
    this.n++; run.n++;
  }
  end() {
    const { gl } = this; if (!this.n || this.dead) return;
    gl.uniform2f(this.uV, this.canvas.width, this.canvas.height);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * 9), gl.DYNAMIC_DRAW);
    for (const { f, from, n } of this.runs) {
      if (this.bound !== f.tex) { gl.bindTexture(gl.TEXTURE_2D, f.tex); this.bound = f.tex; gl.uniform2f(this.uT, f.w, f.h); }
      const o = from * 36; gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, o); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, o + 16); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 36, o + 32);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    this.bound = null;
  }
}

export class Plain {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); }
  load(f) { f.tex = f.img; }
  drop(f) { f.img?.close?.(); f.img = f.tex = null; }
  begin(r, g, b, a = 1) { const c = this.ctx; c.globalAlpha = 1; c.imageSmoothingQuality = 'medium'; if (!a) return c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.fillStyle = `rgb(${r}, ${g}, ${b})`; c.fillRect(0, 0, this.canvas.width, this.canvas.height); }
  quad(f, sx, sy, sw, sh, x, y, w, h, a) { const c = this.ctx; c.globalAlpha = a; c.drawImage(f.tex, sx, sy, sw, sh, x, y, w, h); }
  end() { this.ctx.globalAlpha = 1; }
}

export function renderer(canvas, lost) { try { return new Card(canvas, lost); } catch { return new Plain(canvas); } }
