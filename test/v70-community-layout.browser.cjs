const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const width of [320,390,430]){
  const p=await browser.newPage({viewport:{width,height:720},isMobile:true,hasTouch:true});
  const host='https://fixture.test', errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve('.'+u.pathname);
   if(u.origin!==host)return r.abort();
   return f.startsWith(process.cwd()+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({json:{}});
  });
  await p.goto(host+'/index.html');
  await p.evaluate(()=>{
   const C=PunkCore,id='fixture',now=Date.now(),long='Panjang'.repeat(12);
   window.fixtureMode='empty';
   C.S.user={id,name:'Warga',role:'member'};
   PunkAPI.get=async url=>{
    if(url.endsWith('/notices'))return {owner:id,items:fixtureMode==='long'?[{key:'poll:1',type:'poll',at:now,title:long}]:[]};
    if(url.endsWith('/overview'))return {pendingMenfess:[{id:1,category:long,text:long,created_at:now}],users:[]};
    return {};
   };
   PunkAPI.post=async url=>{
    if(url.endsWith('/book'))return {data:{staff:false,issues:fixtureMode==='long'?[{id:1,published:now,title:long},{id:2,published:now-864e5,title:long}]:[{id:99,title:'Privat fixture',published:0}]}};
    if(url.endsWith('/issue'))return {data:{title:long,id:1,published:now,body:long}};
    return {data:{phase:'soon',stories:[]}};
   };
   C.openApp('museum');
  });
  const fits=async sel=>{
   const result=await p.locator(sel).evaluate(el=>({overflow:el.scrollWidth-el.clientWidth,width:el.getBoundingClientRect().width}));
   assert.ok(result.width>0&&result.overflow<=1,JSON.stringify({width,sel,result}));
  };
  await fits('.museum65');
  await p.locator('.museum65 [data-w41=book]').click();
  await p.getByText('Edisi perdana belum terbit.').waitFor();
  assert.equal(await p.getByText('Privat fixture').count(),0);
  await p.evaluate(()=>{PunkCore.shut();fixtureMode='long';});
  await p.locator('.museum65 [data-w41=book]').click();
  await p.locator('.chron62-archive summary').click();
  await fits('.chron57-book');await fits('.chron57-filter');
  await p.evaluate(()=>{PunkCore.shut();PunkCore.openApp('rules');});
  await p.getByText('Laporkan foto, video, atau caption di Papan Warga').click();
  await fits('.help63');
  await p.locator('[data-guide4]').fill('zzzzz');
  await p.locator('[data-no4]').waitFor();
  await p.evaluate(()=>PunkCore.openApp('dalang'));
  assert.equal(await p.locator('.dalang-os').count(),0);
  await p.evaluate(()=>{PunkCore.S.user.role='moderator';PunkCore.S.curTab.dalang='mod';PunkCore.openApp('dalang');});
  await p.locator('.dl-mf-row').waitFor();
  await fits('.dalang-os'); await fits('.dl-mf-row');
  await p.evaluate(()=>PunkCore.openApp('markas'));
  await p.locator('.notice45').waitFor();
  await fits('.n45');await fits('.notice45');
  const rows=await p.locator('.n45 .tabs45 button').evaluateAll(bs=>new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top))).size);
  assert.equal(rows,2);
  assert.deepEqual(errors,[]);
  await p.close();
 }
 console.log('OK community layout at 320, 390 and 430 px, including empty, long and unauthorized fixtures');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
