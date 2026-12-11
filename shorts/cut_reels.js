// Standalone vertical reels (from 11 Dec): each reel is a complete mini-story of 25–40 s built from one or more
// segments of final.mp4 (hook first, then setup, then payoff). No "part n/7".
// usage (from shorts/): node cut_reels.js <ep> [only=3,4]   reads <ep>/reels.json:
// { "title": "…", "reels": [ { "n": 3, "hook": "…", "segs": [["b2","b2"], ["c1","c2"]] } ] }  -> <ep>/shorts/short<n>.mp4
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ep = process.argv[2], D = path.resolve(ep), OUT = path.join(D, 'shorts');
const only = (process.argv[3] || '').replace('only=', '').split(',').filter(Boolean).map(Number);
const T = JSON.parse(fs.readFileSync(path.join(D, 'timings.json'))).lines, at = id => { const l = T.find(x => x.id === id); if (!l) throw new Error('no line ' + id); return l; };
const R = JSON.parse(fs.readFileSync(path.join(D, 'reels.json')));
const F = `file://${path.resolve('node_modules/@fontsource')}`;
const html = (hook) => `<html><head><style>
@font-face{font-family:Mukta;font-weight:800;src:url(${F}/mukta/files/mukta-devanagari-800-normal.woff2)}
@font-face{font-family:Mukta;font-weight:800;src:url(${F}/mukta/files/mukta-latin-800-normal.woff2);unicode-range:U+0000-00FF,U+2026}
@font-face{font-family:Rozha;src:url(${F}/rozha-one/files/rozha-one-devanagari-400-normal.woff2)}
body{margin:0;width:1080px;height:1920px;position:relative;text-align:center;color:#fff0a0;text-shadow:0 6px 18px #000,0 0 4px #000}
.h{position:absolute;top:170px;left:60px;right:60px;font:800 70px Mukta;line-height:1.22;color:#fff}
.t{position:absolute;top:1530px;width:100%;font:92px Rozha}
.c{position:absolute;top:1700px;width:100%;font:800 42px Mukta;color:#8ff4ff}
</style></head><body><div class=h>${hook}</div><div class=t>${R.title}</div><div class=c>पूरी कहानी चैनल पर ▶</div></body></html>`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const r of R.reels) {
    if (only.length && !only.includes(r.n)) continue;
    const segs = r.segs.map(([a, z]) => [Math.max(0, at(a).start - .25), at(z).end + .45]);
    const total = segs.reduce((s, [a, z]) => s + z - a, 0), png = path.join(OUT, `ov${r.n}.png`);
    await pg.setContent(html(r.hook)); await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: png, omitBackground: true });
    const n = segs.length; let fc = `[0:v]split=${n}${segs.map((_, i) => `[s${i}]`).join('')};[0:a]asplit=${n}${segs.map((_, i) => `[t${i}]`).join('')};`;
    segs.forEach(([a, z], i) => { const d = z - a;
      fc += `[s${i}]trim=${a.toFixed(3)}:${z.toFixed(3)},setpts=PTS-STARTPTS[v${i}];[t${i}]atrim=${a.toFixed(3)}:${z.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=${(d - .15).toFixed(3)}:d=0.15[a${i}];`; });
    fc += segs.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${segs.length}:v=1:a=1[cv][ca];` +
      `[cv]split[x][y];[x]scale=-2:1920,crop=1080:1920,gblur=sigma=40,eq=brightness=-0.25[bg];` +
      `[y]crop=1216:1080,scale=1080:960[fg];[bg][fg]overlay=0:480[vo];[vo][1:v]overlay=0:0,fade=t=out:st=${(total - .4).toFixed(2)}:d=0.4[v]`;
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', path.join(D, 'final.mp4'), '-i', png, '-filter_complex', fc,
      '-map', '[v]', '-map', '[ca]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-level', '4.0', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(OUT, `short${r.n}.mp4`)], { stdio: 'inherit' });
    fs.unlinkSync(png); console.log('short', r.n, total.toFixed(1) + 's');
  }
  await b.close();
})();
