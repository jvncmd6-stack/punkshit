const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[390,620],[430,800]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve('.','.'+u.pathname);
    if(u.origin!=='https://shell70.test')return r.abort();
    if(f.startsWith(process.cwd()+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
    return r.fulfill({json:{}});
   });
   await page.goto('https://shell70.test/index.html');
   const views=await page.evaluate(()=>{
    const C=window.PunkCore;
    C.S.user={id:'42',name:'Warga dengan nama lumayan panjang',role:'member',memberNo:'PSK-1042',psc:110};
    window.PunkAPI.get=async url=>{
     if(url.endsWith('/notices'))return {owner:'42',items:[]};
     if(url.endsWith('/inbox-summary'))return {owner:'42',letters:{n:0},gifts:{n:0}};
     if(url.endsWith('/capsule'))return {owner:'42',items:[]};
     if(url.endsWith('/discover'))return {items:[],popular:[],stores:[],categories:[],saved:[]};
     return {owner:'42',items:[],events:[],people:[],balance:110};
    };
    C.refresh();
    return [...new Set([...window.PUNK_CONFIG.BASE_GRID,...window.PUNK_CONFIG.DOCK,'kapsul'])];
   });
   const widthCheck=locator=>locator.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));
   assert.ok(await page.locator('#compact').isVisible());
   const home=await widthCheck(page.locator('#compact'));
   assert.ok(home.scroll<=home.client+2,JSON.stringify({view:'Markas',width,...home}));
   for(const id of views){
    await page.evaluate(target=>window.PunkCore.openApp(target),id);
    await page.locator('#av.open[data-screen="'+id+'"]').waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const shell=await widthCheck(page.locator('#sc'));
    assert.ok(shell.scroll<=shell.client+2,JSON.stringify({id,width,...shell}));
   }
   await page.close();
  }
  console.log('OK first-level Markas + 13 resident destinations at 320/390/430: no structural horizontal overflow');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
