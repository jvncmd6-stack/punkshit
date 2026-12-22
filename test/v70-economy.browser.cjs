const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const width of [320,390,430]){
   const page=await browser.newPage({viewport:{width,height:650},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    if(u.origin!=='https://economy70.test')return r.abort();
    if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
    return r.fulfill({json:{}});
   });
   await page.goto('https://economy70.test/index.html');
   await page.evaluate(()=>{
    const C=window.PunkCore,L=window.PunkLapak;
    C.S.user={id:'buyer',name:'UsernamePanjang'.repeat(8),role:'member',psc:999999999999};
    const word='KoleksiWithoutSpaces'.repeat(5),work={id:'work',title:word,category:'Jasa',stock:2,price:123,description:word,seller_name:'Kreator'.repeat(15),seller_id:'2',status:'open'};
    window.economyFixtures={word,work,ledger:[],gift:[],giftError:false};
    L.getMergedCatalogWithThemes=()=>[{id:'gift-long',type:'gift',name:word,desc:word,price:100,stock:2,creatorName:word}];
    window.PunkAPI.get=async url=>{
     const f=window.economyFixtures;
     if(url==='/api/shop')return {items:[work]};
     if(url==='/api/warga-market/discover')return {items:[work],saved:[],stores:[],popular:[],categories:['Jasa']};
     if(url==='/api/wallet/history'){await new Promise(r=>setTimeout(r,220));return {transactions:f.ledger};}
     if(url==='/api/gift-studio/catalog'){
      await new Promise(r=>setTimeout(r,220));
      if(f.giftError)throw Error('offline demo');
      return {balance:999999999999,items:f.gift,wraps:[{id:'classic',price:0}]};
     }
     if(url==='/api/gift-studio/inbox')return {items:[],blocks:[],receiving:true};
     return {items:[{id:'1',name:'Penerima'.repeat(12)}]};
    };
    C.openApp('lapak');
   });
   const rooms=page.locator('#bd'),sheet=page.locator('#sh.open');
   async function assertFits(locator,name){
    const dimensions=await locator.evaluate(el=>[el.scrollWidth,el.clientWidth]);
    assert(dimensions[0]<=dimensions[1]+1, name+' @'+width+': '+dimensions);
   }
   await assertFits(rooms.locator('.lp64'),'Lapak');
   await rooms.locator('[data-id="gift-long"]').click();
   await sheet.getByText('Yang lu terima · Koleksi').waitFor();
   await assertFits(sheet,'Koleksi detail');
   await sheet.getByRole('button',{name:'Tutup panel'}).click();
   await rooms.getByRole('button',{name:/Karya Warga · File dan jasa/}).click();
   const item=rooms.locator('.mv-product-info');
   await item.waitFor();
   await assertFits(item,'Karya card');
   await item.click();
   await sheet.getByText('Yang lu terima · Jasa kreator').waitFor();
   await assertFits(sheet,'Karya detail');
   await sheet.getByRole('button',{name:'Tutup panel'}).click();

   await page.evaluate(()=>window.PunkCore.openApp('kas'));
   await rooms.getByText('Memuat riwayat…').waitFor();
   await rooms.getByText('Belum ada transaksi PSC.').waitFor();
   await page.evaluate(()=>{
    const f=window.economyFixtures;
    f.ledger=[{id:'ledger'.repeat(22),amount:-999999999999,createdAt:Date.now(),type:'market_buy',note:f.word}];
    const C=window.PunkCore;C.sync=async()=>{};
   });
   await rooms.getByRole('button',{name:'Perbarui'}).click();
   const receipt=rooms.locator('.receipt47');
   await receipt.waitFor();
   await receipt.locator('summary').click();
   await assertFits(receipt,'receipt');
   await assertFits(rooms.locator('.wallet35'),'wallet');

   await page.evaluate(()=>{window.economyFixtures.giftError=true;window.PunkGiftStudio.open()});
   const gift=page.getByRole('dialog',{name:'Hadiah'});
   await gift.getByText('Memuat katalog…').waitFor();
   await gift.getByText('Hadiah belum termuat.').waitFor();
   await page.evaluate(()=>window.economyFixtures.giftError=false);
   await gift.getByRole('button',{name:'Coba lagi'}).click();
   await gift.getByText('Belum ada hadiah di katalog.').waitFor();
   await gift.getByRole('button',{name:'Tutup'}).click();
   await page.evaluate(()=>{
    const f=window.economyFixtures;
    f.gift=[{id:'rose',name:f.word,price:999999999999,image_url:'/assets/gifts/coffee.svg'}];
    window.PunkGiftStudio.open();
   });
   await gift.locator('[data-gs-item]').click();
   await gift.locator('[data-gs-peer]').selectOption('1');
   await assertFits(gift.locator('.summary51'),'Gift summary');
   await assertFits(gift.locator('.gs-wrap-options'),'Wrap options');
   await assertFits(gift.locator('.gs-total'),'Gift total');
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('OK responsive economy: long names/PSC, loading/empty/retry, detail, receipt and gift compose at 320/390/430');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
