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
      const duo=lobby.getByRole('button',{name:/Sesi Duo/});
      assert.equal(await duo.isVisible(), true);
      const longPeer='W'.repeat(32);
      await page.evaluate(peer=>{
        const api=window.PunkAPI, get=api.get, post=api.post;
        api.get=(path,...args)=>path==='/api/moments36/list'?Promise.resolve({data:[]}):get.call(api,path,...args);
        api.post=(path,...args)=>path==='/api/tandem51'?Promise.resolve({data:{owner:String(window.PunkCore.S.user.id),items:[{id:'long-peer-test',peer,phase:'x',mine:true}]}}):post.call(api,path,...args);
      },longPeer);
      await duo.click();
      const row=page.locator('.duoSession57');
      await row.waitFor();
      assert.match(await row.innerText(),/Capit Tandem.*Giliran lu/s);
      const peer=await row.locator('.duoSessionPeer57').evaluate(el=>({handle:el.textContent,wrap:getComputedStyle(el).whiteSpace,ellipsis:getComputedStyle(el).textOverflow,clip:el.scrollWidth>el.clientWidth}));
      assert.deepEqual(peer,{handle:longPeer,wrap:'nowrap',ellipsis:'ellipsis',clip:true});
      await page.locator('#sh [data-act=shut]').first().click();
      await lobby.getByRole('button',{name:'Solo',exact:true}).click();
      await lobby.getByRole('button',{name:/Mancing Galatama/}).click();
      const sheet=page.locator('#sh');
      await sheet.getByRole('heading',{name:'Mancing Galatama'}).waitFor();
      assert.equal(await sheet.locator('[data-act=fish-cast]').count(),3);
      await sheet.getByRole('button',{name:'Kembali ke Arena'}).click();
      await sheet.locator('.a35play').waitFor({state:'hidden'});
      await page.evaluate(()=>{
        const A=window.PunkArena,S=window.PunkCore;
        A.state.dailyPscEarned=A.state.dailyPscCap;
        A.state.fishQuota={left:0,cooldownEndsAt:Date.now()+1000*60*60};
        window.arenaPracticeCalls69=[];
        const post=window.PunkAPI.post;
        window.PunkAPI.post=(url,...rest)=>{
          if(url.startsWith('/api/arena/'))window.arenaPracticeCalls69.push(url);
          return post(url,...rest);
        };
        S.refresh();
      });
      assert.match(await lobby.locator('.arenaCap69').innerText(),/Kuota PSC hari ini habis/);
      assert.match(await lobby.locator('.arenaMetrics69').innerText(),/Skor.*XP.*PSC/);
      await lobby.getByRole('button',{name:/Mancing Galatama/}).click();
      await sheet.getByRole('heading',{name:'Latihan Mancing'}).waitFor();
      assert.equal(await sheet.locator('[data-act=fish-cast]').count(),0);
      assert.equal(await sheet.locator('[data-fish-practice57]').count(),3);
      await sheet.getByRole('button',{name:'Kembali ke Arena'}).click();
      await lobby.getByRole('button',{name:'Latihan Mancing',exact:true}).click();
      await sheet.getByRole('heading',{name:'Latihan Mancing'}).waitFor();
      await sheet.getByRole('button',{name:/Tepi danau/}).click();
      await sheet.getByRole('button',{name:'Akhiri latihan'}).click();
      await sheet.locator('.a35play').waitFor({state:'hidden'});
      await lobby.getByRole('button',{name:'Latihan Mancing',exact:true}).click();
      await sheet.getByRole('button',{name:/Palung/}).click();
      await sheet.getByRole('button',{name:'Ulangi latihan'}).waitFor({timeout:18000});
      assert.match(await sheet.locator('.a35end h2').innerText(),/tanpa XP atau PSC/);
      await sheet.getByRole('button',{name:'Ganti lokasi'}).click();
      assert.equal(await sheet.locator('[data-fish-practice57]').count(),3);
      await sheet.getByRole('button',{name:'Kembali ke Arena'}).click();
      assert.deepEqual(await page.evaluate(()=>window.arenaPracticeCalls69),[]);
      await page.evaluate(()=>{
        // Capped PSC doesn't stop fishing for an inventory item and XP.
        window.PunkArena.state.fishQuota={left:1,cooldownEndsAt:0};
        window.PunkCore.refresh();
      });
      await lobby.getByRole('button',{name:/Mancing Galatama/}).click();
      assert.equal(await sheet.locator('[data-act=fish-cast]').count(),3);
      await page.close();
    }
    console.log('OK V6.9 Arena entry at 320px / 390px: progress, 5 games, rules, Duo, capped/solo practice, cancel/restart, 0 practice API calls');
  } finally { await browser.close(); }
})().catch(err => {console.error(err);process.exitCode=1});
