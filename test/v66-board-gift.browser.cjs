const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require('playwright-core'));}
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROMIUM,args:['--no-sandbox']});
 try {
  for (const width of [320,390,430]){
   const page=await browser.newPage({viewport:{width,height:width===320?568:735},isMobile:true,hasTouch:true});
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='https://board-gift.test')return r.abort();
    const f=path.resolve(root,'.'+u.pathname);
    return f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.fulfill({json:{}});
   });
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('https://board-gift.test/index.html');
   const token='a'.repeat(32);
   await page.evaluate(token=>{
    window.PunkCore.S.user={id:'2',name:'Tamu',role:'member'};
    const view={phase:'open',owner:'2',mine:false,open:true,look:{hat:'kupluk',scarf:'cemara',tree:'gold'},name:'Papan Uji',sent:[],sentSpots:{}};
    window.giftCalls=[];window.giftConfirms=[];window.giftAllow=false;
    window.ask49=async(...args)=>{window.giftConfirms.push(args);return window.giftAllow;};
    window.PunkAPI.post=async(url,b)=>{
     if(!url.endsWith('/board50'))return {};
     window.giftCalls.push(b);
     if(b.op==='send'){view.sent=['kado'];view.sentSpots.kado=b.spot;}
     return {data:view};
    };
    window.board50(token);
   },token);
   const board=page.locator('#sh.open .board50');
   await board.getByRole('button',{name:'Taruh kado',exact:true}).tap();
   const tray=board.locator('.giftPiece66');
   const left=board.locator('.giftTarget66[data-spot57="snow-left"]');
   const right=board.locator('.giftTarget66[data-spot57="snow-right"]');
   const send=board.getByRole('button',{name:'Kirim kado',exact:true});
   assert.ok(await send.isDisabled());
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await board.getByRole('textbox',{name:'Pesan privat'}).waitFor();
   assert.equal(await right.locator('ellipse[stroke-dasharray]').count(),1);
   await left.tap();
   assert.equal(await left.getAttribute('aria-pressed'),'true','target tap fallback');
   await board.getByRole('button',{name:'Bawah pohon',exact:true}).tap();
   assert.equal(await right.getAttribute('aria-pressed'),'true','label tap fallback');
   await board.getByRole('button',{name:'Batal',exact:true}).tap();
   await board.getByRole('button',{name:'Taruh kado',exact:true}).tap();
   const center=async locator=>{const {x,y,width,height}=await locator.boundingBox();return {x:x+width/2,y:y+height/2};};
   async function drag(to,stop=false){
    await tray.scrollIntoViewIfNeeded();
    const from=await center(tray);
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
    for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/5,y:from.y+(to.y-from.y)*i/5}]});
    assert.equal(await board.locator('.giftGhost66').count(),1);
    await cdp.send('Input.dispatchTouchEvent',{type:stop?'touchCancel':'touchEnd',touchPoints:[]});
    await cdp.detach();
   }
   await drag(await center(right),true);
   assert.ok(await send.isDisabled(),'canceled drags do not place');
   await drag(await center(right));
   assert.equal(await board.locator('.giftGhost66').count(),0);
   assert.equal(await right.getAttribute('aria-pressed'),'true');
   assert.equal(await right.locator('ellipse[stroke-dasharray]').count(),0);
   assert.equal(await page.evaluate(()=>giftCalls.length),1,'drag does not post');
   await board.getByRole('textbox').fill('Selamat Natal!');
   await send.click();
   await page.waitForFunction(()=>giftConfirms.length===1);
   assert.equal(await page.evaluate(()=>giftCalls.length),1,'declined confirmation does not post');
   await page.evaluate(()=>{window.giftAllow=true;});
   await send.click();
   await board.getByText('✦ Kado · Terkirim di Bawah pohon').waitFor();
   assert.deepEqual(await page.evaluate(()=>giftCalls[1]),{op:'send',kind:'kado',text:'Selamat Natal!',token,spot:'snow-right'});
   assert.equal(await board.locator('.snowSpot57[data-kind57=kado][data-spot57=snow-right] svg').count(),1);
   await page.evaluate(token=>window.board50(token),token);
   await board.getByText('✦ Kado · Terkirim di Bawah pohon').waitFor();
   assert.equal(await board.getByRole('button',{name:'Taruh kado',exact:true}).count(),0);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 } finally {await browser.close();}
 console.log('OK V6.6 gift board: touch drag/cancel, wrapped placement, tap fallback, confirmation, persisted reload at 320, 390 and 430px.');
})().catch(e=>{console.error(e);process.exitCode=1;});
