const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:320,height:620}});
  const origin='https://spark-fixture.test';
  const state={active:false,pairId:'jtest',partner:'teman',myConsent:false,partnerConsent:true,entries:[]};
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.pathname.startsWith('/api/spark/journal/')){
    const req=route.request();
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}});
    if(u.pathname.endsWith('/consent')){
     assert.equal(req.method(),'POST');
     state.active=state.myConsent=req.postDataJSON().allow;
    }
    return route.fulfill({json:u.pathname.endsWith('/pairs')?{pairs:[{pairId:state.pairId,partner:state.partner}]}:state,headers:{'Access-Control-Allow-Origin':origin}});
   }
   if(u.origin!==origin)return route.abort();
   if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:`<meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/css/spark-journal.css"><link rel="stylesheet" href="/css/spark61.css">
    <div id="pairGate" hidden></div><div id="p2Name">teman</div><dialog id="sparkDailyDialog"><p id="sdFeedback"></p></dialog>
    <script type="module">
    import {store} from '/js/spark/state.js?v=3301';
    store.DIRECT_TMA='fixture-no-real-credentials';store.MY_USN='uji';
    import '/js/spark/journal.js';
    document.getElementById('journalOpen').click();
    </script>`});
   const f=path.resolve('.'+u.pathname);
   return fs.existsSync(f)?route.fulfill({path:f}):route.abort();
  });
  await page.goto(origin);
  const q=s=>page.locator(s);
  await q('#jrConsentStatus').getByText('Partner sudah setuju. Giliran lu.').waitFor();
  assert(await q('#jrEditor').isHidden());
  if(process.env.JOURNAL_SCREENSHOT)await page.screenshot({path:process.env.JOURNAL_SCREENSHOT});
  const actionBox=await q("#jrConsent").boundingBox();
  assert(actionBox.y+actionBox.height<620,"primary action fits in the opening sheet");
  page.once('dialog',d=>d.accept());
  await q('#jrConsent').click();
  await page.getByText('Belum ada catatan bersama.').waitFor();
  assert.equal(await q('#jrConsentDetails').getAttribute('open'),null);
  await q('#jrEditor summary').click();
  await q('#jrKind').selectOption('capsule');
  assert(await q('#jrDate').isVisible());
  await q('#jrConsentDetails summary').click();
  page.once('dialog',d=>d.accept());
  await q('#jrConsent').click();
  await q('#jrConsentStatus').getByText('Partner sudah setuju. Giliran lu.').waitFor();
  assert(await q('#jrTimelineWrap').isHidden());
  assert.equal(await q('#journalDialog').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  assert.deepEqual(errors,[]);
  console.log('OK V6.4 Spark Journal Chromium: privacy, mutual consent, capsule, and revocation');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
