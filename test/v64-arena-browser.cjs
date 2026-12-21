// Optional UI regression: run with Playwright and Chromium installed.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM, args:['--no-sandbox']});
  try {
    for (const width of [320, 390]) {
      const page = await browser.newPage({viewport:{width,height:760},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      await page.route('**/*', r => {
        const url = new URL(r.request().url());
        if (url.origin !== 'https://arena-fixture.test') return r.abort();
        const local = path.resolve(root, '.'+url.pathname);
        if (local.startsWith(root + path.sep) && fs.existsSync(local) && fs.statSync(local).isFile()) return r.fulfill({path:local});
        return r.fulfill({json:{}});
      });
      await page.goto('https://arena-fixture.test/index.html');
      await page.evaluate(() => {
        window.PunkCore.S.user = {id:'arena-fixture', name:'Fixture', role:'member'};
        const state = window.PunkArena.state;
        Object.assign(state,{loaded:true,profile:{level:3,xp:123},dailyPscEarned:25,dailyPscCap:120});
        window.PunkCore.openApp('arena');
      });
      const lobby = page.locator('.arena64');
      await lobby.waitFor();
      const back=await page.locator('#nav .bk').boundingBox();
      const status=await page.locator('#ph .sb').boundingBox();
      const bar=await page.locator('#nav').boundingBox();
      assert.ok(back.y>=status.y+status.height-1&&back.y-bar.y<78,JSON.stringify({width,back,status,bar}));
      assert.match(await lobby.locator('.arena64meta').innerText(), /123 XP.*95 PSC/s);
      assert.equal(await lobby.locator('.arena64launch:visible').count(), 5);
      const art=lobby.locator('.arena64launch:visible [data-arena-art65]');
      assert.deepEqual(await art.evaluateAll(nodes=>nodes.map(n=>n.dataset.arenaArt65)), ['capit','mancing','memory','reaction','quiz']);
      assert((await art.first().boundingBox()).width>=26);
      assert(!(await page.evaluate(()=>window.PunkArena.icon(3))).includes('data-arena-art65'));
      const last = await lobby.getByRole('button',{name:/Punk Quiz/}).boundingBox();
      assert.ok(last && last.y+last.height<=760, JSON.stringify(last));
      assert.ok(await lobby.evaluate(el => el.scrollWidth <= el.clientWidth+1));
      let rule = lobby.getByText('Aturan',{exact:true}).nth(2);
      let practice = lobby.getByRole('button',{name:/Latihan Memory/});
      assert.equal(await practice.isVisible(), false);
      await rule.click();
      assert.equal(await practice.isVisible(), true);
      await rule.click();
      assert.equal(await practice.isVisible(), false);
      await lobby.getByRole('button',{name:'Duo',exact:true}).click();
      assert.equal(await lobby.getByRole('button',{name:/Sesi Duo/}).isVisible(), true);
      await lobby.getByRole('button',{name:'Solo',exact:true}).click();
      await lobby.getByRole('button',{name:/Mancing Galatama/}).click();
      await page.locator('#sh.open').getByRole('heading',{name:'Mancing Galatama'}).waitFor();
      await page.close();
    }
    console.log('OK V6.4 Arena entry at 320px / 390px: progress, 5 games, rules, Duo, fishing');
  } finally { await browser.close(); }
})().catch(err => {console.error(err);process.exitCode=1});
