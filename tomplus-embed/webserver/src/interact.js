const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('request', r => { if (!r.url().startsWith('http://127.0.0.1:8765/')) errs.push('EXT ' + r.url()); });
  await p.goto('http://127.0.0.1:8765/tom-webserver-demo.html');
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const D = '#tomws-demo ';
  const go = async id => { await p.click(D + '[data-go=home]').catch(()=>{}); await p.waitForTimeout(200); await p.click(D + `[data-go=${id}]`); await p.waitForTimeout(300); };
  const txt = async sel => (await p.locator(D + sel).first().innerText());
  const toast = async () => (await p.locator(D + '.tomws-toast').innerText());
  // charging scenario
  await p.selectOption(D + '.tomws-scen', 'charge');
  await go('monitor'); await p.waitForTimeout(3500);
  console.log('monitor charging:', (await txt('.tomws-grid2')).split('\n').filter(l=>/Charg/.test(l)).join(' | '));
  await go('chg'); await p.waitForTimeout(3200);
  console.log('status:', await txt('.tomws-chst'), '| row1:', (await txt('.tomws-chh tr')).replace(/\s+/g,' '));
  await p.click(D + '[data-act=abort]'); await p.waitForTimeout(400);
  console.log('after abort:', await txt('.tomws-chst'), '| row1:', (await txt('.tomws-chh tr')).replace(/\s+/g,' '), '| toast:', await toast(), '| scen:', await p.inputValue(D+'.tomws-scen'));
  // alarm add
  await go('alarm');
  await p.selectOption(D + '[name=aitem]', 'Battery SOC'); await p.selectOption(D + '[name=acond]', 'lower'); await p.fill(D + '[name=aval]', '90'); await p.fill(D + '[name=acmd]', 'cmd/test');
  console.log('pin2 option disabled:', await p.locator(D + '[name=aact] option[value="pin 2 active"]').isDisabled(), 'pin1:', await p.locator(D + '[name=aact] option[value="pin 1 active"]').isDisabled());
  await p.click(D + '[data-act=addalarm]'); await p.waitForTimeout(500);
  console.log('alarm row4:', (await p.locator(D + 'table').first().locator('tr').nth(4).innerText()).replace(/\s+/g,' '), '| toast:', await toast());
  await p.waitForTimeout(2000);
  console.log('popup:', await p.locator(D + '.tomws-pop').isVisible(), (await p.locator(D+'.tomws-pop').innerText()).replace(/\s+/g,' '));
  await go('alog'); console.log('alog row1:', (await p.locator(D + 'table tr').nth(1).innerText()).replace(/\s+/g,' '));
  await p.click(D + '[data-act=dellog][data-i="0"]'); await p.waitForTimeout(400);
  console.log('alog row1 after remove:', (await p.locator(D + 'table tr').nth(1).innerText()).replace(/\s+/g,' '));
  await go('alarm'); await p.click(D + '[data-act=delalarm][data-i="3"]'); await p.waitForTimeout(400);
  console.log('alarm row4 after remove:', (await p.locator(D + 'table').first().locator('tr').nth(4).innerText()).replace(/\s+/g,' '));
  // expansion IR
  await go('exp');
  await p.check(D + 'input[name=pm1][value="4"]'); await p.click(D + '[data-act=savepin][data-k="1"]'); await p.waitForTimeout(500);
  console.log('IR table present:', await p.locator(D + '.tomws-mon-ir').count(), '| toast:', await toast());
  await p.check(D + 'input[name=pm0][value="3"]'); console.log('output type visible:', await p.locator(D + '.tomws-ot0').isVisible());
  await p.waitForTimeout(8500); console.log('IR monitor:', JSON.stringify(await p.inputValue(D + '.tomws-mon-ir')));
  await p.locator(D + '.tomws-vp').evaluate(e => e.scrollTop = 600);
  await p.locator(D).screenshot({ path: '/home/user/tomplus-embed/webserver/shots/interact-exp-ir-1280.png' });
  // network
  await go('net');
  await p.click(D + '[data-act=eye][data-f=key0]'); console.log('key0 type after O:', await p.getAttribute(D + '[name=key0]', 'type'));
  await p.uncheck(D + '[name=wweb]'); await p.click(D + '[data-act=savewifi]'); await p.waitForTimeout(400);
  console.log('overlay:', (await txt('.tomws-ov')).replace(/\s+/g,' '));
  await p.locator(D).screenshot({ path: '/home/user/tomplus-embed/webserver/shots/interact-webserver-off-1280.png' });
  await p.click(D + '[data-act=webon]'); await p.waitForTimeout(400);
  // OTA
  await go('ota');
  await p.click(D + '[data-act=otabin]'); console.log('no file toast:', await toast());
  await p.click(D + '[data-act=browse][data-k=bin]'); await p.waitForTimeout(200);
  await p.locator(D).screenshot({ path: '/home/user/tomplus-embed/webserver/shots/interact-ota-filepicker-1280.png' });
  await p.click(D + '[data-act=pickfile][data-n="ESP32_Fw25_71_2.bin"]');
  await p.click(D + '[data-act=otabin]'); await p.waitForTimeout(4500);
  await p.locator(D).screenshot({ path: '/home/user/tomplus-embed/webserver/shots/interact-ota-progress-1280.png' });
  console.log('progress:', await txt('.tomws-binprog'));
  await p.waitForTimeout(6000); console.log('overlay:', (await txt('.tomws-ov')).replace(/\s+/g,' '));
  await p.waitForTimeout(4500); console.log('url after reboot:', await txt('.tomws-url-t'));
  await go('ota'); console.log('fw info:', (await p.locator(D + 'table').first().innerText()).split('\n').slice(1,5).join(' | '));
  // LCD interrupted
  await p.click(D + '[data-act=browse][data-k=lcd]'); await p.click(D + '[data-act=pickfile][data-n="ToMPlus_LCD_v25.tft"]');
  await p.click(D + '[data-act=otalcd]'); await p.waitForTimeout(3000); console.log('lcd:', await txt('.tomws-lcdtxt'));
  await p.click(D + '[data-go=home]'); await p.waitForTimeout(300); console.log('lcd interrupted toast:', await toast());
  // backup
  await go('ota');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click(D + '[data-act=backup]')]);
  console.log('download:', dl.suggestedFilename());
  await p.click(D + '[data-act=upgrade]'); console.log('upgrade msg:', await txt('.tomws-upmsg'));
  // adv items scroll
  await go('adv');
  await p.selectOption(D + '[name=spage]', 'Gyro'); await p.selectOption(D + '[name=spos]', '2'); await p.fill(D + '[name=sfreq]', '3'); await p.fill(D + '[name=si0]', '60'); await p.fill(D + '[name=si1]', '61');
  await p.click(D + '[data-act=savescroll]'); await p.waitForTimeout(400);
  console.log('scroll gyro row:', (await p.locator(D + 'table').nth(3).locator('tr').nth(3).innerText()));
  // time
  await go('time'); await p.fill(D + '[name=th]', '08'); await p.fill(D + '[name=tm]', '05'); await p.click(D + '[data-act=settime]'); await p.waitForTimeout(400);
  console.log('time toast:', await toast(), '| hours now:', await p.inputValue(D + '[name=th]'));
  // diag
  await go('diag'); await p.click(D + '[data-act=delerr]'); await p.waitForTimeout(400); console.log('diag row1:', JSON.stringify(await p.locator(D + 'table tr').nth(2).innerText()));
  // back / forward
  await p.click(D + '[data-act=back]'); await p.waitForTimeout(400); console.log('after back:', await txt('.tomws-url-t'));
  await p.click(D + '[data-act=back]'); await p.waitForTimeout(400); console.log('after back2:', await txt('.tomws-url-t'));
  await p.click(D + '[data-act=fwd]'); await p.waitForTimeout(400); console.log('after fwd:', await txt('.tomws-url-t'));
  // drive -> park creates trip
  await p.selectOption(D + '.tomws-scen', 'drive'); await p.waitForTimeout(12000); await p.selectOption(D + '.tomws-scen', 'park');
  await go('trip'); console.log('trip hist row1:', (await p.locator(D + 'table').nth(1).locator('tr').nth(1).innerText()).replace(/\s+/g,' '));
  // persistence
  await p.reload(); await p.waitForTimeout(500); await go('alarm');
  console.log('persisted alarm row4:', (await p.locator(D + 'table').first().locator('tr').nth(4).innerText()).replace(/\s+/g,' '));
  await go('ota'); console.log('persisted fw:', (await p.locator(D + 'table').first().locator('tr').nth(1).innerText()).replace(/\s+/g,' '));
  console.log('ERRORS:', errs.join('\n') || 'none');
  await b.close();
})();
