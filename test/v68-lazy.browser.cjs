const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let chromium;
try { ({chromium} = require('playwright')); } catch { ({chromium} = require('playwright-core')); }
const root = path.resolve(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const deferred = [...index.matchAll(/<template data-feature68="([^"]+)" data-(?:src|href)="([^"?]+)\?v=[^"]+">/g)];
assert.equal(deferred.length, 11);
const group = key => deferred.filter(([, id]) => id === key).map(([, , url]) => url.slice(1));
const books = group('lapakwarga');
const arcade = group('arena');
const has = (list, asset) => list.filter(url => url === asset).length;
const firstGame = '/js/arena/games-core.js';
const lastGame = '/js/arena/games-extra.js';
const failedAsset = '/js/lapak/market-v2-views.js';
const marketAsset = '/js/lapak/market-v2.js';

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM || process.env.CHROMIUM_PATH || '/tmp/chromium',args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:650},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors = [], paths = [];
    page.on('pageerror', e => errors.push(e.message));
    let unblock;
    const delay = new Promise(r => {unblock = r;});
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://feature68.test') return route.abort();
      paths.push(url.pathname);
      if (url.pathname === firstGame) await delay;
      if (url.pathname === failedAsset && has(paths, failedAsset) === 1) return route.abort();
      const local = path.resolve(root,'.'+url.pathname);
      if (local.startsWith(root + path.sep) && fs.existsSync(local) && fs.statSync(local).isFile()) return route.fulfill({path:local});
      return route.fulfill({json:{}});
    });
    await page.clock.setFixedTime(new Date('2026-12-24T12:00:00+07:00'));
    await page.goto('https://feature68.test/index.html');
    assert.equal(paths.filter(p => [...books,...arcade].includes(p)).length, 0, 'Markas does not fetch any feature-only assets');

    await page.evaluate(() => {
      const C = window.PunkCore;
      const owner = '1';
      C.S.user = {id:owner,name:'Fixture',role:'member'};
      Object.assign(window.PunkArena.state,{loaded:true,profile:{level:3,xp:123}});
      window.PunkAPI.get = async url => url === '/api/warga-market/discover' ? {items:[{id:'1',title:'Poster Warga',price:25,stock:1,seller_name:'Anon',category:'Desain'}],saved:[],categories:['Desain'],stores:[],popular:[]} : {items:[]};
      window.PunkAPI.post = async () => ({data:{phase:'open',owner,owned:[],tree:'gold',ornaments:null,look:{hat:'kupluk',scarf:'cemara',face:'ceria',badge:'star'},stories:[]}});
      C.openApp('event');
    });
    await page.locator('.calendarSeason66').click();
    await page.locator('#sh.open .globeStage63:visible').waitFor();
    assert.equal(paths.filter(p => [...books,...arcade].includes(p)).length, 0, 'Calendar to Afterglow still opens without a lazy asset');
    await page.evaluate(() => {const C=window.PunkCore;C.shut();C.openApp('arena');C.refresh();});
    await page.getByRole('status').getByText('Menyiapkan Arena…').waitFor();
    assert.equal(await page.locator('.arena64launch').count(), 0);
    assert.equal(has(paths,lastGame),0,'game scripts execute sequentially');
    await page.evaluate(() => window.PunkCore.openApp('event'));
    unblock();
    await page.waitForFunction(() => [...document.scripts].some(s=>s.src.includes('/arena/games-extra.js')));
    await page.waitForTimeout(80);
    assert.equal(await page.locator('#av').getAttribute('data-screen'),'event','background completion does not pull the user out of Calendar');
    await page.evaluate(() => window.PunkCore.openApp('arena'));
    await page.locator('.arena64').waitFor();
    await page.getByRole('button',{name:/Mancing Galatama/}).click();
    await page.locator('#sh.open').getByRole('heading',{name:'Mancing Galatama'}).waitFor();
    assert.ok(arcade.every(p=>has(paths,p)===1),'Arena reuses its resources');
    assert.ok(books.every(p=>has(paths,p)===0),'Arena does not load Karya assets');

    await page.evaluate(() => {const C=window.PunkCore;C.shut();C.openApp('lapakwarga');});
    await page.getByRole('status').getByText('Karya Warga belum termuat.').waitFor();
    assert.equal(has(paths,marketAsset),0,'later dependencies are not loaded when one fails');
    await page.getByRole('button',{name:'Coba lagi',exact:true}).click();
    await page.getByRole('button',{name:/Poster Warga/}).waitFor();
    assert.equal(has(paths,failedAsset),2);
    assert.ok(books.filter(p=>p!==failedAsset).every(p=>has(paths,p)===1),'retry only reloads the failed dependency');
    await page.getByRole('button',{name:'Toko saya'}).click();
    await page.waitForTimeout(100);
    assert.deepEqual(errors,[]);
    console.log('OK V6.8: Markas/Afterglow skip 11 feature assets, Arena waits, Karya retries failed asset');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1});
