// A spiral of prints in WebGL. Each print is a strip bent round a cylinder; the page scroll turns the
// spiral so one print after another comes to the front. No library: one program, one strip, a texture a print.

const VS = `
attribute vec2 aP;
uniform mat4 uVP, uM;
uniform float uA, uY, uR, uW, uH, uVel;
varying vec2 vUv;
varying float vFace;
void main(){
  float a = uA + aP.x * (uW / uR) * (1.0 + abs(uVel) * 0.3);
  vec3 p = vec3(sin(a) * uR, uY + aP.y * uH + aP.x * uVel * 0.3, cos(a) * uR);
  gl_Position = uVP * uM * vec4(p, 1.0);
  vUv = aP + 0.5;
  vFace = cos(a);
}`;
const FS = `
precision mediump float;
uniform sampler2D uT;
uniform float uFocus, uAlpha, uLoaded;
uniform vec2 uB;
varying vec2 vUv;
varying float vFace;
void main(){
  vec2 uv = (vUv - uB) / (1.0 - 2.0 * uB);
  vec2 e = min(vUv - uB, 1.0 - uB - vUv);
  float inPhoto = smoothstep(0.0, 0.004, min(e.x, e.y));
  vec3 photo = mix(vec3(0.13), texture2D(uT, clamp(uv, 0.0, 1.0)).rgb, uLoaded);
  vec3 c = mix(vec3(0.97, 0.96, 0.93), photo, inPhoto);
  float depth = smoothstep(-1.0, 0.9, vFace);
  float lum = mix(mix(0.2, 0.92, depth * depth), 1.0, uFocus);
  gl_FragColor = vec4(c * lum * uAlpha, uAlpha);
}`;

// the title: a flat sheet of type on the spiral's axis, so prints pass behind it and in front of it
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

export function initHelix(canvas, names, opt = {}) {
  const attrs = { alpha: true, antialias: true, premultipliedAlpha: true };
  let gl = canvas.getContext('webgl2', attrs);
  const gl2 = !!gl;
  if (!gl) gl = canvas.getContext('webgl', attrs);
  if (!gl) return null;

  const N = names.length, SEG = 28, DA = 0.86, DY = 0.17, R = 1, W0 = 0.84, H0 = W0 * 0.5625;   // 16:9 prints
  const PW = 0.576, PH = 0.72, BD = 0.034 * W0, tall = opt.tall || [];   // 4:5 prints from vertical films; one paper border for both
  const TY = [-1.13, -1.3];   // where the title sheet stands on the axis: desktop, phone
  const still = !!opt.still;
  let prog, loc, buf, tex = [], loaded = new Float32Array(N), wanted = false;
  let f = 0, fT = 0, vel = 0, intro = still ? 1 : 0, introOn = still, introMs = 1500, mx = 0, my = 0, mxT = 0, myT = 0, t0 = 0;
  // the prints on show, in order: all of them, or one kind of film. Only a long run closes into a ring; a short one would show a print twice
  let order = names.map((_, i) => i), n = N, ring = n > 19;
  const at = c => order[((c % n) + n) % n], shown = c => ring || (c >= 0 && c < n);
  let W = 1, H = 1, VP = null, M = null, camZ = 3.5, wide = true;
  const titles = (opt.titles || []).map(t => t.toUpperCase());
  let prog2 = null, loc2 = null, tA = null, tB = null, tCur = '', tNext = '', tT = 1, tRatio = 0.1, tw = 4, tMode = '', tCv = null;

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
    for (const n of ['uVP', 'uM', 'uA', 'uY', 'uR', 'uW', 'uH', 'uVel', 'uT', 'uFocus', 'uAlpha', 'uLoaded', 'uB']) loc[n] = gl.getUniformLocation(prog, n);
    const v = [];
    for (let i = 0; i <= SEG; i++) { const x = i / SEG - 0.5; v.push(x, -0.5, x, 0.5); }
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(loc.uT, 0); gl.uniform2f(loc.uB, 0.034, 0.034 * (W0 / H0));
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    tex = names.map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([34, 34, 33, 255])); return t; });
    loaded = new Float32Array(N);
    if (prog2) { tA = gl.createTexture(); tB = gl.createTexture(); tMode = ''; }
    if (wanted) fetchAll();
  }
  // type is set on a 2D canvas and kept as an alpha texture; a phone gets the title on two lines
  function paint(texture, text) {
    const two = !wide, cw = opt.small ? 1024 : 2560;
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
    tMode = wide ? 'w' : 'n';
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
    wide = asp > 1.05;
    camZ = 3.55 + Math.max(0, 1.3 - asp) * 3.3;
    // the title takes nine tenths of what the screen shows at its depth
    tw = Math.min(5.2, 0.567 * (camZ + 0.36) * asp);
    VP = mul(persp(34 * Math.PI / 180, asp, 0.1, 40), trans(0, 0, -camZ));
  }
  const group = (now) => {
    const e = 1 - smooth(intro);
    const yaw = mx * 0.16 + (still ? 0 : Math.sin(now * 0.0003) * 0.018) + e * 1.5;
    return mul(trans(0, wide ? 0.13 : 0.2, 0), mul(rotX(0.34 + my * 0.07), rotY(yaw)));
  };
  // a 4:5 print grows upward from where a 16:9 print stands, so its foot stays clear of the title below
  const lift = (i, d) => tall[i] ? (PH - H0) * (1 + 0.16 * d.w) / 2 : 0;
  const card = (k) => {
    const rel = k - f, w = smooth(Math.max(0, 1 - Math.abs(rel))), e = 1 - smooth(intro);
    return { a: rel * DA, y: -rel * DY * (1 + e * 1.3), r: R * (1 + 0.12 * w) + e * (1.1 + 0.22 * Math.abs(rel)), w };
  };
  function frame(now, dt) {
    if (!prog || gl.isContextLost()) return;
    if (!t0) t0 = now;
    const k = still ? 1 : 1 - Math.exp(-dt / 95);
    f += (fT - f) * k; mx += (mxT - mx) * 0.06; my += (myT - my) * 0.06;
    if (introOn && intro < 1) intro = Math.min(1, intro + dt / introMs);
    for (let i = 0; i < N; i++) if (loaded[i] > 0 && loaded[i] < 1) loaded[i] = Math.min(1, loaded[i] + dt / 450);
    M = group(now);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (intro <= 0) return;
    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(loc.uM, false, new Float32Array(M));
    gl.uniform1f(loc.uVel, still ? 0 : vel); gl.uniform1f(loc.uAlpha, smooth(Math.min(1, intro * 1.6)));
    gl.activeTexture(gl.TEXTURE0);
    const lo = Math.floor(f) - 9, hi = Math.ceil(f) + 9;
    for (let c = lo; c <= hi; c++) {
      if (!shown(c)) continue;
      const i = at(c), d = card(c);
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.uniform1f(loc.uA, d.a); gl.uniform1f(loc.uY, d.y + lift(i, d)); gl.uniform1f(loc.uR, d.r);
      const pw = tall[i] ? PW : W0, ph = tall[i] ? PH : H0;
      gl.uniform1f(loc.uW, pw * (1 + 0.16 * d.w)); gl.uniform1f(loc.uH, ph * (1 + 0.16 * d.w)); gl.uniform2f(loc.uB, BD / pw, BD / ph);
      gl.uniform1f(loc.uFocus, d.w); gl.uniform1f(loc.uLoaded, loaded[i]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (SEG + 1));
    }
    if (prog2 && tNext) {
      if (tMode !== (wide ? 'w' : 'n')) repaint();
      if (tT < 1) tT = Math.min(1, tT + dt / 620);
      const e = 1 - Math.pow(1 - tT, 3);
      gl.useProgram(prog2);
      gl.uniformMatrix4fv(loc2.uVP, false, new Float32Array(VP)); gl.uniformMatrix4fv(loc2.uM, false, new Float32Array(M));
      gl.uniform3f(loc2.uPos, 0, wide ? TY[0] : TY[1], 0); gl.uniform2f(loc2.uSize, tw, tw * tRatio);
      gl.uniform1f(loc2.uT, e); gl.uniform1f(loc2.uAlpha, smooth(Math.max(0, Math.min(1, intro * 2.2 - 1.1))));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA);
      // on a wide screen prints pass in front of the title; on a narrow one it stays on top, where it can be read
      if (!wide) gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (SEG + 1)); gl.depthMask(true);
      gl.enable(gl.DEPTH_TEST);
    }
  }
  // which print is under a point of the screen: the nearest one that faces the viewer
  function pick(px, py) {
    if (!VP || !M) return null;
    const rc = canvas.getBoundingClientRect(), m = mul(VP, M);
    let best = null, bd = 1e9;
    for (let c = Math.floor(f) - 3; c <= Math.ceil(f) + 3; c++) {
      if (!shown(c)) continue;
      const d = card(c);
      if (Math.cos(d.a) < 0.25) continue;
      const p = [Math.sin(d.a) * d.r, d.y + lift(at(c), d), Math.cos(d.a) * d.r];
      const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      const sx = rc.left + (x / w * 0.5 + 0.5) * rc.width, sy = rc.top + (1 - (y / w * 0.5 + 0.5)) * rc.height;
      const half = (W0 * 0.5 / w) * (rc.height / 2) / Math.tan(17 * Math.PI / 180);
      const dist = Math.hypot(px - sx, py - sy);
      if (dist < half * 1.1 && dist < bd) { bd = dist; best = c; }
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
    // show only these prints (indices into names), from the first; they turn in again, quicker than at the start
    only(list) {
      order = list.length ? list.slice() : names.map((_, i) => i); n = order.length; ring = n > 19;
      f = fT = 0; vel = 0;
      if (!still && introOn) { intro = Math.min(intro, 0.3); introMs = 700; }
    },
    size: () => n,
    focus: () => f,
    pointer(x, y) { mxT = x; myT = y; },
    load() { if (!wanted) { wanted = true; fetchAll(); } },
    start() { introOn = true; },
    started: () => introOn,
    frame, resize, pick, title, repaint,
    typed: () => !!prog2,
  };
}
