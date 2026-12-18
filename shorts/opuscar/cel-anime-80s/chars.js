// Head for an 80s character design: cranium sphere + egg-shaped jaw, three angles (front / q = 3/4 / side) × several expressions
// Local coordinates: cranium centre (0,0), radius 80; top of head -80, eye centre +22, nose base +54, mouth +74, chin +114. The face looks to screen right.
// Lines: skin = thin warm dark brown, hair = deep purple, lashes near-black, props near-black (the coloured lines, iro-sen, of 80s cels)

const LW = 1.5;                  // base line width (local units)
const LS = LW * .78, LH = LW * 1.05, LP = LW * 1.25;   // skin / hair / props

// ——— expression presets ———  brow: [inner-end dy, outer-end dy, arch] (positive = down)
const EXPR = {
  neutral: { open: 1, lid: 0, brow: [0, 0, 2], mouth: 'closed' },
  determined: { open: .95, lid: .34, brow: [6, -3, 1], mouth: 'set', look: [.3, 0] },
  panting: { open: .55, lid: .5, brow: [-6, 5, 1.5], mouth: 'pant', look: [0, .25], sweat: true, blush: .45, shoulders: -10 },
  smile: { open: .72, lid: .1, brow: [-3, -1, 3], mouth: 'smile', smileEyes: true },
  smileopen: { open: .74, lid: .08, brow: [-4, -2, 3.5], mouth: 'smileopen', smileEyes: true },
  surprised: { open: 1.12, lid: -.25, brow: [-9, -7, 4.5], mouth: 'oh', iris: .78 },
  talk: { open: 1, lid: .1, brow: [0, 0, 2], mouth: 'talk' },
  closed: { open: 0, lid: 0, brow: [0, 0, 2], mouth: 'closed' },
  fear: { open: 1.15, lid: -.2, brow: [-11, 7, 1], mouth: 'wavy', iris: .7, sweat: true, gloom: .6 },
  terror: { open: 1.24, lid: -.3, brow: [-13, 8, 1], mouth: 'scream', iris: .52, sweat: 2, gloom: 1 },
  shout: { open: 1.08, lid: -.1, brow: [-6, -5, 4.5], mouth: 'scream', iris: .9 },
  confused: { open: 1.02, lid: 0, brow: [-9, -7, 4.5], brow2: [5, 1, 1], mouth: 'frown', iris: .9 },
  hurt: { open: .92, lid: .18, brow: [-10, 7, 1], mouth: 'frown', sweat: true },
  evilgrin: { open: 1.1, lid: -.1, brow: [9, -6, 3], mouth: 'grin', iris: .6 },
};

// ——— eyes ———
function eye(g, P, cx, cy, w, h, dir, fs, E, detail) {
  const open = Math.max(0, E.open ?? 1), lid = E.lid || 0, W2 = w / 2, lash = P.lash || P.hair.l;
  const X = u => cx + dir * u * W2;                    // u: -1 inner corner → +1 outer corner
  const inY = cy + h * .1, outY = cy - h * .08 - (E.smileEyes ? h * .06 : 0);
  const topY = cy - h * .5 * open + lid * h * .32;
  const botY = cy + h * .47 * Math.min(1, open + .25) - (E.smileEyes ? h * .3 : 0);
  if (open > .08) {
    const WP = path([[X(-1), inY, 1], [X(-.4), topY + h * .05], [X(.3), topY], [X(1), outY, 1], [X(.45), botY], [X(-.4), botY - h * .02]], true);
    g.save(); g.clip(WP);
    g.fillStyle = P.white_eye; g.fill(WP);
    g.fillStyle = mix(P.white_eye, P.skin.s, .55); g.fillRect(cx - w, topY - 6, w * 2, h * .22 + 6);   // upper-eyelid cast shadow
    const sc = E.iris || 1, iw = w * .25 * sc * (fs < 1 ? .92 : 1), ih = h * .46 * sc;
    const ix = cx + dir * W2 * .04 + (E.look?.[0] || 0) * w * .15, iy = cy + h * .08 + (E.look?.[1] || 0) * h * .14;
    const IR = new Path2D(); IR.ellipse(ix, iy, iw, ih, 0, 0, TAU);
    g.fillStyle = P.eye.f; g.fill(IR);
    g.save(); g.clip(IR);
    g.fillStyle = P.eye.s; g.fillRect(ix - iw, iy - ih, iw * 2, ih * .95);                 // dark upper part
    g.fillStyle = mix(P.eye.s, lash, .5); g.fillRect(ix - iw, iy - ih, iw * 2, ih * .38);     // darkest band at the top
    g.fillStyle = mix(P.eye.l, lash, .3); g.beginPath(); g.ellipse(ix, iy - ih * .02, iw * .46, ih * .52, 0, 0, TAU); g.fill();   // pupil
    g.fillStyle = P.eye.h; g.beginPath(); g.ellipse(ix, iy + ih * .9, iw * 1.05, ih * .52, 0, 0, TAU); g.fill();                    // bright crescent at the bottom
    g.fillStyle = mix(P.eye.h, '#ffffff', .45); g.beginPath(); g.ellipse(ix, iy + ih * 1.05, iw * .7, ih * .32, 0, 0, TAU); g.fill();
    if (E.reflect) { g.strokeStyle = rgba(E.reflect, .85); g.lineWidth = iw * .18; g.beginPath(); g.arc(ix, iy, ih * .72, .3, 1.3); g.stroke(); }
    g.restore();
    g.strokeStyle = mix(P.eye.l, lash, .5); g.lineWidth = LW * .75 * LWK.k; g.stroke(IR);
    g.fillStyle = '#ffffff';   // highlights: large ellipse top-left + small circle bottom-right
    g.beginPath(); g.ellipse(ix - dir * iw * .34, iy - ih * .34, iw * .42, ih * .27, -.5 * dir, 0, TAU); g.fill();
    g.beginPath(); g.arc(ix + dir * iw * .42, iy + ih * .34, iw * .2, 0, TAU); g.fill();
    g.restore();
    // lower lid: a short thin line on the outer side + one faint lower lash
    line(g, [[X(.95), outY + h * .12], [X(.5), botY + 1], [X(.05), botY + 1.5]], mix(P.skin.l, P.skin.f, .35), LS * .8);
  }
  const t = h * (E.plain ? .13 : .19);
  if (open > .08) {   // thick upper lash line, thickened and flicked up at the outer corner
    cel(g, [[X(-1.03), inY + 1, 1], [X(-.4), topY + h * .05 - t * .6], [X(.3), topY - t * .75], [X(.95), outY - t], [X(1.25), outY - t * 2.1, 1],
      [X(1.03), outY + t * .5], [X(.3), topY + t * .45], [X(-.4), topY + h * .05 + t * .35], [X(-.98), inY + t * .6, 1]], { f: lash });
    for (let k = 0; k < (E.plain ? 0 : 3); k++) {   // 3 lashes flicking out at the outer corner
      const u = .55 + k * .2, bx = X(u), by = topY + (outY - topY) * ((u - .3) / .7) - t * .5;
      cel(g, [[bx - dir * 2, by, 1], [bx + dir * (4 + k * 3), by - h * (.16 + k * .05), 1], [bx + dir * 3, by + 1, 1]], { f: lash });
    }
    line(g, [[X(-.25), topY - h * .22], [X(.45), topY - h * .25], [X(1), outY - h * .3]], mix(P.skin.l, P.skin.f, .3), LS * .85);   // double eyelid crease
  } else {   // closed eye (the single drawing of a quick blink)
    cel(g, [[X(-1), inY, 1], [X(0), cy + h * .22], [X(1.05), outY + h * .04], [X(1.22), outY - t, 1], [X(1), outY + t * .8], [X(0), cy + h * .22 + t * .8], [X(-.98), inY + t * .5, 1]], { f: lash });
  }
}
function eyeSide(g, P, cx, cy, w, h, E) {   // full profile: wedge-shaped eye
  const open = Math.max(0, E.open ?? 1), lid = E.lid || 0, lash = P.lash || P.hair.l;
  const topY = cy - h * .5 * open + lid * h * .32, front = cx + w * .5, back = cx - w * .5;
  const botY = cy + h * .46 - (E.smileEyes ? h * .26 : 0);
  if (open > .08) {
    const WP = path([[back, cy - h * .12, 1], [cx - w * .1, topY], [front, cy + h * .06, 1], [cx, botY]], true);
    g.save(); g.clip(WP); g.fillStyle = P.white_eye; g.fill(WP);
    const ix = cx + w * .2, iy = cy + h * .1, iw = w * .24, ih = h * .46;
    g.fillStyle = P.eye.f; g.beginPath(); g.ellipse(ix, iy, iw, ih, 0, 0, TAU); g.fill();
    g.fillStyle = P.eye.s; g.fillRect(ix - iw, iy - ih, iw * 2, ih * .95);
    g.fillStyle = mix(P.eye.s, lash, .5); g.fillRect(ix - iw, iy - ih, iw * 2, ih * .38);
    g.fillStyle = P.eye.h; g.beginPath(); g.ellipse(ix, iy + ih * .9, iw, ih * .5, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - iw * .15, iy - ih * .32, iw * .45, ih * .24, 0, 0, TAU); g.fill();
    g.restore();
    const t = h * .17;
    cel(g, [[back - w * .35, cy - h * .3 - t, 1], [cx - w * .1, topY - t * .6], [front + w * .04, cy + h * .02, 1], [cx - w * .1, topY + t * .5], [back, cy - h * .06, 1]], { f: lash });
    cel(g, [[back - w * .1, cy - h * .2, 1], [back - w * .5, cy - h * .45, 1], [back - w * .05, cy - h * .12, 1]], { f: lash });
    line(g, [[cx - w * .15, botY], [front - w * .1, cy + h * .26]], mix(P.skin.l, P.skin.f, .3), LS * .8);
    line(g, [[back + w * .05, topY - h * .12], [cx + w * .2, topY - h * .2]], mix(P.skin.l, P.skin.f, .3), LS * .8);
  } else cel(g, [[back - w * .3, cy - h * .12, 1], [cx, cy + h * .2], [front, cy + h * .08, 1], [cx, cy + h * .28], [back, cy + h * .02, 1]], { f: lash });
}
function brow(g, P, ix, iy, ox, oy, B, k = 1, col) {
  const a = [ix, iy + B[0]], c = [ox, oy + B[1]], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - B[2]];
  cel(g, [[a[0], a[1] - 1.4 * k, 1], [m[0], m[1] - 1.6 * k], [c[0], c[1] - .2, 1], [m[0], m[1] + 1.2 * k], [a[0], a[1] + 1.4 * k, 1]], { f: col || P.lash || P.hair.l });
}

// ——— mouth (lip shape + inside-of-mouth colour) ———
function mouth(g, P, cx, cy, w, type, fs = 1) {
  const L = cx - w / 2, R = cx + w / 2 * fs;
  const lc = P.skin.l, lip = rgba(P.mouth, .22);
  const lowerLip = (y, ww) => { line(g, [[cx - ww * .6, y], [cx + ww * .5, y]], mix(lc, P.skin.f, .5), LS * .75); };
  if (type === 'closed' || type === 'set') {
    const dn = type === 'set' ? 1.6 : 0;
    line(g, [[L, cy + dn], [cx - w * .12, cy - .6], [cx + w * .06, cy + .2], [R, cy + dn]], lc, LS * 1.05);
    lowerLip(cy + 5.5, w * .2);
  } else if (type === 'wavy') {
    line(g, [[L - 1, cy + 1.5], [cx - w * .28, cy - 2.2], [cx - w * .05, cy + 2.4], [cx + w * .2, cy - 2.2], [R + 1, cy + 1.5]], lc, LS * 1.15);
    lowerLip(cy + 7, w * .16);
  } else if (type === 'frown') {
    line(g, [[L, cy + 3.5], [cx - w * .1, cy - 1.4], [cx + w * .1, cy - 1.4], [R, cy + 3.5]], lc, LS * 1.1);
    lowerLip(cy + 6.5, w * .16);
  } else if (type === 'smile') {
    line(g, [[L - 1, cy - 3], [cx - w * .15, cy + 1.6], [cx + w * .1, cy + 1.6], [R + 1, cy - 3]], lc, LS * 1.05);
    lowerLip(cy + 6.5, w * .16);
  } else {
    let pts, teeth = 0, tongue = 0, bot, grit = 0;
    if (type === 'scream') { pts = [[L - 2, cy - 4, 1], [cx, cy - 8], [R + 2, cy - 4, 1], [cx + w * .44, cy + 15], [cx, cy + 25], [cx - w * .46, cy + 15]]; teeth = 1; tongue = 1; bot = cy + 25; }
    else if (type === 'grit') { pts = [[L - 3, cy - 3, 1], [cx, cy - 5], [R + 3, cy - 3, 1], [R + 1, cy + 8, 1], [cx, cy + 10], [L - 1, cy + 8, 1]]; grit = 1; bot = cy + 10; }
    else if (type === 'grin') { pts = [[L - 9, cy - 7, 1], [cx, cy + 1], [R + 9, cy - 7, 1], [cx + w * .34, cy + 9], [cx, cy + 13], [cx - w * .36, cy + 9]]; grit = 2; bot = cy + 13; }
    else     if (type === 'smileopen') { pts = [[L - 1, cy - 3, 1], [cx, cy - 2], [R + 1, cy - 3, 1], [cx + w * .2, cy + 6], [cx, cy + 10], [cx - w * .22, cy + 6]]; teeth = 1; tongue = 1; bot = cy + 10; }
    else if (type === 'pant') { pts = [[L + 1, cy + 1, 1], [cx, cy - 2], [R - 1, cy + 1, 1], [cx + w * .2, cy + 14], [cx, cy + 17], [cx - w * .22, cy + 14]]; teeth = 1; tongue = 1; bot = cy + 17; }
    else if (type === 'oh') { pts = [[cx - w * .24, cy + 3], [cx, cy - 4], [cx + w * .22, cy + 3], [cx + w * .16, cy + 14], [cx - w * .16, cy + 14]]; bot = cy + 14; }
    else { pts = [[L + 3, cy, 1], [cx, cy - 1], [R - 3, cy, 1], [cx + w * .08, cy + 7], [cx - w * .1, cy + 7]]; tongue = .8; bot = cy + 7; }   // talk
    const MP = path(pts, true);
    g.save(); g.clip(MP); g.fillStyle = '#5a1a2a'; g.fill(MP);
    if (tongue) { g.fillStyle = '#e0707a'; g.beginPath(); g.ellipse(cx, bot + 1, w * .28, 6, 0, 0, TAU); g.fill(); }
    if (teeth) { g.fillStyle = '#ffffff'; g.fillRect(cx - w, cy - 8, w * 2, type === 'scream' ? 7 : 10.5); }
    if (grit) { g.fillStyle = '#ffffff'; g.fill(MP); g.strokeStyle = mix(lc, '#ffffff', .25); g.lineWidth = LS * .7 * LWK.k;
      for (let i = -4; i <= 4; i++) { const x = cx + i * w * .15; g.beginPath(); g.moveTo(x, cy - 9); g.lineTo(x, bot + 2); g.stroke(); }
      if (grit === 1) { g.beginPath(); g.moveTo(L - 6, cy + 2.5); g.lineTo(R + 6, cy + 2.5); g.stroke(); } }
    g.restore();
    g.strokeStyle = lc; g.lineWidth = LS * 1.05 * LWK.k; g.lineJoin = 'round'; g.stroke(MP);
    lowerLip(bot + 4.5, w * .14);
  }
}

// hair lock: two root points → tip; bend curves it to one side
function lock(x0, y0, x1, y1, tx, ty, bend = 0) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = tx - mx, dy = ty - my, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  return [[x0, y0], [x0 + dx * .55 + nx * bend, y0 + dy * .55 + ny * bend], [tx, ty, 1], [x1 + dx * .5 + nx * bend * .7, y1 + dy * .5 + ny * bend * .7], [x1, y1]];
}
// Angel ring (天使の輪, hair sheen): one continuous jagged highlight band following the cranium curve (smooth arc on top, zigzag below)
function halo(g, P, cx, cy, rx, ry, a0, a1, th, teeth, tilt = 0) {
  const up = [], dn = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const u = i / (teeth * 2), a = a0 + (a1 - a0) * u;
    const env = Math.sin(u * Math.PI) * .7 + .3;
    up.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry + Math.sin(a) * tilt]);
    const depth = th * env * (i % 2 ? 1.9 : .55);
    dn.push([cx + Math.cos(a) * (rx - depth * .15), cy + Math.sin(a) * ry + depth + Math.sin(a) * tilt]);
  }
  g.fillStyle = mix(P.hair.h, '#ffffff', .3);
  g.beginPath(); up.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); for (let i = dn.length - 1; i >= 0; i--) g.lineTo(dn[i][0], dn[i][1]); g.closePath(); g.fill();
}

// ——— outlines per angle ———
const VIEWS = {
  front: {
    face: [[-66, -40], [-67, 4], [-64, 36], [-57, 64], [-44, 88], [-24, 105], [0, 114], [24, 105], [44, 88], [57, 64], [64, 36], [67, 4], [66, -40], [36, -64], [-36, -64]],
    neck: [[-27, 76], [27, 76], [30, 138], [-30, 138]],
    chinShadow: [[-40, 74], [40, 74], [40, 92], [24, 105], [0, 115], [-24, 105], [-40, 92]],
    farShade: [[90, 26], [90, 120], [26, 108], [44, 92], [54, 70], [60, 46], [64, 26]],
    eyes: [{ x: -38, y: 22, w: 40, h: 36, dir: -1, fs: 1 }, { x: 38, y: 22, w: 40, h: 36, dir: 1, fs: 1 }],
    brows: [[-16, -6, -56, -4], [16, -6, 56, -4]],
    nose: P => g => { g.fillStyle = P.skin.s; g.beginPath(); g.moveTo(3, 40); g.lineTo(7, 53); g.lineTo(1, 55); g.closePath(); g.fill(); line(g, [[-3, 55], [3, 55.5]], P.skin.l, LS); },
    mouth: { x: 0, y: 74, w: 24, fs: 1 },
    blush: [[-42, 48, 13, 4.5], [42, 48, 13, 4.5]],
    cup: [-72, 26],
  },
  q: {
    face: [[-64, -44], [-67, -4], [-66, 30], [-60, 60], [-46, 86], [-24, 104], [4, 114], [24, 108], [38, 94], [46, 78], [48, 64], [53, 46], [55, 30], [50, 16], [53, 0], [54, -40], [18, -64], [-36, -64]],
    neck: [[-36, 66], [12, 90], [16, 138], [-40, 138]],
    chinShadow: [[-46, 64], [20, 64], [20, 96], [4, 115], [-24, 104], [-46, 86]],
    farShade: [[90, 30], [90, 120], [18, 112], [34, 98], [41, 82], [44, 68], [47, 54], [51, 42], [55, 30]],
    eyes: [{ x: -21, y: 22, w: 44, h: 38, dir: -1, fs: 1 }, { x: 35, y: 20, w: 26, h: 35, dir: 1, fs: .6 }],
    brows: [[0, -4, -42, -2], [24, -6, 48, -1]],
    nose: P => g => { g.fillStyle = P.skin.s; g.beginPath(); g.moveTo(42, 42); g.lineTo(45, 51); g.lineTo(39, 55); g.lineTo(39, 49); g.closePath(); g.fill(); line(g, [[38, 55.5], [44, 53]], P.skin.l, LS); },
    mouth: { x: 24, y: 75, w: 22, fs: .7 },
    blush: [[-30, 48, 14, 4.5], [44, 46, 6, 3.5]],
    cup: [-60, 26],
  },
  side: {
    face: [[60, -50], [72, -24], [75, -2], [70, 14], [75, 30], [83, 47, 1], [77, 52], [78, 59], [80, 64], [75, 69], [78, 74], [72, 84], [76, 98, 1], [62, 111], [30, 106], [4, 90], [-8, 60], [-10, 20], [18, -52]],
    neck: [[-12, 60], [16, 100], [12, 126], [-36, 126]],
    chinShadow: [[-20, 58], [50, 58], [62, 111], [30, 106], [4, 90]],
    farShade: [[-40, -60], [8, -60], [2, 0], [-4, 40], [0, 70], [-40, 90]],
    eyes: [{ x: 58, y: 22, w: 26, h: 36, side: true }],
    brows: [[52, -4, 72, -3]],
    nose: P => g => { line(g, [[72, 49], [76, 50]], P.skin.l, LS); },
    mouth: null,
    blush: [[58, 50, 9, 3.5]],
    cup: [-4, 26],
  },
};

// fringe / hair (per angle): locks = [rootx0,rooty0,rootx1,rooty1,tipx,tipy,bend]; the first two are the back row
const HAIR = {
  front: {
    back: [[-80, -20], [-84, 30], [-74, 70], [-40, 84], [40, 84], [74, 70], [84, 30], [80, -20], [0, -60]],
    cap: [[-84, 8], [-90, -40], [-68, -84], [-26, -102], [26, -102], [68, -84], [90, -40], [84, 8], [66, -26], [0, -54], [-66, -26]],
    locks: [[-52, -82, -20, -90, -38, -10, 0], [20, -90, 52, -82, 40, -8, 0], [-90, -52, -52, -72, -76, 6, -5], [-70, -74, -26, -86, -52, -2, -3], [-44, -86, -2, -92, -24, -12, 3], [-16, -92, 20, -90, 0, 14, 0], [4, -90, 44, -86, 22, -14, -3], [28, -82, 70, -70, 50, -2, 3], [52, -70, 90, -52, 78, 6, 5]],
    strays: [[-6, -90, -16, 6, 6], [30, -84, 36, 0, -5]],
    side: [[-76, -40, -58, -54, -70, 104, -8], [76, -40, 58, -54, 70, 104, 8]],
    halo: [0, -8, 74, 58, Math.PI * 1.1, Math.PI * 1.9, 8, 9],
    goggles: [[-22, -96, 20], [22, -96, 20]],
  },
  q: {
    back: [[-78, -30], [-92, 20], [-86, 70], [-56, 88], [-18, 80], [36, 62], [56, 20], [56, -20], [-10, -60]],
    cap: [[-88, 4], [-94, -44], [-70, -88], [-24, -104], [24, -100], [58, -78], [66, -46], [60, -8], [46, -30], [0, -54], [-58, -34]],
    locks: [[-56, -86, -24, -94, -40, -8, 0], [0, -96, 28, -90, 18, -10, 0], [-96, -50, -60, -72, -84, 10, -6], [-76, -76, -34, -88, -58, -4, -4], [-50, -88, -6, -94, -28, -14, 2], [-20, -94, 18, -94, 8, 12, 2], [4, -94, 42, -86, 26, -12, 4], [26, -86, 62, -70, 46, -2, 5], [46, -72, 70, -52, 60, 4, 5]],
    strays: [[-20, -92, -34, 4, 5], [20, -92, 30, -2, -4]],
    side: [[-78, -44, -58, -58, -76, 106, -10], [56, -40, 62, -30, 58, 72, 8]],
    halo: [-12, -10, 72, 58, Math.PI * 1.12, Math.PI * 1.85, 8, 8],
    goggles: [[-12, -100, 20], [30, -96, 13]],
  },
  side: {
    back: [[-20, -60], [-60, -40], [-62, 10], [-46, 36], [-16, 42], [-12, 20], [0, -40]],
    cap: [[-64, 18], [-74, -30], [-58, -78], [-18, -100], [30, -96], [64, -74], [76, -46], [64, -40], [30, -58], [-4, -40], [-12, 0], [-38, 28]],
    locks: [[10, -96, 40, -88, 60, -4, 4], [30, -90, 58, -76, 78, 0, 6], [42, -80, 76, -60, 86, -6, 8], [52, -66, 80, -46, 82, 6, 6]],
    strays: [[40, -86, 70, 10, 6]],
    side: [[2, -60, 22, -50, 16, 64, 10]],
    halo: [0, -10, 66, 58, Math.PI * 1.1, Math.PI * 1.82, 8, 8],
    goggles: [[56, -84, 12]],
  },
};


// ================= characters of this film (Arjun / old woman / conductor), built on the head construction above =================
const mulc = (c, m) => { const v = hex(c); return '#' + v.map((x, i) => Math.max(0, Math.min(255, Math.round(x * m[i]))).toString(16).padStart(2, '0')).join(''); };
const SETS = { day: { lit: [1, 1, 1], shade: [1, 1, 1], line: [1, 1, 1] }, bus: { lit: [.9, .97, .98], shade: [.56, .56, .86], line: [.8, .72, 1.0] },
  street: { lit: [.74, .72, 1.0], shade: [.5, .46, .9], line: [.75, .68, 1.1] }, cold: { lit: [.62, .86, .96], shade: [.32, .42, .72], line: [.5, .6, 1.0] },
  sil: { lit: [.2, .17, .34], shade: [.13, .1, .25], line: [.3, .22, .5] } };
function palset(base, name, over) {
  const L = SETS[name], out = {};
  for (const [k, v] of Object.entries(base)) {
    if (typeof v === 'string') { out[k] = mulc(v, L.lit); continue; }
    out[k] = {}; for (const [kk, c] of Object.entries(v)) out[k][kk] = mulc(c, kk === 's' ? L.shade : kk === 'l' ? L.line : L.lit);
  }
  if (over) for (const [k, v] of Object.entries(over)) out[k] = typeof v === 'string' ? v : Object.assign(out[k] || {}, v);
  return out;
}
const B_ARJ = { skin: { f: '#e3a57e', s: '#b9745a', h: '#f6cfae', l: '#5a2a22' }, blush: '#e8806a',
  hair: { f: '#33284f', s: '#1e1636', h: '#7a6cc0', l: '#150e2a' }, lash: '#170d1c',
  eye: { f: '#7a4a2a', s: '#3a2012', h: '#d99a55', l: '#1c0e08' }, white_eye: '#fbf8ff', mouth: '#9a3b4a',
  jacket: { f: '#e8402f', s: '#a81f3c', h: '#ff9a78', l: '#5c0f22' }, stripe: { f: '#f4f6fb', s: '#b7c0d9', l: '#44506e' },
  pants: { f: '#3a4470', s: '#232a4c', h: '#5b6490', l: '#0f1226' }, shoe: { f: '#f0f0f4', s: '#a9b3cd', h: '#ffffff', l: '#39456a' },
  bag: { f: '#c9a15a', s: '#8a6a34', h: '#ecd08a', l: '#3e2a10' } };
const B_OLD = { skin: { f: '#d2a48c', s: '#a07368', h: '#ecd0c0', l: '#553030' }, blush: '#c08080',
  hair: { f: '#c9c9d8', s: '#8f8fa8', h: '#ffffff', l: '#55556e' }, lash: '#3a3040',
  eye: { f: '#8a7a6a', s: '#4a3c34', h: '#d8c8b0', l: '#2a2028' }, white_eye: '#f4f4fa', mouth: '#7a3040',
  sari: { f: '#ece6f4', s: '#a59ccc', h: '#ffffff', l: '#5a5488' }, border: { f: '#9a3a6a', s: '#6a2450', l: '#3a1030' } };
const B_CON = { skin: { f: '#c98a62', s: '#96583f', h: '#e6b890', l: '#4a2218' }, blush: '#c07060',
  hair: { f: '#2a2030', s: '#18121e', h: '#5a5070', l: '#0e0a14' }, lash: '#140c14',
  eye: { f: '#3a2a20', s: '#1a1210', h: '#6a5040', l: '#0a0606' }, white_eye: '#8a7a80', mouth: '#6a2a30',
  jacket: { f: '#c9b27a', s: '#8f7a4e', h: '#eedfae', l: '#4a3c1e' }, cap: { f: '#a8915c', s: '#75623a', h: '#d8c890', l: '#3a2e14' },
  strap: { f: '#6a4428', s: '#452a16', h: '#9a6a40', l: '#24140a' }, brim: { f: '#2a2420', s: '#16120e', h: '#6a6058', l: '#0a0806' },
  pants: { f: '#6f6244', s: '#4a4028', h: '#8f8260', l: '#221c0e' } };
// colour models per lighting (skin is specified by hand for every set)
const PA = { day: palset(B_ARJ, 'day'), bus: palset(B_ARJ, 'bus', { skin: { f: '#dba689', s: '#96698c', h: '#f8dfcc', l: '#4a2230' }, blush: '#d88078' }),
  street: palset(B_ARJ, 'street', { skin: { f: '#c99a94', s: '#7d5c98', h: '#eed4d8', l: '#3c1f3a' }, blush: '#c07a90' }),
  cold: palset(B_ARJ, 'cold', { skin: { f: '#c4b4bc', s: '#6c6ea4', h: '#eaf2f6', l: '#30284e' }, blush: '#a888a8', white_eye: '#e6f0f6', jacket: { f: '#c8404a', s: '#7a1f58', h: '#ff9aa0', l: '#3c0f3a' } }),
  sil: palset(B_ARJ, 'sil', { skin: { f: '#3a2c4a', s: '#261c38', h: '#5a4a6a', l: '#120a1e' }, jacket: { f: '#4a1630', s: '#2e0e24', h: '#7a2a40', l: '#16060f' } }) };
const PO = { day: palset(B_OLD, 'day'), bus: palset(B_OLD, 'bus', { skin: { f: '#c9aaa0', s: '#86709a', h: '#eedcd4', l: '#40283a' } }),
  cold: palset(B_OLD, 'cold', { skin: { f: '#a9c2c6', s: '#566e9c', h: '#e8ffff', l: '#1e2a52' }, eye: { f: '#e8ffff', s: '#a8e0f0', h: '#ffffff', l: '#5a90b0' }, white_eye: '#d8f4ff', mouth: '#3a2850' }) };
const PC = { day: palset(B_CON, 'day'), bus: palset(B_CON, 'bus', { skin: { f: '#bd8a70', s: '#7a5278', h: '#e0b8a0', l: '#3a1c2a' } }),
  sil: palset(B_CON, 'sil') };

const HOOD = {
  front: { back: [[-118, 640], [-124, 120], [-112, -10], [-92, -72], [-50, -110], [0, -120], [50, -110], [92, -72], [112, -10], [124, 120], [118, 640]],
    front: [[-118, 640, 1], [-124, 120], [-112, -10], [-92, -72], [-50, -110], [0, -120], [50, -110], [92, -72], [112, -10], [124, 120], [118, 640, 1], [84, 640, 1], [86, 120], [80, 20], [74, -28], [50, -62], [0, -78], [-50, -62], [-74, -28], [-80, 20], [-86, 120], [-84, 640, 1]] },
  q: { back: [[-130, 640], [-134, 110], [-122, -10], [-102, -74], [-58, -112], [-6, -124], [44, -112], [76, -84], [90, -40], [92, 40], [80, 120], [96, 640]],
    front: [[-130, 640, 1], [-134, 110], [-122, -10], [-102, -74], [-58, -112], [-6, -124], [44, -112], [74, -86], [80, -62, 1], [52, -70], [8, -84], [-40, -78], [-70, -50], [-84, 0], [-88, 90], [-84, 640, 1]] } };
const WRINK = {
  q: [[[-30, -30], [0, -34], [30, -31]], [[-22, -19], [4, -22], [28, -20]], [[-46, 19], [-57, 14]], [[-46, 26], [-58, 29]], [[-36, 41], [-20, 45], [-6, 41]], [[26, 38], [36, 41], [46, 37]], [[30, 52], [12, 64], [7, 82]], [[47, 58], [43, 70], [41, 83]], [[14, 95], [24, 98], [32, 95]]],
  front: [[[-34, -30], [0, -34], [34, -30]], [[-26, -19], [0, -22], [26, -19]], [[-60, 18], [-70, 13]], [[-60, 25], [-71, 28]], [[60, 18], [70, 13]], [[60, 25], [71, 28]], [[-52, 41], [-38, 45], [-24, 41]], [[52, 41], [38, 45], [24, 41]], [[-10, 54], [-24, 66], [-27, 83]], [[10, 54], [24, 66], [27, 83]], [[-9, 96], [0, 98], [9, 96]]] };
const HOLLOW = { q: [[-54, 54], [-40, 60], [-32, 84], [-46, 90], [-58, 72]], front: [[-60, 54], [-48, 62], [-42, 86], [-54, 84], [-62, 68]] };

function earK(g, P, x, y, s = 1) {
  const E = new Path2D(); E.ellipse(x, y, 10 * s, 17 * s, -.12, 0, TAU);
  cel(g, E, { f: P.skin.f, s: P.skin.s, so: [3, 0], l: P.skin.l, lw: LS });
  line(g, [[x + 3 * s, y - 9 * s], [x - 3 * s, y - 1 * s], [x + 2 * s, y + 8 * s]], mix(P.skin.l, P.skin.f, .3), LS * .8);
}
// o: kind 'arjun'|'old'|'cond', view 'q'|'front'|'side', expr, E overrides, light, body(false to skip), ph
function head(g, P, o = {}) {
  const kind = o.kind || 'arjun', view = o.view || 'q', V = VIEWS[view], Hh = HAIR[view];
  const E = { ...EXPR[o.expr || 'neutral'], ...(o.E || {}) }; E.plain = true;
  const eh = (kind === 'old' ? (o.young ? .92 : .66) : kind === 'cond' ? .7 : 1.02) * (o.desi?.eye ?? 1);
  const rim = o.rim, lx = o.light?.[0] ?? -1, ly = o.light?.[1] ?? -.8, SO = k => [lx * k, ly * k];
  const hairSt = { f: P.hair.f, s: P.hair.s, h: P.hair.h, l: P.hair.l, lw: LH, rim };
  if (kind === 'old') cel(g, HOOD[view].back, { f: P.sari.s, s: mix(P.sari.s, P.sari.l, .5), so: SO(16), l: P.sari.l, lw: LW });
  else cel(g, Hh.back.map(([x, y]) => [view === 'side' ? (x < -30 ? x * .82 : x) : view === 'q' ? (x < 0 ? x * .84 : x * .7) : x * (y > 0 ? .78 : .86), Math.min(y, view === 'side' ? 40 : 34)]), { ...hairSt, f: P.hair.s, so: SO(10), s: mix(P.hair.s, '#000000', .25) });
  if (o.body !== false) bodyK(g, P, view, E, kind);
  const FL = on => { if (!o.flipHead) return; if (on) { g.save(); g.scale(-1, 1); g.translate(o.flipHead, 0); } else g.restore(); };
  FL(1); cel(g, poly(kind === 'cond' && view === 'side' ? [[-24, 56], [22, 100], [20, 142], [-54, 142]] : V.neck), { f: P.skin.f, s: P.skin.s, l: P.skin.l, lw: LS, sh: [V.chinShadow] }); FL(0);
  if (o.body !== false && kind !== 'old') collarK(g, P, view, E, kind);
  FL(1);
  const extra = [];
  cel(g, V.face, { f: P.skin.f, s: P.skin.s, l: P.skin.l, lw: LS, h: P.skin.h, sh: (o.light ? [] : [V.farShade]).concat(extra), so: o.light ? SO(12) : null,
    rim: o.skinRim ? { c: o.skinRim, d: [-lx * 2.5, -ly * 2] } : null,
    clipFn: gg => {
      gg.fillStyle = mix(P.skin.f, P.skin.s, .7);
      if (kind === 'arjun') for (const L of Hh.locks) { const [x0, y0, x1, y1, tx, ty, b] = L; gg.fill(path(lock(x0 - 4, y0 + 8, x1 + 6, y1 + 8, tx + 3, ty + 9, b))); }
      if (kind === 'cond') { gg.fillStyle = mix(P.skin.s, '#000000', .28); gg.fillRect(-120, -120, 240, 156); gg.fillStyle = mix(P.skin.s, P.skin.f, .35); gg.fill(path([[20, 70], [50, 62], [80, 74], [70, 112], [28, 108]])); }
      else gg.fillRect(-120, -120, 240, kind === 'old' ? 66 : view === 'side' ? 58 : 62);
    } });
  if (kind === 'arjun') for (const [x, y, rx, ry] of V.blush) { g.fillStyle = rgba(P.blush, (o.blush ?? E.blush ?? .16)); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  if (kind === 'old' && !o.young && WRINK[view]) for (const w of WRINK[view]) line(g, w, mix(P.skin.l, P.skin.f, .3), LS * .85);
  if (E.gloom) { g.save(); g.clip(path(V.face, true)); g.fillStyle = rgba('#1a2a6a', .3 * E.gloom); g.fillRect(-120, -120, 240, 152);
    g.strokeStyle = rgba('#141a5a', .75 * E.gloom); g.lineWidth = 1.6 * LWK.k; for (let i = 0; i < 10; i++) { const x = -58 + i * 12.5; g.beginPath(); g.moveTo(x, -66); g.lineTo(x, -10 + (i * 7 % 3) * 9); g.stroke(); } g.restore(); }
  V.nose(P)(g);
  if (V.mouth) mouth(g, P, V.mouth.x, V.mouth.y, V.mouth.w * (kind === 'old' ? (o.young ? 1.25 : 1.75) : 1.15), E.mouth, V.mouth.fs);
  else sideMouth(g, P, E.mouth);
  // desi look (long6+): stubble, moustache. desi: { stubble: 0..1, mush: 1, eye: scale }
  if (o.desi && V.mouth) { const D = o.desi, mx = V.mouth.x, my = V.mouth.y, mw = V.mouth.w * 1.6;
    if (D.stubble) { g.save(); g.clip(path(V.face, true)); g.filter = `blur(${mw * .25}px)`; g.fillStyle = rgba(P.hair.s, .22 * D.stubble);   // smooth beard shadow, no dots
      g.beginPath(); g.ellipse(mx, my + mw * .4, mw * 1.6, mw * 1.0, 0, 0, TAU); g.fill(); g.filter = 'none'; g.restore(); }
    if (D.mush) { const w = mw * .7, h = mw * .16, y0 = my - mw * .42;
      cel(g, [[mx - w, y0 + h * 1.4, 1], [mx - w * .5, y0], [mx, y0 + h * .3, 1], [mx + w * .5, y0], [mx + w, y0 + h * 1.4, 1], [mx + w * .4, y0 + h * .9], [mx, y0 + h * 1.1, 1], [mx - w * .4, y0 + h * .9]], { f: P.hair.f, s: P.hair.s, l: P.hair.l, lw: LS }); } }
  if (kind === 'old' && V.mouth && (E.mouth === 'smileopen' || E.mouth === 'pant')) { g.fillStyle = '#3a1020'; g.fillRect(V.mouth.x - 5, V.mouth.y - 4, 5, 8); g.fillRect(V.mouth.x + 6, V.mouth.y - 4, 4, 8); }
  for (const ey of V.eyes) { if (ey.side) eyeSide(g, P, ey.x, ey.y, ey.w, ey.h * eh, E); else eye(g, P, ey.x, ey.y, ey.w, ey.h * eh, ey.dir, ey.fs, E); }
  if (E.tears) for (const ey of V.eyes) { const x = ey.side ? ey.x + 4 : ey.x + ey.dir * ey.w * .28, y = ey.y + ey.h * eh * .5 + 5, k = ey.fs === .6 ? .7 : 1;
    cel(g, [[x, y - 6 * k, 1], [x + 5 * k, y + 5 * k], [x, y + 10 * k], [x - 5 * k, y + 5 * k]], { f: '#e8f8ff', l: '#4a6a98', lw: LS, h: '#ffffff' }); }
  if (kind === 'cond' && view === 'side') cel(g, [[60, 59, 1], [72, 55], [84, 59], [90, 68, 1], [78, 66], [64, 69, 1]], { f: P.hair.f, l: P.hair.l, lw: LS });
  if (kind !== 'old') { if (view === 'q') earK(g, P, -60, 30); if (view === 'side') earK(g, P, 4, 30, 1.1); }
  // hair
  cel(g, Hh.cap, { ...hairSt, so: SO(10) });
  if (kind === 'arjun') {
    const ph = o.ph || 0, lf = Math.sin(ph * TAU) * 1.5;
    for (const L of Hh.side) { const [x0, y0, x1, y1, tx, ty, b] = L; cel(g, lock(x0, y0, x1, y1, tx * .96, 36, b * .5), { ...hairSt, so: SO(7) }); }
    g.save(); g.fillStyle = P.hair.s; for (const L of Hh.locks) { const [x0, y0, x1, y1, tx, ty, b] = L; g.fill(path(lock(x0 - 10, y0, x1 + 10, y1, tx, ty + 3 + lf, b))); } g.restore();
    const lockSt = { ...hairSt, l: mix(P.hair.l, P.hair.s, .45), lw: LH * .6 };
    for (const L of Hh.locks) { const [x0, y0, x1, y1, tx, ty, b] = L; cel(g, lock(x0, y0, x1, y1, tx, ty + lf, b), { ...lockSt, so: SO(6) }); }
    for (const [x0, y0, tx, ty, b] of Hh.strays) cel(g, lock(x0 - 2, y0, x0 + 2, y0, tx, ty + lf, b), { f: P.hair.f, l: mix(P.hair.l, P.hair.s, .3), lw: LH * .6 });
    const hz = Hh.halo; g.save(); const HC = new Path2D(); HC.addPath(path(Hh.cap)); for (const L of Hh.locks) { const [x0, y0, x1, y1, tx, ty, b] = L; HC.addPath(path(lock(x0, y0, x1, y1, tx, ty + lf, b))); }
    g.clip(HC); if (!o.desi) halo(g, P, hz[0], hz[1], hz[2], hz[3], hz[4], hz[5], hz[6], hz[7]); g.restore();
  }
  if (kind === 'old') {
    if (view === 'q') line(g, [[10, -54], [15, -84]], P.hair.l, LH); else line(g, [[0, -54], [0, -80]], P.hair.l, LH);
    for (let k = -2; k <= 2; k++) if (k) line(g, view === 'q' ? [[10 + k * 16, -50 + Math.abs(k) * 5], [14 + k * 20, -82 + Math.abs(k) * 4]] : [[k * 18, -50 + Math.abs(k) * 5], [k * 22, -78 + Math.abs(k) * 5]], mix(P.hair.l, P.hair.f, .5), LH * .6);
    cel(g, HOOD[view].front, { f: P.sari.f, s: P.sari.s, so: SO(12), h: P.sari.h, ho: [-lx * 3, -ly * 3], l: P.sari.l, lw: LW,
      clipFn: gg => { gg.strokeStyle = P.border.f; gg.lineWidth = 7; const pts = HOOD[view].front, n = view === 'q' ? 9 : 11; gg.stroke(path(pts.slice(n).map(([x, y]) => [x, y]), false)); } });
  }
  if (kind === 'cond' && view === 'side' && o.pagdi) {   // village elder's turban (long6+)
    const T = { f: '#e6dcc4', s: '#b0a488', h: '#fffaf0', l: '#4a4230', lw: LP };
    cel(g, [[-80, -44, 1], [-88, -86], [-50, -124], [16, -132], [74, -112], [92, -76], [90, -44, 1]], { ...T, so: [-8, -6], ho: [3, 3] });
    for (const k of [0, 1, 2]) line(g, path([[-84, -58 - k * 22], [0, -76 - k * 20], [90, -60 - k * 18]], false), '#8a7e64', LS * .9);
  }
  if (kind === 'cond' && view === 'side' && !o.pagdi) {
    cel(g, [[-72, -50, 1], [-78, -84], [-42, -114], [20, -118], [72, -102], [86, -72], [86, -50, 1]], { f: P.cap.f, s: P.cap.s, so: SO(12), h: P.cap.h, ho: [-lx * 3, -ly * 3], l: P.cap.l, lw: LP });
    cel(g, poly([[-72, -52], [86, -54], [86, -40], [-72, -38]]), { f: P.cap.s, l: P.cap.l, lw: LW });
    cel(g, [[56, -46, 1], [86, -48], [124, -36], [130, -29, 1], [88, -32], [56, -36, 1]], { f: P.brim.f, s: P.brim.s, h: P.brim.h, hi: [[[70, -44], [110, -38], [70, -41]]], l: P.brim.l, lw: LP });
    const bd = new Path2D(); bd.arc(70, -78, 7, 0, TAU); cel(g, bd, { f: '#e8d48a', l: P.cap.l, lw: LS });
  }
  if (kind === 'arjun') V.brows.forEach((b, i) => brow(g, P, b[0], b[1], b[2], b[3], (i === 1 && E.brow2) || E.brow || [0, 0, 2], 2.2));
  if (kind === 'old') for (const b of V.brows) brow(g, P, b[0], b[1] + 4, b[2], b[3] + 4, E.brow || [0, 0, 2], 1.1, P.hair.s);
  if (E.sweat) { const sx = view === 'side' ? 40 : view === 'q' ? -50 : -62; cel(g, [[sx, -6, 1], [sx + 7, 10], [sx, 16], [sx - 7, 10]], { f: '#e8f8ff', l: '#4a6a98', lw: LS, h: '#ffffff', hi: [[[sx - 3, 8], [sx - 1, 4], [sx - 4, 12]]] }); }
  if (E.sweat === 2) { const sx = view === 'side' ? 20 : view === 'q' ? 46 : 62, sy = 26; cel(g, [[sx, sy - 6, 1], [sx + 6, sy + 8], [sx, sy + 13], [sx - 6, sy + 8]], { f: '#e8f8ff', l: '#4a6a98', lw: LS, h: '#ffffff' }); }
  FL(0);
}
function bodyK(g, P, view, E, kind) {
  const dx = view === 'front' ? 0 : view === 'q' ? -14 : -34, dy = E.shoulders || 0, B = 700;
  const k = kind === 'old' ? .8 : kind === 'cond' ? 1.06 : 1, X = x => x * k + dx, dr = kind === 'old' ? 24 : 0;
  const C = kind === 'old' ? P.sari : P.jacket;
  cel(g, [[X(-200), B, 1], [X(-184), 206 + dy + dr], [X(-140), 158 + dy + dr * .6], [X(-60), 138 + dy * .5], [X(50), 138 + dy * .5], [X(124), 156 + dy + dr * .6], [X(168), 204 + dy + dr], [X(184), B, 1]], { f: C.f, s: C.s, so: [-30, -10], h: C.h, ho: [8, 6], l: C.l, lw: LW * 1.1,
    clipFn: gg => {
      if (kind === 'arjun') { gg.fillStyle = P.stripe.f; gg.fill(poly([[X(-172), 214 + dy], [X(-156), 190 + dy], [X(-140), B], [X(-166), B]])); gg.fill(poly([[X(150), 190 + dy], [X(166), 214 + dy], [X(162), B], [X(138), B]])); }
      if (kind === 'old') { gg.fillStyle = P.border.f; gg.fill(poly([[X(60), 140], [X(84), 146], [X(-150), B], [X(-190), B]])); gg.strokeStyle = P.sari.l; gg.lineWidth = LW * .8; for (let i = 0; i < 5; i++) { gg.beginPath(); gg.moveTo(X(100 - i * 26), 160 + i * 8); gg.lineTo(X(-110 - i * 30), B); gg.stroke(); } }
      if (kind === 'cond') { gg.fillStyle = P.strap.f; gg.fill(poly([[X(96), 150], [X(124), 160], [X(-120), 560], [X(-150), 540]])); gg.strokeStyle = P.jacket.l; gg.lineWidth = LW; gg.strokeRect(X(30), 250, 70, 80); for (let i = 0; i < 4; i++) { gg.beginPath(); gg.arc(X(0), 220 + i * 90, 5, 0, TAU); gg.stroke(); } gg.beginPath(); gg.moveTo(X(-10), 160); gg.lineTo(X(-8), B); gg.stroke(); }
    } });
}
function collarK(g, P, view, E, kind) {
  const dx = view === 'front' ? 0 : view === 'q' ? -14 : -34, dy = E.shoulders || 0;
  if (kind === 'arjun') {
    cel(g, [[-64 + dx, 146 + dy * .5], [-40 + dx, 120 + dy * .5], [40 + dx, 120 + dy * .5], [62 + dx, 146 + dy * .5], [40 + dx, 160], [-40 + dx, 160]], { f: P.jacket.f, s: P.jacket.s, so: [-8, -8], l: P.jacket.l, lw: LW });
    line(g, [[2 + dx, 158], [6 + dx, 700]], P.jacket.l, LW);
  } else {
    cel(g, poly([[-52 + dx, 124 + dy * .5], [-6 + dx, 146], [-26 + dx, 190], [-60 + dx, 152]]), { f: P.jacket.h, s: P.jacket.f, so: [-6, -4], l: P.jacket.l, lw: LW });
    cel(g, poly([[46 + dx, 124 + dy * .5], [2 + dx, 146], [22 + dx, 188], [56 + dx, 150]]), { f: P.jacket.h, s: P.jacket.f, so: [-6, -4], l: P.jacket.l, lw: LW });
  }
}
// back of the head (Arjun seen from behind) + shoulders
function backHead(g, P, o = {}) {
  const lx = -1, ly = -.8, SO = k => [lx * k, ly * k];
  g.save(); g.translate(0, -34);
  if (o.body !== false) bodyK(g, P, 'front', {}, 'arjun');
  cel(g, poly([[-34, 60], [34, 60], [38, 140], [-38, 140]]), { f: P.skin.f, s: P.skin.s, so: [-12, 0], l: P.skin.l, lw: LS });
  if (o.body !== false) cel(g, [[-64, 146], [-40, 122], [40, 122], [62, 146], [40, 162], [-40, 162]], { f: P.jacket.f, s: P.jacket.s, so: [-8, -8], l: P.jacket.l, lw: LW });
  g.restore();
  earK(g, P, -78, 8); g.save(); g.scale(-1, 1); earK(g, P, -78, 8); g.restore();
  const hs = { f: P.hair.f, s: P.hair.s, h: P.hair.h, l: P.hair.l, lw: LH, rim: o.rim };
  cel(g, [[-78, -8], [-84, -50], [-62, -90], [-22, -108], [24, -106], [62, -88], [82, -48], [78, -6], [72, 34, 1], [56, 20], [48, 62, 1], [30, 40], [16, 70, 1], [0, 44], [-18, 68, 1], [-32, 42], [-50, 60, 1], [-58, 24], [-74, 36, 1]], { ...hs, so: SO(12) });
  for (const [x0, x1, ty, b] of [[-50, -20, 30, -4], [-22, 8, 44, 2], [6, 36, 36, 4], [34, 60, 20, 6]]) line(g, lock(x0, -70, x1, -70, (x0 + x1) / 2 + b, ty, b).slice(1, 4), mix(P.hair.l, P.hair.s, .4), LH * .7);
  g.save(); g.clip(path([[-78, -8], [-84, -50], [-62, -90], [-22, -108], [24, -106], [62, -88], [82, -48], [78, -6], [60, 20], [-60, 20]])); halo(g, P, 0, -30, 76, 50, Math.PI * 1.08, Math.PI * 1.92, 8, 9); g.restore();
}
function sideMouth(g, P, type) {
  const lc = P.skin.l;
  if (type === 'closed' || type === 'set') { line(g, [[69, 69], [77, 69]], lc, LS * 1.05); }
  else if (type === 'smile') line(g, [[67, 66], [71, 70], [77, 69]], lc, LS * 1.05);
  else { const MP = path([[69, 67, 1], [78, 66], [76, type === 'pant' ? 79 : 75], [70, 74]], true); g.fillStyle = '#5a1a2a'; g.fill(MP); g.strokeStyle = lc; g.lineWidth = LS * LWK.k; g.stroke(MP); }
}
