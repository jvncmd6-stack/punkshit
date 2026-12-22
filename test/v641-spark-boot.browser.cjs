const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [count,width] of [[0,320],[1,320],[1,390],[2,430]]){
   const page=await browser.newPage({viewport:{width,height:660}});
   const longHandle='WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW'.toLowerCase();
   const partners=Array.from({length:count},(_,i)=>({partnerUsername:count===1&&width===320?longHandle:'partner_uji_'+i,status:'paired'}));
   await page.addInitScript(p=>{
     localStorage.setItem('punkshit.spark.v5',JSON.stringify({PAIRS:p}));
     window.Telegram={WebApp:{initData:'test-fixture-only',initDataUnsafe:{user:{username:'ken_uji'}}}};
   },partners);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin==='https://punkshit-os.eastasia.cloudapp.azure.com'){
     const headers={'Access-Control-Allow-Origin':'https://spark-boot-fixture.test','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
     if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
     if(u.pathname==='/api/ideas52'){
      const day=Math.floor((Date.now()+25200000)/86400000);
      return route.fulfill({json:{day,items:[{day}]},headers});
     }
     return route.fulfill({status:503,json:{},headers});
    }
    if(u.origin!=='https://spark-boot-fixture.test')return route.abort();
    if (u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><iframe title="Spark" style="width:100%;height:650px;border:0" src="/spark.html?v=6421&usn=ken_uji"></iframe>'});
    const file=path.resolve('.'+u.pathname);
    if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
   });
   await page.goto('https://spark-boot-fixture.test/');
   const spark=page.frameLocator('iframe');
   await spark.locator('#bootLoader').waitFor({state:'detached',timeout:5000});
   if(count){
    await spark.getByText('Arsip & studio',{exact:true}).waitFor();
    await spark.getByText('Belum ada jawaban',{exact:true}).waitFor();
    const home=spark.locator('#sparkHome61');
    if(count===1&&width===320){
     const handle=await home.locator('.sparkPartner642').evaluate(el=>({text:el.textContent,whiteSpace:getComputedStyle(el).whiteSpace,ellipsis:getComputedStyle(el).textOverflow,clipped:el.scrollWidth>el.clientWidth}));
     assert.deepEqual(handle,{text:'@'+longHandle,whiteSpace:'nowrap',ellipsis:'ellipsis',clipped:true});
    }
    const last=await home.getByRole('button',{name:/Album/}).boundingBox();
    assert(last.y+last.height<=590,'album is visible without scrolling');
    assert(await home.evaluate(el=>el.scrollWidth<=el.clientWidth),'Spark home must not overflow horizontally');
    if(width===390&&process.env.SPARK_SCREENSHOT)await spark.locator('#pairGate').screenshot({path:process.env.SPARK_SCREENSHOT});
    for(const key of ['journal','studio','album']){
     const symbol=home.locator('svg[data-object642="'+key+'"]');
     assert.equal(await symbol.getAttribute('aria-hidden'),'true');
     const rect=await symbol.boundingBox();
     assert(rect&&rect.width>=25&&rect.height>=25,'object illustration maintains scale');
    }
    if(width===390&&process.env.SPARK_ICON_SCREENSHOT)await home.locator('.tools61').screenshot({path:process.env.SPARK_ICON_SCREENSHOT});
    await home.getByText('Aktivitas lain',{exact:true}).click();
    await home.getByRole('button',{name:/Jejak jawaban 7 hari/}).waitFor();
    await home.getByRole('button',{name:/Jejak jawaban 7 hari/}).click();
    await spark.locator('#sparkDailyDialog[open]').waitFor();
    await spark.locator('#sparkDailyClose').click();
    await home.getByRole('heading',{name:'Cerita berdua'}).waitFor();
    await home.getByRole('button',{name:/Jurnal/}).click();
    await spark.locator('#journalDialog[open]').waitFor();
    await spark.locator('#jrClose').click();
    await home.getByRole('heading',{name:'Cerita berdua'}).waitFor();
    if(count===2){
     await spark.getByLabel('Pilih partner Spark').selectOption('partner_uji_1');
     await spark.locator('.peer61 strong').getByText('@partner_uji_1').waitFor();
    }
   }else{
    await spark.getByText('Belum ada relasi aktif').waitFor();
    // Returning users also render correctly when same-origin parent sync arrives after boot.
    await page.locator('iframe').evaluate(frame=>frame.contentWindow.postMessage({type:'PUNK_SYNC',user:{username:'ken_uji',sparkBuddies:[{status:'paired',partnerUsername:'dari_sinkron'}]},members:[]},location.origin));
    await spark.locator('.peer61 strong').getByText('@dari_sinkron').waitFor();
   }
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('OK Spark at 320/390/430: covers, boot, cached pairs, status, history/journal, late sync and partner switch');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
