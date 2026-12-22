const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  for(const width of [320,390]){
   const page=await browser.newPage({viewport:{width,height:600},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
    if(u.origin!=='https://market69.test')return r.abort();
    if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
    return r.fulfill({json:{}});
   });
   await page.goto('https://market69.test/index.html');
   await page.evaluate(()=>{
    const L=window.PunkLapak,C=window.PunkCore;
    C.S.user={id:'buyer',name:'Fixture',psc:100,role:'member'};
    const works=Array.from({length:12},(_,i)=>({id:'work'+i,title:'Winter Poster '+i,price:20,stock:1,status:'open',category:i%2===0?'Stiker / GIF':'Jasa',seller_id:'artist',seller_name:'Fixture Artist'}));
    L.getMergedCatalogWithThemes=()=>Array.from({length:12},(_,i)=>({id:'bell'+i,type:'gift',name:'Bell '+i,price:10,stock:5,creatorName:'Fixture'}));
    window.PunkAPI.get=async(url)=>url==='/api/warga-market/discover'?{items:works,saved:[],categories:['Stiker / GIF','Jasa'],stores:[],popular:[]}:url==='/api/shop'?{items:works}: {items:[]};
    sessionStorage.setItem('psk:warga63:buyer',JSON.stringify({itemId:'work0',requestId:'existing-receipt'}));
    C.openApp('lapak');
   });
   const sc=page.locator('#sc'),sheet=page.locator('#sh.open'),readY=()=>sc.evaluate(x=>x.scrollTop);
   const close=()=>sheet.getByRole('button',{name:'Tutup panel'}).click();
   const query=page.getByRole('searchbox',{name:'Cari benda atau kreator'});
   await query.fill('Bell');
   await page.locator('#bd [data-act="lp-filter64"]').click();
   await page.locator('#bd [data-source="collab"]').click();
   const bell=page.locator('#bd [data-id="bell8"]');
   await bell.scrollIntoViewIfNeeded();
   await bell.click();
   await sheet.getByText('Yang lu terima · Koleksi').waitFor();
   const bellY=await readY();assert(bellY>50);
   await close();
   assert.equal(await query.inputValue(),'Bell');
   assert.equal(await page.locator('#bd [data-source="collab"]').getAttribute('aria-pressed'),'true');
   assert(Math.abs((await readY())-bellY)<3);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.id),'bell8');
   assert.equal(await page.locator('#bd [data-act="lw-detail"]').count(),0);

   await page.getByRole('button',{name:/Karya Warga · File dan jasa/}).click();
   await page.locator('[data-market-v2]').waitFor();
   await page.getByRole('button',{name:'Cek pembelian PSC tertunda'}).waitFor();
   const search=page.getByRole('searchbox',{name:'Cari karya'});
   await search.fill('Winter Poster');
   await search.press('Enter');
   const jasa=page.getByRole('button',{name:'Jasa',exact:true});
   await jasa.click();
   const work=page.locator('#bd .mv-product-info[data-mv-product="work11"]');
   await work.scrollIntoViewIfNeeded();
   await work.click();
   await sheet.getByText('Yang lu terima · Jasa kreator').waitFor();
   const workY=await readY();assert(workY>50);
   await close();
   assert.equal(await search.inputValue(),'Winter Poster');
   assert.equal(await jasa.getAttribute('aria-pressed'),'true');
   assert(Math.abs((await readY())-workY)<3);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.mvProduct),'work11');
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('OK V6.9 Lapak/Karya real route at 320/390: distinct outcomes, receipt recovery, search/category/scroll/focus retained');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
