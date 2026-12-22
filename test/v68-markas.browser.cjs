const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 const profile={id:'42',name:'Warga Uji',role:'member',memberNo:'PSK-1042',psc:110};
 async function fixture({meFirst,member=profile,width=390,register,starts='',auth=true}={}){
  const page=await browser.newPage({viewport:{width,height:620},isMobile:true,hasTouch:true});
  const api={me:0,register:0,member,fail:null,errors:[]};
  page.on('pageerror',e=>api.errors.push(e.message));
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),respond=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*'}});
   if(u.pathname==='/api/me'){
    api.me++;const code=api.me===1?meFirst:api.fail;
    return code?respond({error:'fixture'},code):respond({user:api.member,inv:[],catalog:[]});
   }
   if(u.pathname==='/api/register'){
    api.register++;
    const {name}=r.request().postDataJSON();
    if(register)return register({r,respond,name,api});
    api.member={...profile,name};return respond({user:api.member,inv:[]});
   }
   if(u.pathname==='/js/telegram-web-app.js')return r.fulfill({contentType:'application/javascript',body:
    'window.Telegram={WebApp:{initData:'+JSON.stringify(auth?'fixture':'')+',initDataUnsafe:{user:{id:42},start_param:'+JSON.stringify(starts)+'},ready(){},expand(){},BackButton:{onClick(){},show(){},hide(){}},onEvent(){}}};'});
   if(u.origin!=='https://markas68.test')return respond({});
   const f=path.resolve('.','.'+u.pathname);
   return f.startsWith(process.cwd()+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):respond({});
  });
  await page.goto('https://markas68.test/index.html');
  return {page,api};
 }
 const close=async row=>{assert.deepEqual(row.api.errors,[]);await row.page.close()};
 try{
  const retry=await fixture({meFirst:503,width:320});
  await retry.page.getByText('Markas belum bisa dihubungi').waitFor();
  await retry.page.evaluate(()=>window.PunkCore.openApp('gue'));
  await retry.page.getByRole('button',{name:'Coba lagi',exact:true}).click();
  await retry.page.locator('#av.open[data-screen=gue]').waitFor();
  assert.equal(retry.api.me,2);await close(retry);
  const online=await fixture({meFirst:503,starts:'event'});
  await online.page.getByText('Markas belum bisa dihubungi').waitFor();
  await online.page.evaluate(()=>{window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('online'));});
  await online.page.locator('#av.open[data-screen=event]').waitFor();
  assert.equal(online.api.me,2);await close(online);
  const protectedPage=await fixture({meFirst:401});
  await protectedPage.page.getByText('Sesi Telegram belum bisa diverifikasi').waitFor();
  await protectedPage.page.evaluate(()=>window.dispatchEvent(new Event('online')));
  assert.equal(protectedPage.api.me,1);
  assert.equal(await protectedPage.page.getByRole('button',{name:'Coba lagi',exact:true}).count(),0);
  await close(protectedPage);
  const fresh=await fixture({member:null,starts:'event',width:430});
  const input=fresh.page.locator('#nk');
  await input.fill('Baru Masuk');await input.press('Enter');
  await fresh.page.locator('#av.open[data-screen=event]').waitFor();
  assert.equal(fresh.api.register,1);assert.equal(fresh.api.member.name,'Baru Masuk');await close(fresh);
  const uncertain=await fixture({member:null,register:({api,r,name})=>{
    api.member={...profile,name};api.fail=503;return r.abort('failed');
  }});
  await uncertain.page.locator('#nk').fill('Satu Akun');
  await uncertain.page.getByRole('button',{name:'Aktifkan Punk ID'}).click();
  await uncertain.page.getByRole('button',{name:'Cek status'}).waitFor();
  assert.equal(await uncertain.page.locator('#nk').inputValue(),'Satu Akun');
  await uncertain.page.getByText('Belum bisa memastikan status. Nama lu masih ada.').waitFor();
  uncertain.api.fail=null;
  await uncertain.page.getByRole('button',{name:'Cek status'}).click();
  await uncertain.page.locator('#av.open[data-screen=gue]').waitFor();
  assert.equal(uncertain.api.register,1);assert.equal(uncertain.api.me,3);await close(uncertain);
  const neverArrived=await fixture({member:null,register:({api,r,respond,name})=>{
    if(api.register===1)return r.abort('failed');
    api.member={...profile,name};return respond({user:api.member});
  }});
  await neverArrived.page.locator('#nk').fill('Nama Tetap');
  await neverArrived.page.getByRole('button',{name:'Aktifkan Punk ID'}).click();
  await neverArrived.page.getByText('Akun belum tercatat.',{exact:false}).waitFor();
  assert.equal(neverArrived.api.register,1);assert.equal(await neverArrived.page.locator('#nk').inputValue(),'Nama Tetap');
  await neverArrived.page.getByRole('button',{name:'Aktifkan Punk ID'}).click();
  await neverArrived.page.locator('#av.open[data-screen=gue]').waitFor();
  assert.equal(neverArrived.api.register,2);assert.equal(neverArrived.api.member.name,'Nama Tetap');await close(neverArrived);
  console.log('OK Markas 503/retry/online/deep-link, distinct auth error, onboarding keyboard, and both lost-registration outcomes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
