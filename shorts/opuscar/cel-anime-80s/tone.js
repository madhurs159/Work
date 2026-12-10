// Low-key "lamp-lit" tone (from long6 on). Load AFTER the film's own script.
// One warm light per shot, everything else falls into cold dark; orange rim light on the cels on the side facing
// the light; painted paper texture; faded colours, film grain, soft vignette, much lighter CRT.
// A shot may return light: [x, y] (0..1 of the frame), rim: 0..1, dark: 0..1, or notone: 1.
const TONE = { on: 1, light: [.64, .26], r: 1.1, col: '#ffaa5e', rim: 1, dark: .74 };
(function () {
  const [rc, r] = canvas(OW, OH), [tx, xt] = canvas(OW, OH);
  let cur = TONE;
  // seeded so every render worker paints the same texture
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  xt.fillStyle = '#fff'; xt.fillRect(0, 0, OW, OH);
  for (let i = 0; i < 2600; i++) { const x = rnd() * OW, y = rnd() * OH, s = 20 + rnd() * 140, v = 200 + rnd() * 55 | 0;
    const gr = xt.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${v},${v - 6},${v - 14},.22)`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    xt.fillStyle = gr; xt.fillRect(x - s, y - s, s * 2, s * 2); }
  for (let i = 0; i < 9000; i++) { const v = 150 + rnd() * 90 | 0; xt.fillStyle = `rgba(${v},${v},${v},.35)`; xt.fillRect(rnd() * OW, rnd() * OH, 1 + rnd() * 2, 1 + rnd() * 2); }

  const f0 = flush;
  flush = function (a = 1, sa = 1) {
    const rim = cur.rim ?? TONE.rim;
    if (TONE.on && rim > 0) {
      const [lx, ly] = cur.light || TONE.light;
      let dx = lx * OW - OW / 2, dy = ly * OH - OH / 2; const n = Math.hypot(dx, dy) || 1; dx = dx / n * 13; dy = dy / n * 13;
      r.setTransform(1, 0, 0, 1, 0, 0); r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, OW, OH);
      r.drawImage(cc, 0, 0); r.globalCompositeOperation = 'destination-out'; r.drawImage(cc, -dx, -dy);
      r.globalCompositeOperation = 'source-in'; r.fillStyle = TONE.col; r.fillRect(0, 0, OW, OH);
      c.save(); c._st(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = rim; c.filter = 'blur(3px)'; c.drawImage(rc, 0, 0); c.filter = 'none'; c.globalCompositeOperation = 'lighter'; c.globalAlpha = rim * .5; c.drawImage(rc, 0, 0); c.globalCompositeOperation = 'source-atop'; c.restore();
    }
    f0(a, sa);
  };

  function pool(o) {
    const [lx, ly] = (o.light || TONE.light).map((v, i) => v * (i ? OH : OW)), dk = o.dark ?? TONE.dark, R = TONE.r * OW * .62;
    g.save(); g._st(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .9; g.drawImage(tx, 0, 0); g.globalAlpha = 1;
    const gr = g.createRadialGradient(lx, ly, 0, lx, ly, R);
    const e = Math.round(255 * (1 - dk));
    gr.addColorStop(0, '#fff2df'); gr.addColorStop(.35, '#d9c2a8'); gr.addColorStop(1, `rgb(${e * .55 | 0},${e * .7 | 0},${e})`);
    g.fillStyle = gr; g.fillRect(0, 0, OW, OH);
    g.globalCompositeOperation = 'screen'; const w = g.createRadialGradient(lx, ly, 0, lx, ly, R * .45);
    w.addColorStop(0, 'rgba(255,150,70,.22)'); w.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = w; g.fillRect(0, 0, OW, OH);
    g.restore();
  }

  // shots that should stay clean
  const ec0 = endCard; endCard = (...a) => ({ ...ec0(...a), notone: 1 });
  if (typeof phoneShot === 'function') { const p0 = phoneShot; phoneShot = (...a) => { const o = p0(...a); return o && { ...o, light: [.5, .45], rim: 0 }; }; }

  const i0 = window.init;
  window.init = async function (tm) { const ok = await i0(tm); const pr = POST.render;
    POST.render = (scene, glow, fr, subs, over = {}) => {
      cur = over;
      if (!TONE.on || over.notone) return pr(scene, glow, fr, subs, over);
      pool(over);
      return pr(scene, glow, fr, subs, { ...over, sat: (over.sat ?? 1.05) * .7, contrast: .32, fade: Math.max(over.fade || 0, .07), lift: .05,
        shadowTint: over.shadowTint || [.03, .06, .14], noiseA: .06, corner: .62, scan: .05, grille: .015, bleed: 3, rshift: 1, glow: .2, bloom: (over.bloom ?? .85) * .8 });
    };
    return ok; };
})();
