const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM,args:['--no-sandbox']});
 try{
  for(const width of [320,390]){
   const page=await browser.newPage({viewport:{width,height:735},isMobile:true,hasTouch:true});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='https://globe66.test')return r.abort();
    const f=path.resolve(root,'.'+u.pathname);
    if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
    return r.fulfill({json:{}});
   });
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(new Date('2026-12-24T12:00:00+07:00'));
   await page.goto('https://globe66.test/index.html');
   await page.evaluate(()=>{
    const owner='1',look={hat:'kupluk',scarf:'cemara',face:'ceria',badge:'star',tree:'gold'};
    const core=window.PunkCore;core.S.user={id:owner,name:'Fixture',role:'member'};
    window.PunkAPI.get=async()=>({items:[]});
    window.PunkAPI.post=async(url)=>{
     if(url.endsWith('/board50'))return {data:{phase:'closed',owner,mine:true,open:false,look,name:'Papan Uji',visits:0,items:[{id:8,kind:'surat',spot:'branch-left',sender:'Fixture'}]}};
     return {data:{phase:'open',owner,owned:[],tree:'gold',look,stories:[]}};
    };
    core.openApp('event');
   });
   const event=page.locator('#bd');
   const season=event.locator('.calendarSeason66');
   await season.waitFor();
   assert.equal(await event.locator('[data-w41=snow]:visible').count(),1,'selected seasonal date does not duplicate the CTA');
   const seasonBox=await season.boundingBox();
   assert.ok(seasonBox.y+seasonBox.height<255,JSON.stringify(seasonBox));
   assert.equal(await event.locator('[data-day42]:visible').count(),31);
   const month=event.locator('.month42');
   await event.locator('[data-month42="-1"]').click();
   assert.equal(await season.count(),0,'nonseason month keeps calendar uncluttered');
   await event.locator('[data-month42="0"]').click();
   await season.waitFor();
   await event.locator('[data-day42="25"]').click();
   assert.equal(await event.locator('[data-w41=snow]:visible').count(),1);
   assert.match(await month.locator('[role=status]').textContent(),/Natal.*Afterglow/);
   await season.click();
   const stage=page.locator('#sh.open .globeStage63');
   const button=stage.getByRole('button',{name:'Goyang bola salju'});
   await button.waitFor();
   assert.match(await button.innerText(),/Goyang/);
   assert.equal(await stage.locator('.globeVessel66 > .plinth63').count(),1);
   const buttonX=(await button.boundingBox()).x;
   const canvas=stage.locator('.globe63>.globeSnow66');
   const art=stage.locator('.globe63 .art52 svg');
   const svgBefore=await art.getAttribute('viewBox');
   await button.click();
   await canvas.waitFor();
   await page.waitForFunction(()=>Math.abs(Number.parseFloat(document.querySelector('.globeVessel66').style.getPropertyValue('--tip66')))>1);
   assert.equal((await button.boundingBox()).x,buttonX,'fixed control stays still');
   assert.equal(await art.getAttribute('viewBox'),svgBefore,'snowman SVG is unchanged');
   await page.waitForFunction(()=>document.querySelector('canvas.globeSnow66').getContext('2d').getImageData(0,0,440,440).data.some((v,i)=>i%4===3&&v>30));
   await button.click();
   assert.equal(await canvas.count(),1,'repeat does not spawn a second canvas');
   await page.waitForFunction(()=>document.querySelector('.globeVessel66').style.getPropertyValue('--tip66')==='0.00deg',{},{timeout:3000});
   assert.ok(await canvas.isVisible(),'snow keeps drifting after glass settles');
   if(width===390&&process.env.GLOBE_SCREENSHOT)await stage.screenshot({path:process.env.GLOBE_SCREENSHOT});
   await canvas.waitFor({state:'detached',timeout:5000});
   await page.emulateMedia({reducedMotion:'reduce'});
   await button.click();
   assert.equal(await canvas.count(),0);
   assert.equal(await stage.locator('[data-shake-status66]').textContent(),'Salju ditampilkan tanpa goyangan.');
   assert.equal(await stage.getAttribute('data-shaking66'),null);
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.locator('#sh.open [data-board52]').click();
   const board=page.locator('#sh.open .board50');
   const boardShake=board.getByRole('button',{name:'Goyang bola salju'});
   await boardShake.waitFor();
   assert.equal(await board.locator('[data-spot57="branch-left"]').count(),1,'existing private item marker remains');
   await boardShake.click();
   const boardCanvas=board.locator('.globeVessel66 .globeSnow66');
   await boardCanvas.waitFor();
   await page.evaluate(()=>window.PunkCore.shut());
   await boardCanvas.waitFor({state:'detached',timeout:1200});
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
 console.log('OK V6.6 Calendar and Afterglow at 320/390: one seasonal CTA, month/date selection, inertial globe, static controls, lingering bounded snow and reduced motion.');
})().catch(error=>{console.error(error);process.exitCode=1});
