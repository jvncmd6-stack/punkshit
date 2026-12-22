const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[390,620],[430,800]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve('.','.'+u.pathname);
    if(u.origin!=='https://capsule70.test')return r.abort();
    if(f.startsWith(process.cwd()+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
    return r.fulfill({json:{}});
   });
   await page.clock.setFixedTime(new Date('2026-12-22T08:50:00+07:00'));
   await page.goto('https://capsule70.test/index.html');
   await page.evaluate(()=>{
    const C=window.PunkCore;
    C.S.user={id:'42',name:'Fixture',role:'member'};
    window.fixture70={items:[],writes:[]};
    window.PunkAPI.get=async url=>{
     if(url==='/api/capsule')return {owner:'42',items:fixture70.items};
     if(url.endsWith('/notices'))return {owner:'42',items:[]};
     return {};
    };
    window.PunkAPI.post=async (url,body)=>{
     if(url!=="/api/capsule")return {};
     fixture70.writes.push({url,body});
     fixture70.items=[{id:1,ready:false,unlockDate:body.unlockDate}];
     return {owner:'42',ok:true};
    };
    C.refresh();
   });
   await page.locator('#launcher [data-id=museum]').click();
   await page.locator('#bd [data-id=kapsul]').click();
   const cap=page.locator('#bd .cap70');
   await cap.getByText('Belum ada kapsul tersimpan.').waitFor();
   const layout=await cap.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return [...el.children].map(n=>{const r=n.getBoundingClientRect();return {width:r.width,container:box.width,spill:n.scrollWidth-n.clientWidth}});
   });
   assert.ok(layout.every(x=>x.width>=x.container-1&&x.spill<=1),JSON.stringify(layout));
   const nav=cap.locator('.cap70-links');
   const oneLine=await nav.locator('button').evaluateAll(nodes=>nodes.map(el=>{
    const town=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
    const r=document.createRange();r.selectNodeContents(town);return r.getClientRects().length;
   }));
   assert.deepEqual(oneLine,[1,1],'navigation labels never break mid-word');
   const submit=cap.getByRole('button',{name:'Segel kapsul'});
   await submit.click();await cap.getByText('Pilih tanggal mulai besok dan tulis minimal 5 karakter.').waitFor();
   assert.equal(await page.evaluate(()=>fixture70.writes.length),0);
   const week=cap.getByRole('button',{name:'7 hari',exact:true});
   await week.tap();assert.equal(await week.getAttribute('aria-pressed'),'true');
   assert.equal(await cap.getByLabel('Atau pilih tanggal').inputValue(),'2026-12-29');
   await cap.getByLabel('Pesan lu').fill('Jangan lupa kenangan hari ini.');
   await submit.tap();
   await cap.getByText('Kapsul tersegel. Cek di Arsip kapsul.').waitFor();
   await cap.getByText('Tersegel sampai 2026-12-29 · 09.00 WIB').waitFor();
   assert.equal(await page.evaluate(()=>fixture70.writes.length),1);
   assert.equal(await cap.getByLabel('Pesan lu').inputValue(),'');
   await nav.getByRole('button',{name:'Kalender'}).click();
   await page.locator('#av.open[data-screen=event]').waitFor();
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('OK Kapsul Waktu actual Museum route: 320/390/430, full columns, tidy labels, dates, validation, save and archive.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
