const fs=require('node:fs');
const assert=require('node:assert/strict');
const { chromium }=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[390,690],[430,932]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('https://afterglow-fixture.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/') return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>html{background:#101a2a;color:#f1f5fc;font-family:system-ui}body{margin:0}#sh>section{padding:14px}</style><div id="ph"><main id="sh"><button data-w41="snow">Open fixture</button></main></div>'});
    const file='.'+path;
    return fs.existsSync(file)?route.fulfill({path:file}):route.abort();
  });
  await page.goto('https://afterglow-fixture.test/');
  await page.evaluate(()=>{
   window.phase='soon';window.tree='gold';window.boardCalls=0;window.writes=0;
   window.PunkCore={S:{user:{id:'1'}}};
   window.PunkArena={panel(_,html){const host=document.createElement('section');host.innerHTML=html;document.querySelector('#sh section')?.remove();document.querySelector('#sh').append(host);host.live=()=>host.isConnected;return host;}};
   window.PunkAPI={post:async(url,b)=>{
    const common={owner:'1',phase:window.phase,tree:window.tree};
    if(url.endsWith('/bag'))return {data:{...common,owned:[]}};
    if(url.endsWith('/tree63')){window.writes++;window.tree=b.style;return {data:{...common,tree:b.style}}}
    return {data:{...common,look:window.previewLook||null}};
   }};
   window.board50=()=>window.boardCalls++;
   window.ask49=async()=>window.allowDiscard;
  });
  for(const f of ['css/entrance60.css','css/afterglow62.css','css/afterglow63.css'])await page.addStyleTag({url:'/'+f});
  for(const f of ['js/snow52.js','js/snow-workshop58.js','js/winter41.js'])await page.addScriptTag({path:f});
  const q=s=>page.locator(s);
  const noWide=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal scroll at '+width+'×'+height);
  await noWide();
  if(width===390&&process.env.AFTERGLOW_SCREENSHOT)await page.evaluate(()=>{window.previewLook={hat:'kupluk',scarf:'cemara',face:'ceria',badge:'star'};});
  await page.getByText('Open fixture').click();
  await q('[data-tree63]').waitFor();
  assert.equal(await q('.afterHome64 .afterPrimary64').count(),1);
  assert.match(await q('.afterStatus64').textContent(),/24 Desember, 00.00 WIB/);
  await noWide();
  if(width===390&&process.env.AFTERGLOW_SCREENSHOT)await q('#sh>section').screenshot({path:process.env.AFTERGLOW_SCREENSHOT});
  await q('[data-tree63]').click();assert(await q('[data-home64]').isHidden());
  assert.equal(await q('[data-edit-title64]').textContent(),'Hias pohon');
  await noWide();
  await q('[data-tree-style63=berry]').click();await q('[data-edit-back64]').click();
  assert(await q('[data-tree-panel63]').isVisible(),'cancel keeps the unsaved preview');
  await q('[data-save-tree63]').click();await q('[data-tree-note63]').getByText('Ornamen tersimpan.').waitFor();
  await q('[data-edit-back64]').click();assert(await q('[data-home64]').isVisible());
  await q('[data-studio59]').click();assert(await q('[data-dress60]').isVisible());
  await q('[data-edit-back64]').click();await q('[data-forge59]').click();
  await noWide();
  assert(await q('[data-workshop58]').isVisible());assert(await q('[data-home64]').isHidden());
  await q('[data-back60]').click();await q('[data-board52]').click();
  assert.equal(await page.evaluate(()=>window.boardCalls),1);
  assert.equal(await page.evaluate(()=>window.writes),1);
  await page.evaluate(()=>window.phase='closed');await page.getByText('Open fixture').click();
  await page.getByText('Arsip titipan',{exact:true}).waitFor();
  assert.equal(await q('[data-tree63],[data-studio59],[data-forge59]').count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
  }
  console.log('OK V6.4 Afterglow Chromium: hierarchy, editing, save, mode exits, board, and archive');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
