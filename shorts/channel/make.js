// Channel art: node channel/make.js (run from shorts/)
const { chromium } = require('playwright'); const D = __dirname, F = `file://${D}/../node_modules/@fontsource`;
const css = `@font-face{font-family:Rozha;src:url(${F}/rozha-one/files/rozha-one-devanagari-400-normal.woff2)}
@font-face{font-family:Mukta;font-weight:800;src:url(${F}/mukta/files/mukta-devanagari-800-normal.woff2)}
@font-face{font-family:Mukta;font-weight:800;src:url(${F}/mukta/files/mukta-latin-800-normal.woff2);unicode-range:U+0000-00FF}
body{margin:0;overflow:hidden;background:#05060d;color:#fff0a0;text-shadow:0 6px 24px #000,0 0 6px #000}`;
const pages = {
  logo: [800, 800, `<div style="width:800px;height:800px;background:radial-gradient(circle at 50% 38%,#c0182833 0,#05060d 62%)">
   <div style="position:absolute;top:70px;left:0;right:0;text-align:center;font:150px Rozha;color:#ff3a3a;text-shadow:0 0 40px #ff2020">12:02</div>
   <div style="position:absolute;top:330px;left:0;right:0;text-align:center;font:170px/1.05 Rozha">आधी रात<br><span style="font-size:120px;color:#8ff4ff">की कहानियाँ</span></div></div>`],
  banner: [2560, 1440, `<div style="width:2560px;height:1440px;background:url(data:image/jpeg;base64,${require("fs").readFileSync(D + "/bg.jpg").toString("base64")}) 50% 0/3200px auto;filter:brightness(.55)"></div>
   <div style="position:absolute;inset:0;background:radial-gradient(ellipse 900px 300px at 50% 50%,#05060de0,#05060d30)"></div>
   <div style="position:absolute;left:0;right:0;text-align:center;top:560px;font:150px Rozha">आधी रात की कहानियाँ</div>
   <div style="position:absolute;left:0;right:0;text-align:center;top:760px;font:800 50px Mukta;color:#8ff4ff">हर हफ़्ते एक नई डरावनी कहानी · हिंदी</div>`],
};
(async () => {
  const b = await chromium.launch();
  for (const [n, [w, h, body]] of Object.entries(pages)) {
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    await pg.setContent(`<html><head><style>${css}</style></head><body>${body}</body></html>`);
    await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    await pg.screenshot({ path: `${D}/${n}.png` }); console.log(n);
  }
  await b.close();
})();
