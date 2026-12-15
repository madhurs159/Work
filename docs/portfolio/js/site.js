// Madhur portfolio: one animation loop drives everything that follows the scroll or the pointer.
import { initHelix } from './helix.js';

// CLIENT FILE: where a quote request goes. WhatsApp number with country code, digits only (for example
// "9198XXXXXXXX"), or an email address. With both empty the form says plainly that nothing was sent.
const SITE = { whatsapp: '919717297059', email: 'madhurs159@gmail.com' };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const phone = () => innerWidth <= 760;
const subs = [];      // (scrollY, velocity px/ms, dt ms, now) each frame
const onResize = [];

/* ---------- timecode: one pixel scrolled is one frame at 24 fps ---------- */
const tc = $('[data-tc]');
let lastTc = -1;
subs.push(y => {
  const fr = Math.max(0, Math.round(y));
  if (fr === lastTc) return; lastTc = fr;
  const p = n => String(n).padStart(2, '0');
  tc.textContent = `${p(Math.floor(fr / 86400))}:${p(Math.floor(fr / 1440) % 60)}:${p(Math.floor(fr / 24) % 60)}:${p(fr % 24)}`;
});
const slate = $('[data-slate]');
const slateIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) slate.textContent = 'SC ' + e.target.dataset.scene; }), { rootMargin: '-50% 0px -50% 0px' });
$$('[data-scene]').forEach(s => slateIO.observe(s));

// the mark and the nav step out of the way on the way down and come back on the way up
const hud = $('.hud');
let hudOff = false;
subs.push((y, v) => {
  const off = y > 140 && (v > 0.06 ? true : v < -0.06 ? false : hudOff);
  if (off !== hudOff) { hudOff = off; hud.classList.toggle('off', off); }
});

/* ---------- hero ---------- */
const hero = $('#hero'), stage = $('.hero__stage'), nameEl = $('[data-name]'), cut = $('[data-cut]');
let restW = 125;
function fit() {
  restW = phone() ? 62 : 125;
  stage.style.setProperty('--w', restW);
  // measured on a copy, so a letter that is still coming in does not count
  const probe = document.createElement('span');
  probe.className = 'name'; probe.textContent = nameEl.textContent;
  probe.style.cssText = `position:absolute;visibility:hidden;font-size:100px;--w:${restW}`;
  stage.append(probe);
  const w = probe.offsetWidth;
  probe.remove();
  if (w) hero.style.setProperty('--name-fs', (100 * hero.clientWidth * (phone() ? 0.93 : 0.95) / w).toFixed(2) + 'px');
}
onResize.push(fit);
function glitch(el) {
  if (RM) return;
  el.classList.remove('glitch'); void el.offsetWidth; el.classList.add('glitch');
  setTimeout(() => el.classList.remove('glitch'), 470);
}
(async function heroIn() {
  const img = $('.cut__img', cut);
  const ready = Promise.all([document.fonts ? document.fonts.ready : 0, img.decode ? img.decode().catch(() => {}) : 0]);
  await Promise.race([ready, new Promise(r => setTimeout(r, 1800))]);
  fit();
  if (!RM) {
    const from = phone() ? 125 : 62;
    $$('i', nameEl).forEach((l, i) => {
      const a = l.animate([{ opacity: 0, fontStretch: from + '%', transform: 'translateY(.22em)' }, { opacity: 1, fontStretch: restW + '%', transform: 'none' }], { duration: 950, delay: 80 + i * 60, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' });
      a.finished.then(() => a.cancel(), () => {});
    });
    setTimeout(() => glitch(cut), 1500);
  }
  hero.classList.add('on');
  if (document.fonts) document.fonts.ready.then(() => { fit(); onResize.forEach(f => f !== fit && f()); });
})();

let tx = 0, ty = 0, cx = 0, cy = 0, lastSp = '', lastW = '', lastT = '';
if (FINE && !RM) {
  hero.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });
  hero.addEventListener('pointerleave', () => { tx = ty = 0; });
}
subs.push(y => {
  const h = hero.offsetHeight;
  if (y > h + 200) return;
  const sp = clamp(y / h).toFixed(3);
  if (sp !== lastSp) { lastSp = sp; hero.style.setProperty('--sp', sp); }
  if (!phone() && !RM) { const w = (125 - sp * 63).toFixed(1); if (w !== lastW) { lastW = w; stage.style.setProperty('--w', w); } }
  cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
  const t = `rotateY(${(cx * 7).toFixed(2)}deg) rotateX(${(-cy * 5).toFixed(2)}deg)`;
  if (t !== lastT) { lastT = t; stage.style.transform = t; }
});

// the cut-out can be picked up and thrown back; a click reprints it and changes the sticker's colour
const stickers = ['var(--red)', 'var(--yellow)', 'var(--blue)', 'var(--ink)'];
let si = 0, moved = 0, lastGl = 0;
cut.addEventListener('click', () => {
  if (moved > 8) return;
  si = (si + 1) % stickers.length;
  cut.style.setProperty('--sticker', stickers[si]);
  glitch(cut);
});
if (FINE) {
  let drag = null, px = 0, py = 0, vx = 0, vy = 0, ox = 0, oy = 0;
  cut.addEventListener('pointerenter', () => { const n = performance.now(); if (n - lastGl > 1600 && !drag) { lastGl = n; glitch(cut); } });
  cut.addEventListener('pointerdown', e => { if (e.button) return; moved = 0; drag = { x: e.clientX - ox, y: e.clientY - oy, sx: e.clientX, sy: e.clientY }; cut.setPointerCapture(e.pointerId); cut.classList.add('grab'); });
  cut.addEventListener('pointermove', e => { if (!drag) return; px = e.clientX - drag.x; py = e.clientY - drag.y; moved = Math.max(moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy)); });
  const end = () => { if (!drag) return; drag = null; px = py = 0; cut.classList.remove('grab'); };
  cut.addEventListener('pointerup', end); cut.addEventListener('pointercancel', end);
  subs.push((y, v, dt) => {
    const k = drag ? 300 : 120, c = drag ? 34 : 13, s = Math.min(dt, 32) / 1000;
    vx += ((px - ox) * k - vx * c) * s; vy += ((py - oy) * k - vy * c) * s; ox += vx * s; oy += vy * s;
    if (!drag && Math.abs(ox) + Math.abs(oy) + Math.abs(vx) + Math.abs(vy) < 0.08) { if (cut.style.translate) { cut.style.translate = ''; cut.style.rotate = ''; ox = oy = vx = vy = 0; } return; }
    cut.style.translate = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
    cut.style.rotate = `${clamp(ox * 0.02, -9, 9).toFixed(2)}deg`;
  });
}

/* ---------- band: two rows of type that run with the scroll, a cut-out that drifts ---------- */
const band = $('#band'), bandCut = $('[data-glitch]');
let bandTop = 0, bandH = 1, lastBp = '';
onResize.push(() => { bandTop = band.offsetTop; bandH = band.offsetHeight; });
subs.push(y => {
  if (RM) return;
  const bp = clamp((y + innerHeight - bandTop) / (innerHeight + bandH)) - 0.5;
  const s = bp.toFixed(3);
  if (s !== lastBp) { lastBp = s; band.style.setProperty('--bp', s); }
});
if (bandCut) {
  new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { glitch(bandCut); io.disconnect(); } }), { threshold: 0.5 }).observe(bandCut);
  if (FINE) bandCut.addEventListener('pointerenter', () => glitch(bandCut));
}
$$('[data-marq]').forEach(m => {
  const t = $('.marq__t', m), dir = +m.dataset.marq, unit = t.innerHTML;
  let w = 1, x = 0, vis = false, way = 1;
  const measure = () => { t.innerHTML = unit + unit; w = t.scrollWidth / 2 || 1; let n = 2; while (w * (n - 1) < innerWidth + 60 && n < 10) { t.insertAdjacentHTML('beforeend', unit); n++; } };
  onResize.push(measure);
  new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; })).observe(m);
  subs.push((y, v, dt) => {
    if (!vis || RM) return;
    if (Math.abs(v) > 0.03) way = v > 0 ? 1 : -1;
    x = (x - dir * way * (60 + Math.min(Math.abs(v) * 900, 1700)) * dt / 1000) % w;
    if (x < 0) x += w;
    t.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0) skewX(${clamp(v * -5, -9, 9).toFixed(2)}deg)`;
  });
});

/* ---------- things that come in once ---------- */
if ('IntersectionObserver' in window && !RM) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.16, rootMargin: '0px 0px -7% 0px' });
  $$('[data-rv]').forEach(el => io.observe(el));
} else $$('[data-rv]').forEach(el => el.classList.add('in'));

/* ---------- prints tilt toward a mouse ---------- */
if (FINE && !RM) $$('[data-tilt]').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.classList.add('tilting');
    el.style.setProperty('--rx', (-(((e.clientY - r.top) / r.height) - 0.5) * 9).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((((e.clientX - r.left) / r.width) - 0.5) * 11).toFixed(2) + 'deg');
  });
  el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
});

/* ---------- the films: a player on the page ---------- */
// Another site's player cannot load inside a framed preview, so there a film's link opens it on YouTube.
const FRAMED = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
const player = $('[data-player]');
// a film plays here when it is on YouTube (data-yt), Google Drive (data-gd) or a file of this site (data-src, it plays in a framed preview too); data-v marks a vertical film
function play(a) {
  const { yt, gd, src } = a.dataset, title = a.dataset.title || a.textContent.trim();
  if (!player || (FRAMED && !src) || typeof player.showModal !== 'function') return false;
  const box = $('[data-player-frame]', player);
  let f;
  if (src) {
    f = document.createElement('video');
    f.src = src; f.poster = src.replace(/\.mp4$/, '.webp'); f.controls = true; f.autoplay = true; f.playsInline = true;
  } else {
    f = document.createElement('iframe');
    f.src = yt ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yt) + '?autoplay=1&rel=0&playsinline=1' : 'https://drive.google.com/file/d/' + encodeURIComponent(gd) + '/preview';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
  }
  f.title = title;
  box.replaceChildren(f);
  if (src) f.play().catch(() => {});   // started inside the click, so phones let it play with sound
  player.classList.toggle('player--v', a.hasAttribute('data-v'));
  $('[data-player-ttl]', player).textContent = title;
  const out = $('[data-player-out]', player);
  out.href = a.href; out.textContent = 'Open on ' + (/linkedin\.com/.test(a.href) ? 'LinkedIn' : yt ? 'YouTube' : 'Google Drive');
  player.showModal();
  featSync();
  return true;
}
if (player) {
  player.addEventListener('close', () => { $('[data-player-frame]', player).replaceChildren(); featSync(); });
  player.addEventListener('click', e => { if (e.target === player) player.close(); });
  $('[data-player-close]', player).addEventListener('click', () => player.close());
}
document.addEventListener('click', e => {
  const a = e.target.closest ? e.target.closest('a[data-yt],a[data-gd],a[data-src]') : null;
  if (a && play(a)) e.preventDefault();
});

/* ---------- 03 the featured film: a silent loop while it is on screen, with a pause button ---------- */
const featV = $('[data-feat-video]'), featB = $('[data-feat-pause]');
let featOn = !RM, featSeen = false;   // under reduced motion it waits for a press
function featSync() {
  if (!featV) return;
  if (featOn && featSeen && !(player && player.open)) featV.play().catch(() => {}); else featV.pause();
  featB.textContent = featOn ? 'Pause' : 'Play';
}
if (featV) {
  new IntersectionObserver(es => es.forEach(e => { featSeen = e.isIntersecting; featSync(); }), { threshold: 0.2 }).observe(featV);
  featB.addEventListener('click', () => { featOn = !featOn; featSync(); });
  featSync();
}

/* ---------- the work: a spiral of stills from the films ---------- */
const work = $('#work'), cvs = $('[data-helix]');
// each film's link says where it plays (see play); data-tall: its stills are 4:5
const kinds = $$('[data-work-list] > li').map(li => ({ li, cat: li.dataset.cat, t: $('h3', li).textContent, m: $('p', li).textContent, a: $('a', li), tall: li.hasAttribute('data-tall'), shots: li.dataset.shots.split(' ') }));
const shots = [];
kinds.forEach((k, ki) => k.shots.forEach(n => shots.push({ n, kind: ki, tall: k.tall })));
const pad2 = n => String(n).padStart(2, '0');
// the buttons over the spiral show one kind of film: view holds its prints, vk its films
let view = shots.map((_, i) => i), vk = kinds.map((_, i) => i);
const showCount = () => $$('[data-work-count]').forEach(el => { el.textContent = pad2(vk.length); });
work.style.setProperty('--n', shots.length);
showCount();
// without the spiral, the buttons filter the cards
let workCat = cat => { kinds.forEach(k => { k.li.hidden = !(cat === 'all' || k.cat === cat); }); };
let helix = null;
try { helix = initHelix(cvs, shots.map(s => s.n), { small: phone(), still: RM, titles: [...new Set(kinds.map(k => k.t))], tall: shots.map(x => x.tall) }); } catch (e) { helix = null; }
if (helix) {
  document.documentElement.classList.add('gl');
  const typed = helix.typed();
  if (typed) { document.documentElement.classList.add('gl-type'); if (document.fonts) document.fonts.ready.then(() => helix.repaint()); }
  let N = shots.length, ticks = [];
  const ttl = $('[data-work-ttl]'), meta = $('[data-work-meta]'), num = $('[data-work-n]'), scale = $('[data-work-scale]'), playA = $('[data-work-play]'), playL = $('[data-work-play-label]');
  const setTicks = () => { scale.innerHTML = '<i></i>'.repeat(N); ticks = $$('i', scale); };
  setTicks();
  let top = 0, total = 1, seen = false, near = false, cur = -1, kind = -1, token = 0;
  const measure = () => { top = work.offsetTop; total = Math.max(1, work.offsetHeight - innerHeight); helix.resize(); };
  onResize.push(measure);
  const setKind = ki => {
    const k = kinds[ki], my = ++token;
    num.textContent = pad2(vk.indexOf(ki) + 1); meta.textContent = k.m;
    const src = k.a, here = !!(src.dataset.yt || src.dataset.gd || src.dataset.src);
    playA.href = src.href; playA.dataset.title = k.t;
    for (const n of ['yt', 'gd', 'v', 'src']) { if (src.dataset[n] != null) playA.dataset[n] = src.dataset[n]; else delete playA.dataset[n]; }
    playL.textContent = here ? 'Play the film' : 'Watch on Instagram';
    playA.setAttribute('aria-label', here ? 'Play ' + k.t : 'Watch ' + k.t + ' on Instagram');
    if (kind >= 0 && kinds[kind].t === k.t) return;   // the next film of the same client keeps its title
    ttl.getAnimations().forEach(a => a.cancel());
    if (typed) { ttl.textContent = k.t; helix.title(k.t, kind < 0); return; }
    if (RM || kind < 0) { ttl.textContent = k.t; return; }
    ttl.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.then(() => {
      if (my !== token) return;
      ttl.textContent = k.t;
      ttl.getAnimations().forEach(a => a.cancel());
      ttl.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.23,1,.32,1)' });
    }, () => {});
  };
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) helix.load(); }), { rootMargin: '130% 0px' }).observe(work);
  new IntersectionObserver(es => es.forEach(e => { near = e.isIntersecting; })).observe(work);
  const ready = () => { if (!seen) { seen = true; helix.load(); helix.start(); work.classList.add('gl-ready'); } };
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) ready(); }), { rootMargin: '-45% 0px -45% 0px' }).observe(work);
  work.addEventListener('focusin', ready);   // a key that reaches the buttons shows them at once
  subs.push((y, v, dt, now) => {
    if (!near) return;
    helix.set(clamp((y - top) / total) * (N - 1), v);
    helix.frame(now, dt);
    const c = clamp(Math.round(helix.focus()), 0, N - 1);
    if (c !== cur) {
      cur = c; ticks.forEach((t, i) => t.classList.toggle('on', i === c));
      const ki = shots[view[c]].kind;
      if (ki !== kind) { setKind(ki); kind = ki; }
    }
  });
  if (FINE && !RM) {
    work.addEventListener('pointermove', e => helix.pointer(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5));
    work.addEventListener('pointerleave', () => helix.pointer(0, 0));
  }
  // a sideways drag scrubs the spiral; a click on a print brings it to the front, and on the front print plays its film
  let d = null;
  const front = (x, y) => { const k = helix.pick(x, y); return k != null && k === Math.round(helix.focus()) ? k : null; };
  cvs.addEventListener('pointermove', e => { if (!d) cvs.dataset.cur = front(e.clientX, e.clientY) != null ? 'PLAY' : 'DRAG'; });
  cvs.addEventListener('pointerdown', e => { if (e.button) return; d = { x: e.clientX, moved: 0 }; cvs.classList.add('grab'); });
  addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x; d.x = e.clientX; d.moved += Math.abs(dx); if (dx) scrollBy({ top: -dx * (phone() ? 3.2 : 1.7), behavior: 'instant' }); });
  const up = e => {
    if (!d) return;
    if (d.moved < 6 && e.type === 'pointerup') {
      const k = helix.pick(e.clientX, e.clientY);
      if (k != null && k === Math.round(helix.focus())) playA.click();
      else if (k != null && k >= 0 && k < N) scrollTo({ top: top + (N > 1 ? k / (N - 1) : 0) * total + 1, behavior: RM ? 'instant' : 'smooth' });
    }
    d = null; cvs.classList.remove('grab');
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // one kind of film: the spiral holds only its prints, shortens to fit them, and starts again from the first
  workCat = cat => {
    view = []; shots.forEach((s, i) => { if (cat === 'all' || kinds[s.kind].cat === cat) view.push(i); });
    vk = [...new Set(view.map(i => shots[i].kind))];
    N = view.length; work.style.setProperty('--n', N); showCount(); setTicks();
    helix.only(view); measure();
    cur = -1; kind = -1;
    scrollTo({ top, behavior: 'instant' });
  };
}

/* ---------- kinds of film: the buttons over the spiral and over the index ---------- */
const filmsG = $('[data-films]');
const filmsCat = cat => {
  $$('.films__c', filmsG).forEach(g => {
    const on = cat === 'all' || g.dataset.cat === cat;
    if (on && g.hidden && !RM) g.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' });
    g.hidden = !on;
  });
  filmsG.classList.toggle('one', cat !== 'all');
};
$$('[data-cats]').forEach(bar => {
  const isWork = bar.dataset.cats === 'work', btns = $$('button', bar);
  // each button counts its films, so the numbers stay true as films are added
  btns.forEach(b => {
    const c = b.dataset.cat, n = isWork ? kinds.filter(k => c === 'all' || k.cat === c).length
      : $$('.films__c', filmsG).filter(g => c === 'all' || g.dataset.cat === c).reduce((a, g) => a + $$('li', g).length, 0);
    $('b', b).textContent = pad2(n);
  });
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    (isWork ? workCat : filmsCat)(b.dataset.cat);
  });
});

/* ---------- camera x AI: one frame, twice ---------- */
const fig = $('[data-split]');
if (fig) {
  const cv = $('canvas', fig), ctx = cv.getContext('2d'), range = $('input', fig), stepEl = $('[data-step]', fig), W = cv.width, H = cv.height, STEPS = 30;
  const off = document.createElement('canvas'), octx = off.getContext('2d', { willReadFrequently: true });
  const img = new Image();
  let ready = false, s = 0.5, k = STEPS, timer = 0, ran = false;
  const draw = () => {
    if (!ready) return;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(img, 0, 0, W, H);
    const x = Math.round(s * W), t = k / STEPS, b = Math.round(120 * Math.pow(1 - t, 2.2));
    if (b > 1 && x < W) {
      const bw = Math.ceil(W / b), bh = Math.ceil(H / b);
      off.width = bw; off.height = bh; octx.drawImage(img, 0, 0, bw, bh);
      const id = octx.getImageData(0, 0, bw, bh), dd = id.data, n = (1 - t) * 170;
      for (let i = 0; i < dd.length; i += 4) { const r = (Math.random() - 0.5) * n; dd[i] += r; dd[i + 1] += r * 0.9; dd[i + 2] += r * 1.1; }
      octx.putImageData(id, 0, 0);
      ctx.save(); ctx.beginPath(); ctx.rect(x, 0, W - x, H); ctx.clip();
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, bw, bh, 0, 0, bw * b, bh * b); ctx.restore();
    }
    stepEl.textContent = String(k).padStart(2, '0');
  };
  const run = () => { clearInterval(timer); k = 0; draw(); timer = setInterval(() => { k++; draw(); if (k >= STEPS) clearInterval(timer); }, 85); };
  img.onload = () => { ready = true; draw(); };
  img.src = 'img/split.webp';
  range.addEventListener('input', () => { s = range.value / 100; fig.style.setProperty('--s', s); draw(); });
  $('[data-regen]').addEventListener('click', run);
  if (!RM) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting && !ran) { ran = true; run(); io.disconnect(); } }), { threshold: 0.55 }).observe(fig);
}

/* ---------- viewfinder brackets ---------- */
if (FINE && !RM) {
  const c = $('.cur');
  let x = innerWidth / 2, y = innerHeight / 2, gx = x, gy = y;
  addEventListener('pointermove', e => {
    gx = e.clientX; gy = e.clientY; c.classList.add('live');
    const t = e.target.closest ? e.target.closest('[data-cur]') : null;
    c.classList.toggle('on', !!t);
    if (t) c.dataset.label = t.dataset.cur;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => c.classList.remove('live'));
  subs.push(() => { x += (gx - x) * 0.24; y += (gy - y) * 0.24; c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; });
}

/* ---------- the quote form ---------- */
const form = $('[data-form]');
if (form) form.addEventListener('submit', e => {
  e.preventDefault();
  const note = $('[data-note]', form);
  let bad = null;
  $$('.f', form).forEach(f => {
    const i = $('input,textarea', f), b = !!(i && i.required && !i.value.trim());
    f.classList.toggle('bad', b);
    if (i) i.setAttribute('aria-invalid', String(b));
    if (b && !bad) bad = i;
  });
  if (bad) { note.textContent = ''; bad.focus(); return; }
  const d = new FormData(form);
  const text = `Quote request\nName: ${d.get('name')}\nContact: ${d.get('contact')}\nKind of film: ${d.get('kind')}\nFor: ${d.get('about') || '-'}`;
  // nothing is sent from the page: the brief opens in WhatsApp or the mail app, and is sent from there
  const ways = [];
  if (SITE.whatsapp) ways.push(['Send it on WhatsApp', 'https://wa.me/' + SITE.whatsapp + '?text=' + encodeURIComponent(text)]);
  if (SITE.email) ways.push([ways.length ? 'by email' : 'Send it by email', 'mailto:' + SITE.email + '?subject=' + encodeURIComponent('Quote request: ' + d.get('kind')) + '&body=' + encodeURIComponent(text)]);
  if (!ways.length) { note.textContent = 'This form is not connected yet. Nothing was sent.'; return; }
  const parts = ['Your brief is ready. '];
  ways.forEach(([t, h], i) => {
    const a = document.createElement('a'); a.href = h; a.textContent = t;
    if (h.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
    if (i) parts.push(' or '); parts.push(a);
  });
  note.replaceChildren(...parts, '.');
});

/* ---------- the loop ---------- */
let rt = 0;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => onResize.forEach(f => f()), 120); });
onResize.forEach(f => f());
let ly = scrollY, lv = 0, lt = performance.now();
(function loop(now) {
  const dt = Math.min(64, Math.max(1, now - lt)); lt = now;
  const y = scrollY, v = (y - ly) / dt; ly = y;
  lv += (v - lv) * 0.16;
  for (const f of subs) f(y, lv, dt, now);
  requestAnimationFrame(loop);
})(performance.now());
