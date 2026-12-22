// Optional local browser fixture; no real messages or accounts are used.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
  try{
    for(const width of [320,390,430]){
      const page=await browser.newPage({viewport:{width,height:620},reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('http://fixture.test/',route=>route.fulfill({contentType:'text/html',body:
        fs.readFileSync('index.html','utf8').split('</head>')[0]+
        '</head><body><button data-open-post-office>Buka surat</button></body>'}));
      await page.route('http://fixture.test/css/**',route=>{
        const u=new URL(route.request().url());
        return route.fulfill({path:u.pathname.slice(1),contentType:'text/css'});
      });
      await page.route('**/*',route=>{
        const u=new URL(route.request().url());
        return u.origin==='http://fixture.test'&&(u.pathname==='/'||u.pathname.startsWith('/css/'))?route.fallback():route.abort();
      });
      await page.goto('http://fixture.test/');
      await page.evaluate(()=>{
        window.PunkCore={S:{user:{id:'self'}},esc:s=>String(s).replace(/[&<>"']/g,'')};
        const stationery={id:'classic',name:'Klasik',price:0};
        window.item={id:'letter1',subject:'Salam Musim Dingin',peer:{id:'warga',name:'Warga'},direction:'incoming',stationery,body:'Halo!',openedAt:null,archived:false};
        window.fixture={items:[],draft:null,nextOffset:null,receiving:true,fail:false,posts:[]};
        window.PunkAPI={
          async get(url){
            if(url.endsWith('/mailbox')){
              if(fixture.fail)throw Error('Koneksi terputus');
              return {items:[...fixture.items],receiving:fixture.receiving,blocks:[],unread:fixture.items.filter(x=>!x.openedAt).length,nextOffset:fixture.nextOffset};
            }
            if(url.endsWith('/catalog'))return {items:[stationery],balance:0};
            if(url.endsWith('/directory'))return {items:[{id:'warga',name:'Warga'}]};
            if(url.endsWith('/draft'))return {draft:fixture.draft};
            if(url.endsWith('/attempt'))return {attempt:null};
            throw Error('Unexpected: '+url);
          },
          async post(url,body){
            fixture.posts.push(url);
            if(url.endsWith('/open')){item.openedAt='2026-12-21T00:00:00Z';return {item};}
            if(url.endsWith('/settings'))fixture.receiving=body.receiving;
            if(url.endsWith('/draft'))fixture.draft={...body};
            return {};
          }
        };
      });
      for(const path of ['js/postoffice/stationery.js','js/postoffice/post-office.js','js/core/navigation-manager.js']){
        await page.addScriptTag({path});
      }
      const q=s=>page.locator(s);
      await q('[data-open-post-office]').click();
      await q('.po-empty64').getByRole('heading',{name:'Belum ada surat masuk'}).waitFor();
      await q('.po-shell.ps-nav-managed').waitFor();
      assert.equal(await q('.po-header button:visible').count(),2,'back and privacy only');
      assert.equal(await q('.po-tabs button').count(),3);
      assert.equal(await q('.po-shell').getByText('0 surat belum dibaca').count(),0);
      assert.equal(await q('[data-compose]').count(),1);
      const cta=await q('[data-compose]').boundingBox();
      assert(cta.y+cta.height<580,'empty-state action immediately visible');
      assert.equal(await q('.po-shell').evaluate(e=>e.scrollWidth-e.clientWidth),0);
      if(width===390&&process.env.MAIL_SCREENSHOT)await page.screenshot({path:process.env.MAIL_SCREENSHOT});
      await q('[data-tab=archive]').click();
      await page.getByRole('heading',{name:'Arsip masih kosong'}).waitFor();
      await q('[data-tab=privacy]').click();
      assert.equal(await q('.po-header button:visible').count(),1,'one back inside privacy');
      await q('[data-receive]').uncheck();
      await q('[data-receive]').waitFor();
      assert.equal(await page.evaluate(()=>fixture.receiving),false);
      await q('[data-po-back64]').click();
      await page.getByRole('heading',{name:'Arsip masih kosong'}).waitFor();
      await q('[data-tab=outbox]').click();
      await page.getByRole('heading',{name:'Belum ada surat terkirim'}).waitFor();
      await q('[data-compose]').click();
      await q('[data-peer]').selectOption('warga');
      await q('[data-subject]').fill('Sebuah draf');
      await q('[data-text]').fill('Ini bukan kiriman.');
      await q('[data-draft]').click();
      await q('[data-status]').getByText('Draf tersimpan.').waitFor();
      page.once('dialog',d=>d.accept());
      await q('[data-po-back64]').click();
      await page.getByRole('button',{name:'Lanjutkan draf'}).waitFor();
      await q('.po-header [data-close]').click();
      await q('.po-shell').waitFor({state:'detached'});
      await page.evaluate(()=>{fixture.items=[{...item,subject:'Judul panjang '+'x'.repeat(78),peer:{id:'warga',name:'Teman'+'y'.repeat(60)}}];fixture.fail=true;});
      await q('[data-open-post-office]').click();
      await page.getByRole('heading',{name:'Surat belum bisa dimuat'}).waitFor();
      await page.evaluate(()=>{fixture.fail=false;});
      await page.getByRole('button',{name:'Coba lagi'}).click();
      assert.equal(await q('.po-mail').evaluate(e=>e.scrollWidth-e.clientWidth),0,'long subject/peer wrap');
      await q('[data-letter=letter1]').click();
      assert.equal(await page.evaluate(()=>fixture.posts.filter(x=>x.endsWith('/open')).length),0);
      await q('[data-open=letter1]').click();
      await q('.po-letter-body').getByText('Halo!').waitFor();
      assert.equal(await page.evaluate(()=>fixture.posts.filter(x=>x.endsWith('/open')).length),1);
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('OK V6.4 Surat Chromium: 320/390/430, empty folders, privacy, draft, retry and explicit open');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
