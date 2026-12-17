const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = 'http://127.0.0.1:8765/';
  const file = process.argv[2] || 'tom-webserver-demo.html';
  const pages = (process.argv[3]||'home,monitor,trip,net,exp,alarm,alog,ota,adv,chg,time,btom,diag').split(',');
  const widths = (process.argv[4]||'1280,375').split(',').map(Number);
  const errs = [];
  for (const w of widths) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') errs.push(w + ' ' + m.text()); });
    p.on('pageerror', e => errs.push(w + ' PAGEERROR ' + e.message));
    p.on('request', r => { if (!r.url().startsWith(base)) errs.push('EXTERNAL REQUEST ' + r.url()); });
    await p.goto(base + file);
    await p.waitForTimeout(600);
    for (const pg of pages) {
      if (pg !== 'home') { await p.click('#tomws-demo [data-go=home]').catch(()=>{}); await p.waitForTimeout(250); await p.click(`#tomws-demo [data-go=${pg}]`); }
      await p.waitForTimeout(500);
      // expand viewport to full content height for the screenshot
      const tag = file.replace('.html','');
      await p.locator('#tomws-demo').screenshot({ path: `shots/${tag}-${pg}-${w}.png` });
      await p.evaluate(() => { const v = document.querySelector('#tomws-demo .tomws-vp'); v.dataset.h = v.style.height; v.style.height = 'auto'; });
      await p.locator('#tomws-demo').screenshot({ path: `shots/${tag}-${pg}-${w}-full.png` });
      await p.evaluate(() => { const v = document.querySelector('#tomws-demo .tomws-vp'); v.style.height = v.dataset.h; });
    }
    await ctx.close();
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
