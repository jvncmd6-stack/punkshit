const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const width of [320,390,430]){
   const page=await browser.newPage({viewport:{width,height:650},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    if(u.origin!=='https://tree67.test')return r.abort();
    if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
    return r.fulfill({json:{}});
   });
   await page.clock.setFixedTime(new Date('2026-12-24T12:00:00+07:00'));
   await page.goto('https://tree67.test/index.html');
   await page.evaluate(()=>{
    const owner='1',look={hat:'kupluk',scarf:'cemara',face:'ceria',badge:'star'};
    const core=window.PunkCore;core.S.user={id:owner,name:'Fixture',role:'member'};
    window.PunkAPI.get=async()=>({items:[]});
    window.PunkAPI.post=async(url,b)=>{
     if(url.endsWith('/tree67')){window.saved=b;window.writes=(window.writes||0)+1}
     return {data:{phase:'open',owner,owned:[],tree:window.saved?.style||'gold',ornaments:window.saved?.ornaments||null,look,stories:[]}};
    };
    window.ask49=async()=>false;
    core.openApp('event');
   });
   await page.locator('.calendarSeason66').click();
   const sheet=page.locator('#sh.open'),stage=sheet.locator('.treeStage67');
   await sheet.getByRole('button',{name:'Hias pohon'}).click();
   assert.ok(await stage.isVisible());
   assert.ok(await sheet.locator('.globeStage63').isHidden());
   const pt=async l=>{const r=await l.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
   const from=await pt(sheet.locator('[data-jewel67="2"]')),to=await pt(sheet.locator('[data-branch67="3"]'));
   const cdp=await page.context().newCDPSession(page);
   const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
   await touch('touchStart',from);
   await touch('touchMove',{x:(from.x+to.x)/2,y:(from.y+to.y)/2});
   await touch('touchMove',to);
   await touch('touchEnd');
   assert.match(await sheet.locator('[data-branch67="3"]').getAttribute('aria-label'),/Permen/,'drag commits exact branch');
   assert.equal(await page.evaluate(()=>window.writes??0),0);
   await sheet.locator('[data-jewel67="0"]').tap();
   await sheet.locator('[data-branch67="0"]').tap();
   assert.match(await sheet.locator('[data-branch67="0"]').getAttribute('aria-label'),/kosong/);
   await sheet.locator('[data-edit-back64]').click();
   assert.ok(await stage.isVisible(),'unsaved changes are not discarded after rejecting confirmation');
   if(width===390&&process.env.TREE67_SCREENSHOT)await sheet.locator('.field60').screenshot({path:process.env.TREE67_SCREENSHOT});
   await sheet.locator('[data-save-tree63]').click();
   await sheet.getByText('Ornamen tersimpan.').waitFor();
   const saved=await page.evaluate(()=>window.saved);
   assert.equal(saved.ornaments[0],0);assert.equal(saved.ornaments[3],2);
   assert.equal(await page.evaluate(()=>window.writes),1);
   await sheet.locator('[data-edit-back64]').click();
   await sheet.locator('.globeStage63:visible').waitFor();
   assert.equal(await sheet.locator('.art52 [data-ornament67="0"]').count(),0);
   assert.equal(await sheet.locator('.art52 [data-ornament67="3"]').count(),1);
   await page.evaluate(()=>window.PunkCore.shut());
   await page.locator('.calendarSeason66').click();
   await sheet.getByRole('button',{name:'Hias pohon'}).click();
   assert.match(await sheet.locator('[data-branch67="3"]').getAttribute('aria-label'),/Permen/,'saved arrangement reloads');
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('OK V6.7 Afterglow: real entry, mobile touch drag, tap fallback, preview and persistence at 320/390/430');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
