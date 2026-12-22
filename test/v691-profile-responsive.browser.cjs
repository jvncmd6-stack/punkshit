const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 for(const width of [320,390,430]){
  const page=await browser.newPage({viewport:{width,height:680},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[],saves=[];
  page.on('pageerror',err=>errors.push(err.message));
  const gifts=[
    {id:'a',name:'Kotak surat merah dari PUNKSHIT.OS edisi dekorasi',type:'gift',imageUrl:'/assets/gifts/letter.svg'},
    {id:'b',name:'Keping vinyl tengah malam',type:'gift',imageUrl:'/assets/gifts/vinyl.svg'},
    {id:'c',name:'Kado ulang tahun untuk warga',type:'gift',imageUrl:'/assets/gifts/coffee.svg'}
  ];
  const frame={id:'frame',name:'Bingkai',type:'border',imageUrl:'/assets/gifts/crystal.svg'};
  const owner={id:'5',name:'Warga dengan Nama Panjang',username:'username_untuk_warga_yang_panjang',memberNo:'PSK-1505',
   role:'member',psc:110,ringStyle:1,bio:'Lagi baca surat sambil minum kopi.',equippedBorderId:'frame',
   equippedBorderUrl:frame.imageUrl,borderAdj:{frame:{scale:1.21,x:8,y:-23.5}},pinnedGifts:['a','b','c'],pinnedGiftItems:gifts};
  const other={...owner,id:'6',memberNo:'PSK-1506',name:'Tetangga Dengan Nama Panjang Sekali',presence:'Di Markas dari tadi, ayo ngobrol di dekat perapian'};
  let letter={pending:true};
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),response=(json,status=200)=>r.fulfill({json,status,headers:{'access-control-allow-origin':'*'}});
   if(u.pathname==='/api/me')return response({user:owner,firstLetter69:letter,inv:gifts.concat(frame),catalog:gifts.concat(frame)});
   if(u.pathname==='/api/members/directory')return response({items:[owner,other]});
   if(u.pathname==='/api/users/profile/6')return response({user:other,itemCount:3});
   if(u.pathname==='/api/profile/first-letter69/ack'){letter=null;return response({acknowledged:true});}
   if(u.pathname==='/api/profile/layout67'){
    const data=r.request().postDataJSON();saves.push(data);
    if(data.coverOrder)owner.coverOrder67=data.coverOrder;
    if(data.border)owner.borderAdj[data.border.id]=data.border;
    return response({user:owner});
   }
   if(u.pathname==='/js/telegram-web-app.js')return r.fulfill({contentType:'application/javascript',body:
     'window.Telegram={WebApp:{initData:"fixture",initDataUnsafe:{user:{id:5}},ready(){},expand(){},BackButton:{onClick(){},hide(){},show(){}},onEvent(){}}};'});
   if(u.origin!=='https://layout691.test')return response({});
   const f=path.resolve('.','.'+u.pathname);
   return f.startsWith(process.cwd()+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):response({});
  });
  function fits(root,label){
   return root.evaluate(el=>({inner:el.clientWidth,width:el.scrollWidth,computed:getComputedStyle(el).wordBreak}))
     .then(v=>assert.ok(v.width<=v.inner+1 && v.computed!=='break-all',JSON.stringify({width,label,v})));
  }
  await page.goto('https://layout691.test/index.html');
  await page.locator('#priority[data-open-first-letter69]').click();
  const letterPanel=page.locator('#sh.open .ps-first-letter69');
  await letterPanel.waitFor();
  await fits(letterPanel,'first letter');
  await letterPanel.getByRole('button',{name:'Masuk Markas'}).click();
  await letterPanel.waitFor({state:'hidden'});
  await page.evaluate(()=>PunkCore.openApp('gue'));
  const punk=page.locator('#bd .pid62');
  await punk.locator('.pid62-hero').waitFor();
  await fits(punk,'owner PunkID');
  assert.equal(await punk.locator('.pid65-bouquet button').count(),3);
  await punk.getByRole('button',{name:'Edit profil',exact:true}).click();
  const edit=page.locator('#sh.open .pid-edit691');
  await edit.getByLabel('Nama panggilan').waitFor();
  await fits(edit,'edit profile');
  const rings=edit.locator('#ed-rings .chip');
  await rings.first().click();
  assert.equal(await rings.first().getAttribute('aria-pressed'),'true');
  // Opening cover rearrangement after resetting the unsaved ring must stay owner-only.
  await rings.nth(1).click();
  await edit.getByRole('button',{name:'Atur letak di sampul'}).click();
  const editor=page.locator('#sh.open .pid67-layout');
  await editor.waitFor();
  await fits(editor,'cover editor with long gift labels');
  assert.equal(await editor.locator('input[name=y]').inputValue(),'-23.5');
  assert.ok(await editor.getByRole('button',{name:'Simpan susunan'}).isDisabled());
  await editor.getByLabel('Posisi atas').selectOption('c');
  await editor.getByRole('button',{name:'Simpan susunan'}).click();
  await editor.waitFor({state:'hidden'});
  assert.deepEqual(saves,[{coverOrder:['c','b','a']}]);
  await punk.getByRole('button',{name:'Koleksi',exact:true}).click();
  await punk.getByRole('button',{name:'Atur posisi',exact:true}).click();
  const tuner=page.locator('#sh.open .pidTune691');
  await tuner.getByRole('heading',{name:'Atur bingkai avatar'}).waitFor();
  await fits(tuner,'border editor');
  assert.ok(await tuner.getByLabel('Atas / bawah').isVisible());
  await page.getByRole('button',{name:'Tutup panel'}).click();
  await punk.getByRole('button',{name:'Atur hadiah',exact:true}).click();
  await tuner.getByRole('heading',{name:'Atur posisi hadiah'}).waitFor();
  await fits(tuner,'gift editor with long item name');
  await tuner.getByLabel('Kiri / kanan').fill('145');
  await fits(tuner,'maximum gift displacement');
  await page.getByRole('button',{name:'Tutup panel'}).click();
  await page.evaluate(()=>PunkCore.openApp('warga'));
  const directory=page.locator('[data-member-directory]');
  const card=directory.locator('.md-card').filter({hasText:other.name});
  await card.waitFor();
  await directory.getByRole('button',{name:'Offline',exact:true}).click();
  assert.equal(await directory.getByRole('button',{name:'Offline',exact:true}).getAttribute('aria-pressed'),'true');
  await card.locator('summary').click();
  await fits(directory,'directory expanded');
  const buttons=await card.locator('.md-actions button').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  assert.ok(buttons.every(x=>x.width>=84&&x.height>=44),JSON.stringify({width,buttons}));
  assert.ok(new Set(buttons.map(x=>x.top)).size>=2);
  await card.locator('.md-profile').click();
  const publicProfile=page.locator('#sh.open .pid62-public');
  await publicProfile.waitFor();
  await fits(publicProfile,'public profile');
  assert.equal(await publicProfile.getByRole('button',{name:'Edit profil'}).count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('OK responsive Mini App: 320/390/430 px, first letter, owner/public PunkID, edit, cover/border/gift tools and Warga actions');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
