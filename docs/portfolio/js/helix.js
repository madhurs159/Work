// A row of film prints in WebGL, laid out like a cover flow: the film in front faces you, the films either side
// turn away and step back, and the page scroll slides the row along. The print in front dissolves between its two
// stills when it is left there a while. No library: one program, one strip, a texture a still.

const VS = `
attribute vec2 aP;
uniform mat4 uVP, uM;
uniform vec3 uPos;
uniform float uYaw, uW, uH, uVel;
varying vec2 vUv;
varying float vSide;
void main(){
  // uPos is the middle of the print's foot; a fast slide bends it a little and leans it into the motion
  float x = aP.x * uW, y = (aP.y + 0.5) * uH + aP.x * uVel * 0.16 * uW;
  float z = -aP.x * aP.x * abs(uVel) * 0.5 * uW;
  float c = cos(uYaw), s = sin(uYaw);
  gl_Position = uVP * uM * vec4(uPos + vec3(x * c + z * s, y, -x * s + z * c), 1.0);
  vUv = aP + 0.5;
  vSide = aP.x * s;
}`;
const FS = `
precision mediump float;
uniform sampler2D uT, uT2;
uniform float uMix, uFocus, uAlpha, uLoaded, uDim;
uniform vec2 uB;
varying vec2 vUv;
varying float vSide;
void main(){
  vec2 uv = clamp((vUv - uB) / (1.0 - 2.0 * uB), 0.0, 1.0);
  vec2 e = min(vUv - uB, 1.0 - uB - vUv);
  float inPhoto = smoothstep(0.0, 0.004, min(e.x, e.y));
  vec3 photo = mix(vec3(0.13), mix(texture2D(uT, uv).rgb, texture2D(uT2, uv).rgb, uMix), uLoaded);
  vec3 c = mix(vec3(0.97, 0.96, 0.93), photo, inPhoto);
  // a print off to the side is dimmer, and darker along the edge that turns away
  float lum = mix(uDim, 1.0, uFocus) * (1.0 - 0.45 * clamp(vSide * 2.0, 0.0, 1.0));
  gl_FragColor = vec4(c * lum * uAlpha, uAlpha);
}`;

// the title: a flat sheet of type under the row
const VS2 = `
attribute vec2 aP;
uniform mat4 uVP, uM;
uniform vec3 uPos;
uniform vec2 uSize;
varying vec2 vUv;
void main(){
  gl_Position = uVP * uM * vec4(uPos + vec3(aP * uSize, 0.0), 1.0);
  vUv = aP + 0.5;
}`;
const FS2 = `
precision mediump float;
uniform sampler2D uA, uB;
uniform float uT, uAlpha;
uniform vec3 uCol;
varying vec2 vUv;
void main(){
  vec2 ua = vUv - vec2(0.0, uT * 0.8), ub = vUv + vec2(0.0, (1.0 - uT) * 0.8);
  float a = texture2D(uA, ua).a * step(0.0, ua.y) * (1.0 - smoothstep(0.0, 0.55, uT))
          + texture2D(uB, ub).a * step(ub.y, 1.0) * smoothstep(0.25, 1.0, uT);
  a *= uAlpha;
  gl_FragColor = vec4(uCol * a, a);
}`;

const persp = (fovy, asp, n, f) => { const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; };
const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const smooth = t => t * t * (3 - 2 * t);

const sstep = (a, b, x) => smooth(Math.max(0, Math.min(1, (x - a) / (b - a))));
// a print in front for a while: its first still for 3 s, a dissolve to the second, 3 s, and back
const cycle = ms => { const t = (ms / 1000) % 8; return t < 3 ? 0 : t < 4.2 ? smooth((t - 3) / 1.2) : t < 7 ? 1 : 1 - smooth(t - 7); };

// items: one a film, { stills: [name, name?], tall } (tall: its stills are 4:5, from a vertical film)
export function initHelix(canvas, items, opt = {}) {
  const attrs = { alpha: true, antialias: true, premultipliedAlpha: true };
  let gl = canvas.getContext('webgl2', attrs);
  const gl2 = !!gl;
  if (!gl) gl = canvas.getContext('webgl', attrs);
  if (!gl) return null;

  const N = items.length, SEG = 24, FOC = 1.12, ROT = 0.55, DIM = 0.48;
  const names = [...new Set(items.flatMap(it => it.stills.slice(0, 2)))];
  const t1 = items.map(it => names.indexOf(it.stills[0])), t2 = items.map(it => names.indexOf(it.stills[1] || it.stills[0]));
  const tall = items.map(it => !!it.tall);
  const still = !!opt.still;
  let prog, loc, buf, tex = [], loaded = new Float32Array(names.length), wanted = false;
  let f = 0, fT = 0, vel = 0, intro = still ? 1 : 0, introOn = still, introMs = 1500, mx = 0, my = 0, mxT = 0, myT = 0;
  // the films on show, in order: all of them, or one kind of film
  let order = items.map((_, i) => i), n = N;
  const at = c => order[Math.max(0, Math.min(n - 1, c))];
  const mixes = new Float32Array(N);
  let frontC = -1, frontT = 0;
  // U: the height of a 16:9 print, in world units; TK: how much taller a 4:5 print stands; base: the floor of the row
  let W = 1, H = 1, VP = null, M = null, camZ = 3.5, wide = true, two = false, VH = 2, U = 0.7, U0 = 0.7, TK = 1.25, base = -0.4, ty = -0.8;
  const titles = (opt.titles || []).map(t => t.toUpperCase());
  let prog2 = null, loc2 = null, tA = null, tB = null, tCur = '', tNext = '', tT = 1, tRatio = 0.1, tw = 4, tMode = '', tCv = null;
  const pw = i => tall[i] ? U * TK * 0.8 : U * 16 / 9, ph = i => tall[i] ? U * TK : U;

  function build() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
    const link = (vs, fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
      return p;
    };
    prog = link(VS, FS);
    prog2 = null;
    if (titles.length) try {
      prog2 = link(VS2, FS2); loc2 = {};
      for (const n of ['uVP', 'uM', 'uPos', 'uSize', 'uA', 'uB', 'uT', 'uAlpha', 'uCol']) loc2[n] = gl.getUniformLocation(prog2, n);
      gl.useProgram(prog2); gl.uniform1i(loc2.uA, 0); gl.uniform1i(loc2.uB, 1); gl.uniform3f(loc2.uCol, 0.984, 0.976, 0.957);
    } catch (e) { prog2 = null; }
    gl.useProgram(prog);
    loc = {};
    for (const n of ['uVP', 'uM', 'uPos', 'uYaw', 'uW', 'uH', 'uVel', 'uT', 'uT2', 'uMix', 'uFocus', 'uAlpha', 'uLoaded', 'uDim', 'uB']) loc[n] = gl.getUniformLocation(prog, n);
    const v = [];
    for (let i = 0; i <= SEG; i++) { const x = i / SEG - 0.5; v.push(x, -0.5, x, 0.5); }
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(loc.uT, 0); gl.uniform1i(loc.uT2, 2); gl.uniform1f(loc.uDim, DIM);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    tex = names.map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([34, 34, 33, 255])); return t; });
    loaded = new Float32Array(names.length);
    if (prog2) { tA = gl.createTexture(); tB = gl.createTexture(); tMode = ''; }
    if (wanted) fetchAll();
  }
  // type is set on a 2D canvas and kept as an alpha texture; an upright screen gets the title on two lines
  function paint(texture, text) {
    const cw = opt.small ? 1024 : 2560;
    const c = tCv || (tCv = document.createElement('canvas')), x = c.getContext('2d');
    const split = t => { const i = t.lastIndexOf(' '); return two && i > 0 ? [t.slice(0, i), t.slice(i + 1)] : [t]; };
    const font = px => { x.font = `900 expanded ${px}px Archivo, system-ui, sans-serif`; if ('fontStretch' in x) x.fontStretch = 'expanded'; if ('letterSpacing' in x) x.letterSpacing = (-0.02 * px).toFixed(2) + 'px'; };
    font(100);
    // one size for every title, set by the widest short line; a rare long line is set smaller on its own
    let mw = 1;
    for (const t of titles) for (const l of split(t)) if (l.length <= 13) mw = Math.max(mw, x.measureText(l).width);
    if (mw === 1) for (const t of titles) for (const l of split(t)) mw = Math.max(mw, x.measureText(l).width);
    const fit = l => Math.min(1, mw / x.measureText(l).width);
    const fs = Math.floor(100 * cw * 0.97 / mw), lines = split(text).map(l => [l, fit(l)]), lh = fs * 0.8, ch = Math.ceil((two ? 2 : 1) * lh + fs * 0.08);
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    x.clearRect(0, 0, cw, ch);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    lines.forEach(([l, k], i) => { font(Math.floor(fs * k)); x.fillText(l, cw / 2, fs * 0.75 + i * lh); });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    tRatio = ch / cw;
  }
  function repaint() {
    if (!prog2 || gl.isContextLost()) return;
    paint(tA, tT < 1 ? tCur : tNext || tCur); paint(tB, tNext || tCur);
    tMode = two ? 'n' : 'w';
  }
  function title(text, now) {
    if (!prog2) return;
    text = text.toUpperCase();
    if (!tCur || still || now) { tCur = tNext = text; tT = 1; repaint(); return; }
    if (text === tNext) return;
    tCur = tNext; tNext = text; tT = 0; repaint();
  }
  function fetchAll() {
    names.forEach((n, i) => {
      const im = new Image();
      im.onload = () => {
        if (gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, tex[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        loaded[i] = still ? 1 : 0.001;
      };
      im.src = 'img/' + n + (opt.small ? '-s' : '') + '.webp';
    });
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, opt.small ? 2 : 1.75);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    const asp = W / H;
    wide = asp > 1.05; two = asp < 0.8;
    camZ = 3.55 + Math.max(0, 1.3 - asp) * 3.3;
    VH = 2 * camZ * Math.tan(17 * Math.PI / 180);
    const VW = VH * asp;
    // a 16:9 print in front takes some two fifths of a wide screen and three quarters of an upright one
    TK = wide ? 1.18 : 1.6;
    U0 = U = Math.min(VH * 0.36, VW * (wide ? 0.44 : 0.74) * 0.5625 / FOC);
    tw = Math.min(5.2, VW * (wide ? 0.8 : 0.92));
    VP = mul(persp(34 * Math.PI / 180, asp, 0.1, 40), trans(0, 0, -camZ));
  }
  // from the top: the controls, the tallest print in front, a gap, the title; the stack sits in the middle of the room left
  const layout = () => {
    const top = VH / 2 - VH * (wide ? 0.25 : 0.31), bot = -VH / 2 + VH * (wide ? 0.08 : 0.09);
    const th = tw * tRatio, gap = VH * 0.035;
    // a window too short for the tallest print, the gap and the title gets smaller prints, never a title past the floor
    U = Math.min(U0, (top - bot - gap - th) / (TK * FOC));
    const tallH = U * TK * FOC;
    base = top - Math.max(0, top - bot - tallH - gap - th) / 2 - tallH;
    ty = base - gap - th / 2;
  };
  const group = (now) => mul(rotX(0.05 + my * 0.05), rotY(mx * 0.1 + (still ? 0 : Math.sin(now * 0.0003) * 0.012)));
  // where print c stands with print c0 at rest in front: x, z, turn
  const rest = (c, c0) => {
    const k = c - c0;
    if (!k) return [0, 0, 0];
    const s = Math.sign(k), a = Math.abs(k);
    const x1 = pw(at(c0)) * FOC / 2 + (wide ? 0.3 : 0.12) * U + pw(at(c0 + s)) * Math.cos(ROT) / 2;
    return [s * (x1 + (a - 1) * 0.8 * U), -(0.9 + (a - 1) * 0.5) * U, s * ROT];
  };
  // and between two rests, for the focus f; during the intro the row slides in from the right
  const place = c => {
    const c0 = Math.floor(f), t = smooth(f - c0), a = rest(c, c0), b = rest(c, c0 + 1);
    const d = Math.abs(c - f), w = smooth(Math.max(0, 1 - d)), e = 1 - smooth(intro);
    return {
      c, i: at(c), d, w, s: 1 + (FOC - 1) * w,
      x: a[0] + (b[0] - a[0]) * t + e * 2.4 * U * (1 + d * 0.5), z: a[1] + (b[1] - a[1]) * t, yaw: a[2] + (b[2] - a[2]) * t,
      alpha: (1 - sstep(1.6, 2.6, d)) * smooth(Math.min(1, intro * 1.4)),
    };
  };
  const near = () => { const out = []; for (let c = Math.max(0, Math.floor(f) - 3); c <= Math.min(n - 1, Math.ceil(f) + 3); c++) out.push(place(c)); return out; };
  function frame(now, dt) {
    if (!prog || gl.isContextLost()) return;
    const k = still ? 1 : 1 - Math.exp(-dt / 95);
    f += (fT - f) * k; mx += (mxT - mx) * 0.06; my += (myT - my) * 0.06;
    if (introOn && intro < 1) intro = Math.min(1, intro + dt / introMs);
    for (let i = 0; i < loaded.length; i++) if (loaded[i] > 0 && loaded[i] < 1) loaded[i] = Math.min(1, loaded[i] + dt / 450);
    M = group(now); layout();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (intro <= 0) return;
    const fc = Math.max(0, Math.min(n - 1, Math.round(f)));
    if (fc !== frontC) { frontC = fc; frontT = now; }
    const fi = at(fc), cyc = cycle(now - frontT);
    for (let i = 0; i < N; i++) { const tg = !still && i === fi && t2[i] !== t1[i] && loaded[t2[i]] >= 1 ? cyc : 0; mixes[i] += (tg - mixes[i]) * Math.min(1, dt / 240); }
    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(loc.uM, false, new Float32Array(M));
    gl.uniform1f(loc.uVel, still ? 0 : vel);
    // far prints first, so the faint ones blend over what is behind them
    for (const p of near().filter(p => p.alpha > 0.002).sort((a, b) => b.d - a.d)) {
      const i = p.i, w = pw(i) * p.s, h = ph(i) * p.s;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex[t2[i]]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[t1[i]]);
      gl.uniform3f(loc.uPos, p.x, base, p.z); gl.uniform1f(loc.uYaw, p.yaw);
      gl.uniform1f(loc.uW, w); gl.uniform1f(loc.uH, h); gl.uniform2f(loc.uB, 0.045 * U / pw(i), 0.045 * U / ph(i));
      gl.uniform1f(loc.uFocus, p.w); gl.uniform1f(loc.uAlpha, p.alpha); gl.uniform1f(loc.uLoaded, loaded[t1[i]]); gl.uniform1f(loc.uMix, mixes[i]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (SEG + 1));
    }
    // the title stands under the row, clear of every print
    if (prog2 && tNext) {
      if (tMode !== (two ? 'n' : 'w')) repaint();
      if (tT < 1) tT = Math.min(1, tT + dt / 620);
      const e = 1 - Math.pow(1 - tT, 3);
      gl.useProgram(prog2);
      gl.uniformMatrix4fv(loc2.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(loc2.uM, false, new Float32Array(M));
      gl.uniform3f(loc2.uPos, 0, ty, 0); gl.uniform2f(loc2.uSize, tw, tw * tRatio);
      gl.uniform1f(loc2.uT, e); gl.uniform1f(loc2.uAlpha, smooth(Math.max(0, Math.min(1, intro * 2.2 - 1.1))));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA);
      gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (SEG + 1)); gl.enable(gl.DEPTH_TEST);
    }
  }
  // which print is under a point of the screen: its four corners, projected; the one nearest the front wins
  function pick(px, py) {
    if (!VP || !M) return null;
    const rc = canvas.getBoundingClientRect(), m = mul(VP, M);
    const proj = (x, y, z) => { const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Q = m[3] * x + m[7] * y + m[11] * z + m[15]; return [rc.left + (X / Q * 0.5 + 0.5) * rc.width, rc.top + (1 - (Y / Q * 0.5 + 0.5)) * rc.height]; };
    const inside = q => { let sg = 0; for (let j = 0; j < 4; j++) { const [ax, ay] = q[j], [bx, by] = q[(j + 1) % 4], cr = (bx - ax) * (py - ay) - (by - ay) * (px - ax); if (cr) { if (sg && Math.sign(cr) !== sg) return false; sg = Math.sign(cr); } } return true; };
    let best = null, bd = 9;
    for (const p of near()) {
      if (p.alpha < 0.3) continue;
      const hw = pw(p.i) * p.s / 2, h = ph(p.i) * p.s, co = Math.cos(p.yaw), si = Math.sin(p.yaw);
      const q = [[-hw, 0], [hw, 0], [hw, h], [-hw, h]].map(([x, y]) => proj(p.x + x * co, base + y, p.z - x * si));
      if (inside(q) && p.d < bd) { bd = p.d; best = p.c; }
    }
    return best;
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); prog = null; });
  canvas.addEventListener('webglcontextrestored', () => { try { build(); resize(); } catch (e) { /* stays blank */ } });
  build(); resize();

  return {
    count: N,
    set(focus, v) { fT = focus; vel += (Math.max(-1, Math.min(1, v * 0.5)) - vel) * 0.12; },
    jump(focus) { f = fT = focus; },
    focus: () => f,
    pointer(x, y) { mxT = x; myT = y; },
    load() { if (!wanted) { wanted = true; fetchAll(); } },
    start() { introOn = true; },
    started: () => introOn,
    frame, resize, pick, title, repaint,
    typed: () => !!prog2,
    // show only these films (indices into items), from the first; the row slides in again, quicker than at the start
    only(list) {
      order = list.length ? list.slice() : items.map((_, i) => i); n = order.length;
      f = fT = 0; vel = 0; frontC = -1;
      if (!still && introOn) { intro = Math.min(intro, 0.3); introMs = 700; }
    },
    size: () => n,
  };
}
