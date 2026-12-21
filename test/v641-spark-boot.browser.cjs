const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const count of [0,1,2]){
   const page=await browser.newPage({viewport:{width:390,height:720}});
   const partners=Array.from({length:count},(_,i)=>({partnerUsername:'partner_uji_'+i,status:'paired'}));
   await page.addInitScript(p=>localStorage.setItem('punkshit.spark.v5',JSON.stringify({PAIRS:p})),partners);
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='https://spark-boot-fixture.test')return route.abort();
    if (u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><iframe title="Spark" style="width:100%;height:680px;border:0" src="/spark.html?v=6411&usn=ken_uji"></iframe>'});
    const file=path.resolve('.'+u.pathname);
    if(!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
   });
   await page.goto('https://spark-boot-fixture.test/');
   const spark=page.frameLocator('iframe');
   await spark.locator('#bootLoader').waitFor({state:'detached',timeout:5000});
   if(count){
    await spark.getByText('Ruang kenangan',{exact:true}).waitFor();
    await spark.getByText('Ide & aktivitas berdua',{exact:true}).click();
    await spark.getByRole('button',{name:/Jejak jawaban 7 hari/}).waitFor();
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
  console.log('OK Spark boot: iframe, no pair, cached 1/2 pairs, late sync, partner switch and 7-day history');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
