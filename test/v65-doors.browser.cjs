// Optional real-render check using local assets and stubbed read-only API.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
let chromium;
try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM,args:['--no-sandbox']});
 try{
  for(const [width,noStyle] of [[320,false],[390,false],[320,true]]){
   const page=await browser.newPage({viewport:{width,height:665},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin!=='https://doors-fixture.test')return r.abort();
    if(noStyle&&url.pathname==='/css/doors65.css')return r.abort();
    const file=path.resolve(root,'.'+url.pathname);
    if(url.pathname==='/index.html'){
     const text=fs.readFileSync(file,'utf8');
     return r.fulfill({contentType:'text/html',body:text.includes('doors65.css')?text:text.replace('</head>','<link rel="stylesheet" href="./css/doors65.css?v=6501"></head>')});
    }
    if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
    return r.fulfill({json:{}});
   });
   await page.goto('https://doors-fixture.test/index.html');
   await page.evaluate(()=>{
    const id='doors-fixture';
    const api=window.PunkAPI;
    window.PunkCore.S.user={id,name:'Fixture',role:'member'};
    api.get=async url=>{
     if(url==='/api/members/inbox-summary')return {owner:id,letters:{n:1,latest:Date.now()},gifts:{n:0}};
     if(url.endsWith('/mailbox'))return {items:[],unread:0,receiving:true,blocks:[],nextOffset:null};
     if(url.endsWith('/catalog'))return {items:[],balance:0};
     if(url.endsWith('/draft'))return {draft:null};
     return {items:[]};
    };
    api.post=async url=>{
     if(url.endsWith('/book'))return {data:{staff:false,issues:[{title:'Draf tidak boleh terlihat',published:0,id:17}]}};
     if(url.endsWith('/news'))return {data:{phase:'soon',stories:[]}};
     throw new Error('Unexpected write');
    };
    window.PunkCore.openApp('kotak');
   });
   const kotak=page.locator('.kotak65');
   await kotak.getByText('1 belum dibuka').waitFor();
   assert.equal(await kotak.locator('#kotak-private65 ~ .door65-row').count(),3);
   assert.equal(await kotak.locator('#kotak-public65 ~ .door65-row').count(),1);
   assert.equal(await kotak.locator('.door65-links button').count(),2);
   for(const row of await kotak.locator('.door65-row').all()){
    const box=await row.boundingBox();
    assert.ok(box.height>=44&&box.height<=68,JSON.stringify(box));
   }
   assert.equal(await kotak.evaluate(el=>el.scrollWidth-el.clientWidth),0);
   await kotak.locator('[data-inbox44] button[data-open-post-office]').click();
   await page.locator('.po-empty64').getByRole('heading',{name:'Belum ada surat masuk'}).waitFor();
   await page.locator('.po-header [data-close]').click();
   await page.locator('.po-shell').waitFor({state:'detached'});
   if(width===390&&process.env.KOTAK_SCREENSHOT) await page.screenshot({path:process.env.KOTAK_SCREENSHOT});
   await page.evaluate(()=>window.PunkCore.openApp('museum'));
   const museum=page.locator('.museum65');
   await museum.locator('.cover51').waitFor();
   const chronicle=museum.getByRole('button',{name:/Chronicle/});
   const position=await chronicle.boundingBox();
   const icon=await chronicle.locator('svg').boundingBox();
   assert.ok(icon.width<=32&&icon.height<=32,JSON.stringify({width,noStyle,icon}));
   assert.ok(position.height<=68,JSON.stringify({width,noStyle,position}));
   assert.ok(position.y+position.height<450,JSON.stringify(position));
   assert.equal(await museum.locator('#museum-private63 ~ .door65-row').count(),4);
   assert.equal(await museum.locator('#museum-community63 ~ .door65-row').count(),3);
   for(const row of await museum.locator('.door65-row').all()){
    const rect=await row.boundingBox(), art=await row.locator('svg').boundingBox();
    assert.ok(rect.height>=44&&rect.height<=68&&art.width<=32&&art.height<=32, JSON.stringify({width,noStyle,rect,art}));
   }
   assert.equal(await museum.evaluate(el=>el.scrollWidth-el.clientWidth),0);
   if(width===390&&process.env.MUSEUM_SCREENSHOT) await page.screenshot({path:process.env.MUSEUM_SCREENSHOT});
   await chronicle.click();
   await page.locator('#sh.open').getByRole('heading',{name:'Edisi perdana belum terbit.'}).waitFor();
   assert.equal(await page.getByText('Draf tidak boleh terlihat').count(),0);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
 console.log('OK V6.5 Kotak + Museum Chromium at 320/390 px: real routes, compact grouped rows, inbox notification opens Surat, empty Chronicle and draft isolation.');
})().catch(error=>{console.error(error);process.exitCode=1;});
