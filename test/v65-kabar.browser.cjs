const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const width of [320,390]){
   const p=await browser.newPage({viewport:{width,height:680},reducedMotion:'reduce'});
   const origin='https://kabar-fixture.test';
   await p.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
    const file=path.resolve('.'+u.pathname);
    if(file.startsWith(process.cwd()+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
    return r.fulfill({json:{}});
   });
   await p.goto(origin+'/index.html');
   await p.evaluate(()=>{
    const C=window.PunkCore;
    window.testKabar={opens:[],writes:[],available:false};
    window.PunkAPI.get=async url=>url.endsWith('/notices')?
     {owner:'65-uji',items:[{key:'letter:l',type:'letter',id:'exact-l',at:Date.now(),read:false,sender:'Private name',body:'Private body'}]}:{};
    window.PunkAPI.post=async (url,data)=>{testKabar.writes.push({url,data});return {owner:'65-uji',applied:data.keys}};
    window.PunkPostOffice.open=async (peer,opts)=>{testKabar.opens.push({peer,id:opts.noticeId});return testKabar.available};
    C.S.user={id:'65-uji',name:'Warga Uji',role:'member'};
    C.refresh();
   });
   const dock=p.locator('#dock');
   const badge=dock.locator('#count');
   await badge.getByText('1',{exact:true}).waitFor();
   assert.equal(await p.locator('#ph [data-id=markas][data-act=app]:visible').count(),1);
   assert.equal(await p.locator('#isl-pill').getAttribute('data-act'),null);
   const hero=p.locator('#priority[data-resume69]');
   await hero.getByText('SAMBUNG LAGI').waitFor();
   assert.doesNotMatch(await hero.innerText(),/Private name|Private body/);
   await hero.click();
   await p.waitForFunction(()=>testKabar.opens.length===1);
   assert.equal(await p.evaluate(()=>testKabar.writes.length),0,'failed destination not read');
   await p.evaluate(()=>testKabar.available=true);
   await dock.getByRole('button',{name:/Kabar, 1 belum dibaca/}).press('Enter');
   const notice=p.locator('button[data-notice45="letter:l"]');
   await notice.waitFor();
   assert.equal(await p.locator('.shortcuts48 svg').count(),3);
   assert.equal(await p.evaluate(()=>testKabar.writes.length),0);
   await notice.click();
   await p.waitForFunction(()=>testKabar.writes.length===1);
   assert.deepEqual(await p.evaluate(()=>testKabar.opens),[{peer:'',id:'exact-l'},{peer:'',id:'exact-l'}]);
   assert.deepEqual(await p.evaluate(()=>testKabar.writes[0]),{url:'/api/community45/read',data:{keys:['letter:l']}});
   assert.equal(await hero.count(),0,'priority clears after destination is opened and receipt is recorded');
   await p.evaluate(()=>{const C=window.PunkCore;C.S.user={id:'second',name:'Warga Kedua',role:'member'};C.refresh()});
   assert.equal(await hero.count(),0,'prior account is not shown on switch');
   await p.close();
  }
  console.log('OK V6.5 Kabar: one dock entry, visible unread badge, keyboard path, exact destination before mark-read');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
