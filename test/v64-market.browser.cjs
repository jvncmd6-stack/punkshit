const {strict:assert}=require('assert'), fs=require('fs'), http=require('http'), path=require('path');
const {chromium}=require('playwright');
const root=process.cwd();
const index=fs.readFileSync('index.html','utf8');
// The fixture mounts both rooms directly rather than running the real loader.
const styles=[...index.matchAll(/(?:<link rel="stylesheet" href="|<template data-feature68="lapakwarga" data-href=")([^"]+)"/g)]
  .map(([,url])=>'<link rel="stylesheet" href="'+url+'">').join('');
const fixture=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${styles}
<div id="ph" class="phone winter44"><main id="av" class="av open"><div class="nav"><button class="bk">‹ Beranda</button><span class="nt">Lapak</span><div></div></div><div class="sc" id="sc"><div id="bd" data-room42="lapak"></div></div></main><aside id="sh"></aside></div>
<script>
const $=x=>document.querySelector(x);
const C=window.PunkCore={S:{user:{id:'1',psc:1234},curTab:{},curApp:'lapak'},Views:{},esc:v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),refresh:()=>{$('#bd').innerHTML=C.Views[C.S.curApp]()},renderItemVisual:i=>'<img style="width:68px;height:68px;object-fit:contain" alt="" src="/assets/gifts/'+({1:'vinyl',2:'crystal',3:'coffee'}[i.id]||'letter')+'.svg">',sheet:markup=>{$('#sh').innerHTML=markup},notify(){}};
const catalog=[{id:'1',type:'gift',name:'Midnight Vinyl',price:15,stock:3},{id:'2',type:'border',name:'Afterglow Frame',price:23,stock:0,isCollab:true},{id:'3',type:'gift',name:'Coffee Break',price:10,stock:5}];
const work={id:'4',title:'Winter Poster',price:30,stock:4,status:'open',category:'Desain',seller_name:'Ken'};
let slow=true;
window.PunkAPI={get:async url=>{
  if(url==='/api/warga-market/discover')return {items:[work],saved:[],categories:['Desain'],stores:[],popular:[]};
  if(slow)await new Promise(r=>setTimeout(r,170));
  return {items:[work]};
},assetUrl:v=>v};
window.PunkLapak={extractInvMap:()=>({map:{},order:[],totalCount:0}),getMergedCatalogWithThemes:()=>catalog,getStockNum:i=>i.stock,openItemDetail:i=>{window.opened=i?.id},openShopItemDetail:i=>{window.opened=i?.id},openCollabSubmitSheet:()=>{window.creator=true}};
</script><script src="./js/modules/08-lapak.js"></script>
<script src="./js/lapak/market-v2-components.js"></script><script src="./js/lapak/market-v2-views.js"></script><script src="./js/lapak/market-v2.js"></script>
<script> C.refresh(); </script>`;
const server=http.createServer((req,res)=>{
  if(req.url==='/'){res.setHeader('content-type','text/html; charset=utf-8');return res.end(fixture)}
  const pathname=new URL(req.url,'http://localhost').pathname, full=path.resolve(root,'.'+pathname);
  if(!full.startsWith(root+'/')){res.writeHead(404);return res.end()}
  fs.readFile(full,(e,b)=>{if(e){res.writeHead(404);return res.end()}
    res.setHeader('content-type',pathname.endsWith('.js')?'text/javascript':pathname.endsWith('.css')?'text/css':pathname.endsWith('.svg')?'image/svg+xml':'application/octet-stream');res.end(b)})
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({args:['--no-sandbox'],executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const width of [320,390,430]){
      const page=await browser.newPage({viewport:{width,height:570}});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://127.0.0.1:'+server.address().port+'/');
      const first=page.locator('.vshelf button').first();
      await first.waitFor();
      assert.equal(await page.locator('[data-id="4"]').count(),0);
      if(width===390&&process.env.MARKET_SCREENSHOT)await page.screenshot({path:process.env.MARKET_SCREENSHOT});
      assert((await first.boundingBox()).y+(await first.boundingBox()).height<=570,'catalog item entirely visible at '+width);
      const dims=await page.locator('.lp64').evaluate(el=>[el.scrollWidth,el.clientWidth]);assert(dims[0]<=dims[1]+1,'no overflow '+width+':'+dims);
      const input=page.locator('[data-find-item]');
      await input.fill('official');
      await page.locator('.lapak-noop').count();
      assert.equal(await page.locator('[data-id="4"]').count(),0);
      assert.equal(await input.inputValue(),'official');
      assert.equal(await page.locator('.vshelf button:visible').count(),2);
      const filter=page.getByRole('button',{name:'Filter',exact:true});
      assert.equal(await filter.getAttribute('aria-expanded'),'false');
      await filter.click();
      await page.locator('[data-stock4]').check();
      await page.locator('[data-sort4]').selectOption('low');
      assert.match(await page.locator('.vshelf button:visible').first().innerText(),/Coffee Break/);
      await page.locator('[data-source="collab"]').click();
      assert(await page.locator('[data-empty-item]').isVisible());
      await input.fill('');
      await page.locator('[data-stock4]').uncheck();
      assert(await page.locator('.vshelf button[data-id="2"]').isVisible());
      assert(await page.getByRole('button',{name:/Karya Warga · File dan jasa/}).isVisible());
      await page.locator('.lp69Route [data-act="lp-creator64"]').click();
      await page.locator('#sh [data-act="lp-collab-sheet"]').dispatchEvent('click');
      assert.equal(await page.evaluate(()=>window.creator),true);
      await page.evaluate(()=>{C.S.curApp='lapakwarga';C.refresh()});
      const poster=page.locator('[data-mv-product="4"].mv-product-info');
      await poster.waitFor();
      const tile=page.locator('.mv-product').first(), tileBox=await tile.boundingBox();
      assert(tileBox.y+tileBox.height<=570,'complete Karya card visible at '+width+': '+JSON.stringify(tileBox));
      assert.equal(await page.locator('.mv-search button').count(),1);
      const kwDims=await page.locator('[data-market-v2]').evaluate(el=>[el.scrollWidth,el.clientWidth]);
      assert(kwDims[0]<=kwDims[1]+1,'no Karya overflow '+width+':'+kwDims);
      assert.equal(await page.getByRole('button',{name:'Jelajah',exact:true}).getAttribute('aria-current'),'page');
      await page.getByRole('button',{name:'Desain',exact:true}).click();
      assert.equal(await page.getByRole('button',{name:'Desain',exact:true}).getAttribute('aria-pressed'),'true');
      await page.getByRole('searchbox',{name:'Cari karya'}).fill('tidak ada item ini');
      await page.getByRole('button',{name:'Cari',exact:true}).click();
      assert.equal(await tile.count(),0);
      await page.getByRole('searchbox',{name:'Cari karya'}).fill('');
      await page.getByRole('searchbox',{name:'Cari karya'}).press('Enter');
      await poster.waitFor();
      await page.locator('[data-brief-tools] summary').click();
      assert(await page.getByRole('textbox',{name:'Brief karya'}).isVisible());
      await poster.click();
      await page.waitForFunction(()=>window.opened==="4");
      assert.equal(await page.evaluate(()=>window.opened),'4');
      assert.deepEqual(errors,[]);
      console.log('OK catalog + market interactions at '+width+'×570');
      await page.close();
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
