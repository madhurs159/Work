// YouTube thumbnail 1280x720: node thumb.js <ep> "<line 1>" "<line 2>" [focusX%] [bgWidth]   -> <ep>/thumb.jpg (bg: <ep>/thumb_bg.jpg, a frame from final.mp4)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [ep, l1, l2, fx = '30', sz = '1500'] = process.argv.slice(2), D = path.join(__dirname, ep), F = `file://${__dirname}/node_modules/@fontsource`;
const bg = fs.readFileSync(path.join(D, 'thumb_bg.jpg')).toString('base64');
const html = `<html><head><style>
@font-face{font-family:Rozha;src:url(${F}/rozha-one/files/rozha-one-devanagari-400-normal.woff2)}
@font-face{font-family:Mukta;font-weight:800;src:url(${F}/mukta/files/mukta-devanagari-800-normal.woff2)}
body{margin:0;width:1280px;height:720px;overflow:hidden;position:relative;background:#000}
.bg{position:absolute;inset:0;background:url(data:image/jpeg;base64,${bg}) ${fx}% 0/${sz}px auto;filter:saturate(1.3) contrast(1.1)}
.sh{position:absolute;inset:0;background:linear-gradient(90deg,#0000 30%,#000d 62%),linear-gradient(0deg,#000a,#0000 30%)}
.t{position:absolute;right:40px;top:130px;width:640px;text-align:right;font:128px/1.08 Rozha;color:#ffe14a;
  -webkit-text-stroke:3px #000;text-shadow:0 0 30px #000,6px 6px 0 #000}
.t span{color:#ff2b2b;display:block}
.tag{position:absolute;left:28px;top:26px;padding:6px 20px;background:#e01010;color:#fff;font:800 40px Mukta;border-radius:6px;box-shadow:0 4px 16px #000}
</style></head><body><div class=bg></div><div class=sh></div><div class=tag>हॉरर कहानी</div>
<div class=t>${l1}<span>${l2}</span></div></body></html>`;
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await pg.setContent(html); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200);
  await pg.screenshot({ path: path.join(D, 'thumb.jpg'), type: 'jpeg', quality: 90 }); await b.close(); console.log(ep, 'thumb.jpg');
})();
