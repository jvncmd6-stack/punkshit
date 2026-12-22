const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 const sample={id:'42',name:'Nama Uji',role:'member',memberNo:'PSK-1042',psc:110};
 async function fixture({starts='',member=null,letter=null,lost=false,width=390}={}){
  const page=await browser.newPage({viewport:{width,height:620},isMobile:true,hasTouch:true});
  const api={member,letter,me:0,register:0,ack:0,failAck:0,errors:[]};
  page.on('pageerror', e=>api.errors.push(e.message));
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),respond=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*'}});
   if(u.pathname==='/api/me'){api.me++;return respond({user:api.member,firstLetter69:api.letter,inv:[],catalog:[]});}
   if(u.pathname==='/api/register'){
    api.register++;
    const {name}=r.request().postDataJSON();
    api.member={...sample,name};api.letter={pending:true};
    if(lost)return r.abort('failed');
    return respond({user:api.member,firstLetter69:api.letter,inv:[]});
   }
   if(u.pathname==='/api/profile/first-letter69/ack'){
    api.ack++; assert.deepEqual(r.request().postDataJSON(),{});
    if(api.failAck-->0)return respond({error:'fixture offline'},503);
    api.letter=null;return respond({acknowledged:true});
   }
   if(u.pathname==='/js/telegram-web-app.js')return r.fulfill({contentType:'application/javascript',body:'window.Telegram={WebApp:{initData:"fixture",initDataUnsafe:{user:{id:42},start_param:'+JSON.stringify(starts)+'},ready(){},expand(){},BackButton:{onClick(){},show(){},hide(){}},onEvent(){}}};'});
   if(u.origin!=='https://markas69.test')return respond({});
   const f=path.resolve('.','.'+u.pathname);
   return f.startsWith(process.cwd()+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):respond({});
  });
  await page.goto('https://markas69.test/index.html');
  return {page,api};
 }
 async function signup(f){
  await f.page.locator('#nk').fill('Ken Baru');
  await f.page.getByRole('button',{name:'Aktifkan Punk ID',exact:true}).click();
 }
 const letter=p=>p.locator('#sh.open .ps-first-letter69');
 const close=async f=>{assert.deepEqual(f.api.errors,[]);await f.page.close();};
 try {
  const f=await fixture({width:320});
  await signup(f); await letter(f.page).waitFor();
  assert.match(await letter(f.page).innerText(),/Halo, Ken Baru![\s\S]*Makasih udah mampir/);
  assert.ok(await letter(f.page).evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  await f.page.getByRole('button',{name:'Tutup panel'}).click();
  assert.equal(f.api.ack,0);
  await f.page.locator('#priority[data-open-first-letter69]').click();
  await letter(f.page).waitFor();
  f.api.failAck=1;
  await f.page.getByRole('button',{name:'Masuk Markas',exact:true}).click();
  await f.page.getByText('Belum bisa menandai surat. Coba lagi.').waitFor();
  assert.equal(f.api.letter.pending,true);
  await f.page.getByRole('button',{name:'Kenalan di Warga'}).click();
  await letter(f.page).waitFor({state:'hidden'});
  await f.page.locator('#av.open[data-screen=warga]').waitFor();
  assert.equal(f.api.letter,null);
  await f.page.reload();
  await f.page.waitForFunction(()=>window.PunkCore?.S.user?.id==='42');
  assert.equal(await f.page.locator('#priority[data-open-first-letter69]').count(),0);
  await close(f);

  const g=await fixture({starts:'event'});
  await signup(g);
  await g.page.locator('#av.open[data-screen=event]').waitFor();
  assert.equal(await letter(g.page).count(),0);
  await g.page.locator('#nav [data-act=close]').click();
  await g.page.locator('#priority[data-open-first-letter69]').click();
  await letter(g.page).waitFor();
  await close(g);

  const h=await fixture({lost:true});
  await signup(h);
  await h.page.locator('#priority[data-open-first-letter69]').waitFor({state:'attached'});
  assert.equal(h.api.register,1);
  await h.page.reload();
  await h.page.locator('#priority[data-open-first-letter69]').click();
  await letter(h.page).waitFor();
  await close(h);
  console.log('OK first letter actual mini-app browser: setup, close without acknowledge, retry failed save, Warga option, reload/lost reply, explicit event link preserved');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
