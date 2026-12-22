const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH});
 const index=fs.readFileSync('index.html','utf8');
 const styles=Array.from(index.matchAll(/href="\.\/(css\/[^"?]+)/g),m=>m[1]).filter(path=>fs.existsSync(path));
 const failures=[];
 for(const width of [320,390,430]){
  const page=await browser.newPage({viewport:{width,height:590}});
  page.on('pageerror',err=>failures.push(err.message));
  await page.route('https://open.spotify.com/oembed?*',route=>route.fulfill({json:{title:'Let Me Go',author_name:'Artist'}}));
  await page.route('http://profile.local/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><div id="ph" class="phone"><section class="av open" id="av"><div class="nav"><button>Beranda</button></div><div class="sc" id="sc"><div id="bd"></div></div></section><section id="sh" class="sh"></section></div>'});
   const file=url.pathname.slice(1);
   if(!fs.existsSync(file))return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  await page.goto('http://profile.local/');
  for(const path of styles)await page.addStyleTag({url:'/'.concat(path)});
  await page.evaluate(()=>{
   window.PUNK_CONFIG={};
   const gifts=['Kopi','Hadiah ke-2','Hadiah ke-3','Hadiah ke-4','Hadiah ke-5','Hadiah ke-6'].map((name,i)=>({id:'p'+i,name,type:'gift',imageUrl:'/assets/gifts/'+['coffee.svg','crystal.svg','teddy.svg','musicbox.svg','vinyl.svg','watch.svg'][i]}));
   gifts[1].imageUrl='/uploads/shop/clip.webm';gifts[1].creators=[{username:'kreator'}];gifts[1].message='secret message';
   window.warga={id:1,name:'Ken dengan nama lumayan panjang',username:'vajrick',memberNo:'PSK-1515',equippedBorderId:'frame',equippedBorderUrl:'/assets/gifts/crystal.svg',borderAdj:{frame:{x:0,y:-23.5,scale:1.03}},bio:'Sedang merapikan PUNKSHIT.',pinnedGifts:gifts.map(x=>x.id),pinnedGiftItems:gifts,spotifyUrl:'https://open.spotify.com/track/2BLHfPYFm9rIptazcmPxj5',profile65:{birthday:'12-03',showBirthday:true,location:'Afterhours, BLK 07',media:[{title:'One Edit',url:'https://www.youtube.com/watch?v=dQw4w9WgXcQ',thumbnail:''}]},birthday:'12-03',showcase62:{featured:'p1',caption:'Benda kesayangan.',chapter:'ABOVE THE CLOUDS'}};
   window.PunkAPI={assetUrl:u=>u,get:()=>Promise.resolve({user:{...window.warga,id:2,name:'Abey',username:'abey'}}),
    post:(path,data)=>{window.saved={path,data};
      if(path.endsWith('/layout67')){
        window.warga={...window.warga,...(data.coverOrder?{coverOrder67:data.coverOrder}:{}),...(data.border?{borderAdj:{...window.warga.borderAdj,frame:data.border}}:{})};
        return Promise.resolve({user:window.warga});
      }
      return Promise.resolve({user:{...window.warga,profile65:{...window.warga.profile65,...data}}});}};
  });
  await page.addScriptTag({url:'/js/core/state.js'});
  await page.evaluate(()=>{
   const ST=window.PunkCoreState;
   window.PunkCore={...ST,shut:()=>{document.querySelector('#sh').classList.remove('open')},refresh:()=>{document.querySelector('#bd').innerHTML=PunkCore.Views.gue()},sheet:html=>{
    const sh=document.querySelector('#sh');sh.innerHTML=html;sh.classList.add('open');
   }}; ST.S.user=window.warga; ST.S.inv=window.warga.pinnedGiftItems;
  });
  for(const path of ['js/punkid/spotify-card.js','js/modules/02-punkid.js','js/punkid/profile-actions.js','js/warga/profile-modal.js'])await page.addScriptTag({url:'/'.concat(path)});
  await page.evaluate(()=>{document.querySelector('#bd').innerHTML=PunkCore.Views.gue()});
  await page.getByText('Let Me Go').waitFor();
  for(const scope of ['#bd','#sh']){
   if(scope==='#sh'){await page.evaluate(()=>openWargaProfile('abey'));await page.waitForTimeout(520);}
   const root=page.locator(scope+' .pid62');
   assert.equal(await root.locator('[data-pid-gift64]').count(),3);
   assert.equal(await root.locator('.pid65-bouquet video').count(),0);
   const pins=root.locator('.pid65-bouquet button');
   const motion=pins.locator('.pid65-item-art');
   const snap=loc=>loc.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
   const fixedBefore=await snap(pins);
   const stylesBefore=await motion.evaluateAll(els=>els.map(el=>getComputedStyle(el).translate));
   assert.deepEqual(await motion.evaluateAll(els=>els.map(el=>getComputedStyle(el).animationName)),Array(3).fill('pid66-gift-hover'));
   await page.waitForTimeout(300);
   const stylesAfter=await motion.evaluateAll(els=>els.map(el=>getComputedStyle(el).translate));
   assert.ok(stylesAfter.every((v,i)=>v!==stylesBefore[i]),JSON.stringify({scope,width,stylesAfter,stylesBefore}));
   assert.deepEqual(await snap(pins),fixedBefore);
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.deepEqual(await motion.evaluateAll(els=>els.map(el=>getComputedStyle(el).animationName)),Array(3).fill('none'));
   await page.emulateMedia({reducedMotion:'no-preference'});
   const art=await root.locator('.pid65-bouquet .pid65-item-art').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
   const tap=await root.locator('.pid65-bouquet button').evaluateAll(els=>els.map(el=>{
    const b=el.getBoundingClientRect();
    return {b:b.toJSON(),clickable:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===el};
   }));
   for(const {b,clickable} of tap)assert.ok(clickable&&b.width>=44&&b.height>=44,JSON.stringify({scope,width,b,clickable}));
   const crosses=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left) && Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
   for(let i=0;i<art.length;i++)for(let j=i+1;j<art.length;j++){
     assert.ok(!crosses(art[i],art[j]),JSON.stringify({scope,width,art}));
     assert.ok(!crosses(tap[i].b,tap[j].b),JSON.stringify({scope,width,tap}));
   }
   const coverId=root.locator('.pid62-hero .pid65-identity');
   const frame=await coverId.locator('.dc-border').boundingBox(), heroBox=await root.locator('.pid62-hero').boundingBox(),
         titleBox=await coverId.locator('h2').boundingBox();
   assert.ok(frame.x>=heroBox.x&&frame.y>=heroBox.y&&frame.x+frame.width<=titleBox.x&&
     frame.y+frame.height<=heroBox.y+heroBox.height,JSON.stringify({width,scope,frame,heroBox,titleBox}));
   for(const gift of art)assert.ok(!crosses({x:frame.x,y:frame.y,left:frame.x,top:frame.y,right:frame.x+frame.width,bottom:frame.y+frame.height},gift));
   if(scope==='#sh')assert.equal(await root.getByRole('button',{name:'Atur letak di sampul'}).count(),0);
   assert.equal(await coverId.count(),1);
   const parts=await Promise.all([root.locator('.pid62-hero').boundingBox(),coverId.locator('.av-wrap').boundingBox(),coverId.locator('h2').boundingBox()]);
   for(const [,rect] of parts.slice(1).entries()){
    const box=parts[0];assert.ok(rect.x>=box.x&&rect.y>=box.y&&rect.x+rect.width<=box.x+box.width&&rect.y+rect.height<=box.y+box.height,JSON.stringify({width,scope,box,rect}));
   }
   if(scope==='#sh')assert.equal(await root.locator('.pid62-hero .pid65-more').count(),0);
   await root.getByText('12 Maret').waitFor();await root.getByText('Afterhours, BLK 07',{exact:true}).waitFor();
   await root.getByRole('button',{name:'Media',exact:true}).click();
   assert.equal(await root.getByRole('link',{name:'Buka edit: One Edit'}).getAttribute('target'),'_blank');
   const sizes=await root.evaluate(el=>({w:el.getBoundingClientRect().width,scroll:el.scrollWidth,inner:el.clientWidth}));
   assert.ok(sizes.w<=width&&sizes.scroll<=sizes.inner+1,JSON.stringify({width,scope,sizes}));
   const [cover,music,tabs]=await Promise.all(['.pid62-hero','.pid64-music','.pid64-tabs'].map(sel=>root.locator(sel).boundingBox()));
   assert.ok(cover.height<222&&music.height<=51&&tabs.y+tabs.height<590,JSON.stringify({width,scope,cover,music,tabs}));
   const pin=root.getByRole('button',{name:'Lihat Hadiah ke-2'});
   const pbox=await pin.boundingBox();
   assert.ok(pbox.x+pbox.width<=width&&pbox.width>=44);
   await pin.click();
   assert.equal(await root.locator('details[data-pid-item64][open]').getAttribute('data-pid-item64'),'p1');
   assert.equal(await page.evaluate(()=>document.activeElement.parentElement.dataset.pidItem64),'p1');
   assert.equal(await root.locator('[data-pid-item64]').count(),6);
   await root.getByText('Karya @kreator').waitFor();assert.equal(await root.getByText('secret message').count(),0);
   if(scope==='#sh'){
    const summary=root.getByLabel('Aksi lain',{exact:true});
    await summary.click();await root.getByText('Kartu PunkID',{exact:true}).waitFor();await page.keyboard.press('Escape');
    assert.equal(await root.locator('.pid65-more').getAttribute('open'),null);
   }
   await root.getByRole('button',{name:'Tentang'}).click();
  }
  await page.evaluate(()=>PunkCore.shut());
  await page.locator('#bd').getByRole('button',{name:'Edit profil'}).click();
  await page.locator('#ed-name').fill('Belum disimpan');
  await page.evaluate(()=>{window.ask49=async()=>false});
  await page.locator('#sh [data-edit-cover67]').click();
  assert.ok(await page.locator('#ed-name').isVisible(),'cancel preserves unsaved profile fields');
  await page.evaluate(()=>{window.ask49=async()=>true});
  await page.locator('#sh [data-edit-cover67]').click();
  const editor=page.locator('.pid67-layout');
  await editor.waitFor();
  const save=editor.getByRole('button',{name:'Simpan susunan'});
  assert.ok(await save.isDisabled(),'opening the editor must not save a clamped layout');
  const y=editor.locator('#pid67-y');
  assert.equal(await y.inputValue(),'-23.5','previous custom height preserved in editor');
  assert.equal(await editor.locator('.dc-border').evaluate(el=>el.style.transform),await page.locator('#bd .pid62-hero .dc-border').evaluate(el=>el.style.transform),'profile and preview use identical border');
  await editor.getByLabel('Posisi atas').selectOption('p3');
  await editor.getByLabel('Posisi kiri').selectOption('p3');
  assert.deepEqual(await editor.locator('[data-layout-preview67] button[data-pid-gift64]').evaluateAll(els=>els.map(el=>el.dataset.pidGift64)),['p0','p3','p2']);
  await save.click();
  await page.waitForFunction(()=>window.saved?.path==='/api/profile/layout67');
  assert.deepEqual(await page.evaluate(()=>window.saved.data),{coverOrder:['p0','p3','p2']});
  assert.deepEqual(await page.locator('#bd .pid65-bouquet button').evaluateAll(els=>els.map(el=>el.dataset.pidGift64)),['p0','p3','p2']);
  await page.locator('#bd').getByRole('button',{name:'Atur letak di sampul'}).click();
  const relativeY=()=>editor.locator('.dc-border').evaluate(el=>el.getBoundingClientRect().y-el.closest('.av-wrap').getBoundingClientRect().y);
  const prev=await relativeY();
  await y.focus();await y.press('Home');
  await y.press('ArrowUp');
  assert.equal(await y.inputValue(),'-45');
  assert.ok((await relativeY())<prev-10,'border moves more than 10 screen pixels up relative to the avatar');
  await save.click();
  await page.waitForFunction(()=>window.saved?.data?.border);
  assert.deepEqual(await page.evaluate(()=>window.saved.data),{border:{id:'frame',x:0,y:-45,scale:1.03}});
  assert.deepEqual(await page.locator('#bd .pid65-bouquet button').evaluateAll(els=>els.map(el=>el.dataset.pidGift64)),['p0','p3','p2']);
  await page.locator('#bd').getByRole('button',{name:'Atur letak di sampul'}).click();
  assert.equal(await y.inputValue(),'-45');
  assert.ok(await save.isDisabled());
  await page.evaluate(()=>PunkCore.shut());
  await page.locator('#bd').getByRole('button',{name:'Lokasi, ulang tahun & media'}).click();
  const form=page.locator('.pid65-form');
  await form.getByLabel('Wording lokasi').fill('Station 192X');
  await form.getByRole('button',{name:'Simpan tampilan'}).click();
  await page.waitForFunction(()=>window.saved?.path==='/api/profile/presentation65');
  assert.equal(await page.evaluate(()=>window.saved.data.location),'Station 192X');
  if(width===390&&process.env.PROFILE_SCREENSHOT)await page.screenshot({path:process.env.PROFILE_SCREENSHOT});
  await page.close();
 }
 assert.deepEqual(failures,[]);
 await browser.close();
 console.log('V6.5 browser: owner and Warga at 320/390/430; independent gifts, media, opt-in metadata, settings save and Escape.');
})().catch(e=>{console.error(e);process.exit(1)});
