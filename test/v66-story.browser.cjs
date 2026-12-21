// Chromium + real Story composer and IndexedDB. Only the API response is simulated.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
let chromium;
try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'))}
const root=path.resolve(__dirname,'..');
const boot=`<!doctype html><meta name="viewport" content="width=device-width"><div id="moments"></div><main></main><script>
let actor='1';
window.PunkCore={S:{user:{id:actor}},shut(){document.querySelector('main').replaceChildren()}};
window.PunkArena={panel(title,html){
 const p=document.createElement('div'),h=document.createElement('h1');
 h.textContent=title;p.append(h);p.insertAdjacentHTML('beforeend',html);
 document.querySelector('main').replaceChildren(p);
 p.live=()=>p.isConnected;p.note=text=>p.querySelector('[role=status]').textContent=text;
 return p;
}};
window.allowStory=true;
window.ask49=async()=>window.allowStory;
window.switchStory=id=>{actor=id;PunkCore.S.user={id};check36()};
const transport=(op,body)=>window.storyFixture(actor,op,body).then(result=>{
 if(result.fail)throw new Error(result.fail);
 return {data:result.data};
});
window.PunkAPI={
 get(endpoint){
  const url=new URL(endpoint,location.href);
  return transport(url.pathname.split('/').pop(),Object.fromEntries(url.searchParams))
 },
 post(endpoint,body){return transport(endpoint.split('/').pop(),body)},
 async upload(endpoint,form){
  const data=Object.fromEntries(form);data.file={
   name:data.file.name,type:data.file.type,size:data.file.size,
   bytes:Array.from(new Uint8Array(await data.file.arrayBuffer()))
  };
  return transport('story-send',data);
 }
};
</script><script src="/js/story41.js"></script><script src="/js/home/moments36.js"></script>`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:650}});
  const errors=[],created=[],receipts=new Map();
  let mode='after';
  page.on('pageerror',error=>errors.push(error.message));
  await page.exposeFunction('storyFixture',(uid,op,body)=>{
   if(op==='list')return {data:[]};
   assert.equal(body.actor,uid);
   if(op==='story-target')return {data:{owner:uid,peer:'rio',recipient:'4'}};
   const key=uid+':'+body.storyOp;
   const receipt=status=>({owner:uid,storyOp:body.storyOp,status,...(status==='posted'?{id:created.length}:{})});
   if(op==='story-status')return {data:receipts.get(key)||receipt('unknown')};
   assert.equal(op,'story-send');
   created.push(body);
   if(mode==='before'){mode='normal';return {fail:'Disconnected before post'}}
   const row=receipts.get(key)||receipt('posted');receipts.set(key,row);
   if(mode==='after'){mode='normal';return {fail:'Disconnected after post'}}
   return {data:row};
  });
  await page.route('https://story-fixture.test/**',r=>{
   const url=new URL(r.request().url());
   if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:boot});
   if(!['/js/story41.js','/js/home/moments36.js'].includes(url.pathname))return r.abort();
   return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,url.pathname),'utf8')});
  });
  const open=()=>page.evaluate(()=>writeStory36(''));
  const wait=async value=>page.getByText(value,{exact:true}).waitFor();
  await page.goto('https://story-fixture.test/');
  await open();
  await page.getByRole('textbox',{name:'Isi Story'}).fill('Private draft');
  await page.getByRole('textbox',{name:'Username warga'}).fill('@rio');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Bagikan Story',exact:true}).click();
  await wait('Draf tetap tersimpan. Cek status sebelum coba lagi.');
  assert.equal(created.length,1);
  assert.equal(created[0].recipient,'4');
  await page.reload();
  await open();
  await page.getByRole('heading',{name:'Story sudah dikirim'}).waitFor();
  assert.equal(created.length,1);

  mode='before';
  await open();
  await page.getByRole('textbox',{name:'Isi Story'}).fill('Public photo');
  await page.getByRole('combobox',{name:'Audiens Story'}).selectOption('community');
  const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/axuWQAAAABJRU5ErkJggg==','base64');
  await page.locator('input[type=file]').setInputFiles({name:'story.png',mimeType:'image/png',buffer:photo});
  await page.getByRole('button',{name:'Bagikan Story',exact:true}).click();
  await wait('Draf tetap tersimpan. Cek status sebelum coba lagi.');
  assert.equal(created.length,2);
  assert.equal(created[1].audience,'community');
  await page.evaluate(()=>switchStory('2'));
  await open();
  await page.waitForFunction(()=>!document.querySelector('textarea').disabled);
  assert.equal(await page.getByRole('textbox',{name:'Isi Story'}).inputValue(),'');
  assert.equal(await page.locator('main img').count(),0);
  assert.equal(await page.getByRole('button',{name:'Cek status'}).isVisible(),false);

  // Reload the original account. Caption, target and photo thumbnail are preserved, but nothing is sent without consent.
  await page.reload();
  await open();
  await wait('Story belum tercatat. Draf aman; lu bisa coba lagi tanpa bikin duplikat.');
  assert.equal(await page.getByRole('textbox',{name:'Isi Story'}).inputValue(),'Public photo');
  assert.equal(await page.getByRole('combobox',{name:'Audiens Story'}).inputValue(),'community');
  assert.equal(await page.locator('main img').count(),1);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).length),0);
  await page.evaluate(()=>allowStory=false);
  await page.getByRole('button',{name:'Coba kirim lagi'}).click();
  await page.waitForFunction(()=>!Array.from(document.querySelectorAll('main button')).find(b=>b.textContent==='Coba kirim lagi').disabled);
  assert.equal(created.length,2);
  await page.evaluate(()=>allowStory=true);
  await page.getByRole('button',{name:'Coba kirim lagi'}).click();
  await page.getByRole('heading',{name:'Story sudah dikirim'}).waitFor();
  assert.equal(created.length,3);
  assert.deepEqual(created[1],created[2]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
 console.log('OK V6.6 Chromium: reload IndexedDB, lost response, confirmed same-ID photo retry, no auto retry, private account switch and restored preview.');
})().catch(e=>{console.error(e);process.exitCode=1});
