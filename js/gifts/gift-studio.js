(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const A=window.PunkGiftArt;

  const esc=C.esc;
  const base='/api/gift-studio';

  let overlay=null;
  // Keep the exact pending send across panel reopens without persisting private messages to disk.
  const unresolved=new Map();

  function requestId(){
    const bytes=crypto.getRandomValues(
      new Uint8Array(18)
    );

    return [...bytes].map(
      v=>v.toString(16).padStart(2,'0')
    ).join('');
  }

  async function open(initialPeer='',options={}){
    if(overlay)return;

    const owner=String(C.S.user?.id||'');
    if(!owner)return;

    const root=document.createElement('div');

    root.className='ps-p-shell gs-shell';
    root.style.zIndex='100060';

    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Hadiah');

    root.innerHTML=`
      <div class="gs-wrap">
        <header class="gs-header">
          <h2>Hadiah</h2>
          <button data-gs-close aria-label="Tutup">✕</button>
        </header>
        <nav class="gs-tabs" aria-label="Hadiah">
          <button data-gs-tab="shop">Katalog</button>
          <button data-gs-tab="inbox">Hadiah masuk</button>
          <button data-gs-tab="history">Riwayat</button>
          <button data-gs-tab="privacy">Privasi</button>
        </nav>
        <div class="gs-scroll51" tabindex="0" aria-label="Isi hadiah"><main data-gs-body></main>
        <p data-gs-status role="status"></p></div>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const body=$('[data-gs-body]');

    const scroll=$('.gs-scroll51');
    let saved51=0;
    const viewport=window.visualViewport;
    const resize50=()=>{
      if(!root.isConnected)return;
      if(viewport?.height){
       root.style.setProperty('--gift-height',Math.round(viewport.height)+'px');
       root.style.setProperty('--gift-top',Math.round(viewport.offsetTop||0)+'px');
      }
      const field=document.activeElement;
      if(root.contains(field)&&field.matches('textarea,input,select'))field.scrollIntoView({block:'nearest'});
    };
    viewport?.addEventListener('resize',resize50);
    resize50();
    const noticeId=String(options?.noticeId||'');
    let tab=noticeId?'inbox':options?.tab==='privacy'?'privacy':'shop';
    let catalog=null;
    let inbox=null;
    let members=[];
    let chosen=null;
    let pending=unresolved.get(owner)||null;
    let busy=false;
    let closing=false;
    let animationTimer=null;

    const active=()=>root.isConnected&&
      !closing&&
      owner===String(C.S.user?.id||'');

    function status(message){
      if(active()){
        $('[data-gs-status]').textContent=message;
        if(message)scroll.scrollTop=scroll.scrollHeight;
      }
    }

    function close(){
      closing=true;
      viewport?.removeEventListener('resize',resize50);
      clearTimeout(animationTimer);
      root.remove();
      if(overlay===root)overlay=null;
    }

    function shop(){
      body.innerHTML=`
        <div class="gs-balance">
          <span>Saldo tersedia</span>
          <strong>${Number(catalog.balance||0).toLocaleString('id-ID')} PSC</strong>
        </div>

        ${catalog.items.length?`<div class="gs-grid">
          ${catalog.items.map(item=>`
            <button data-gs-item="${esc(item.id)}"
              class="gs-product">
              <div class="gs-product-art">
                ${A.visual(item)}
              </div>
              <strong>${esc(item.name)}</strong>
              <span>${item.price} PSC</span>
            </button>
          `).join('')}
        </div>`:'<p class="gs-note">Belum ada hadiah di katalog.</p>'}`;
    }

    function compose(item){
      scroll.scrollTop=0;
      chosen=item;
      pending=unresolved.get(owner)||null;

      body.innerHTML=`
        <button data-gs-back>Kembali</button>

        <div class="summary51"><div class="gs-compose-art">
          ${A.visual(item)}
        </div>

        <div><h2>${esc(item.name)}</h2><small>${Number(item.price).toLocaleString('id-ID')} PSC · tanpa kemasan</small><button data-down51>Lihat total ↓</button></div></div>

        <label>Penerima
          <select data-gs-peer>
            <option value="">Pilih warga</option>
            ${members.filter(u=>String(u.id)!==owner)
              .map(u=>`
                <option value="${esc(u.id)}"
                  ${String(u.id)===initialPeer?'selected':''}>
                  ${esc(u.name)}
                </option>
              `).join('')}
          </select>
        </label>

        <label>Kemasan</label>

        <div class="gs-wrap-options">
          ${catalog.wraps.map((wrap,i)=>`
            <button data-gs-wrap="${esc(wrap.id)}"
              aria-pressed="${i===0}"
              data-active="${i===0?'1':'0'}">
              ${A.packageArt(wrap)}
              <strong>${esc(({classic:"Essential",rose:"Éclat",midnight:"Nocturne"})[wrap.id]||wrap.name)}</strong>
              <small>${wrap.price?'+'+wrap.price+' PSC':'Gratis'}</small>
            </button>
          `).join('')}
        </div>

        <label>Pesan pribadi
          <textarea data-gs-message maxlength="240"
            rows="3"
            placeholder="Tulis sesuatu buat dia..."></textarea>
        </label>

        <div class="gs-total economyPay55" aria-label="Ringkasan pembayaran">
          <small data-gs-summary>Pilih penerima dan kemasan</small>
          <span>Total pembayaran</span>
          <strong data-gs-total>${Number(item.price)+Number(catalog.wraps[0]?.price||0)} PSC</strong>
        </div>

        <button class="gs-primary" data-gs-send>
          Periksa &amp; kirim
        </button>`;
    }

    function history(incoming){
      const items=inbox.items.filter(item=>
        incoming?item.direction==='incoming':
          item.direction==='outgoing'
      );

      body.innerHTML=`
        ${incoming?`
          <p class="gs-note">
            ${inbox.unopened} hadiah belum dibuka.
          </p>
        `:''}

        <div class="gs-list">
          ${items.map(item=>`
            <article class="gs-delivery" data-delivery55="${esc(item.id)}">
              <div class="gs-delivery-art">
                ${item.item?A.visual(item.item):
                  A.packageArt(item.wrap)}
              </div>
              <div>
                <strong>${esc(item.item?.name||'Hadiah baru')}</strong>
                <p>${incoming?'Dari':'Untuk'} ${esc(item.peer.name)}</p>
                <small>${item.openedAt?'Sudah dibuka':'Masih terbungkus'}</small>
                ${incoming?'':'<small class="economyRef55">'+esc(item.price)+' PSC · Ref '+esc(item.id)+'</small>'}
              </div>
              ${incoming?`
                <button data-gs-open="${esc(item.id)}">
                  ${item.openedAt?'Lihat':'Buka'}
                </button>
              `:''}
            </article>
          `).join('')||`
            <p class="gs-note">Belum ada hadiah.</p>
          `}
        </div>`;
    }

    function privacy(){
      body.innerHTML=`
        <label class="gs-toggle">
          <span>Terima hadiah dari member</span>
          <input type="checkbox"
            data-gs-receiving
            ${inbox.receiving?'checked':''}>
        </label>

        <p class="gs-note">
          Pengaturan ini berlaku untuk Hadiah.
          Hadiah yang sudah dikirim tetap menjadi milik penerima.
        </p>

        <label>Blokir pengirim
          <select data-gs-block-peer>
            <option value="">Pilih warga</option>
            ${members.filter(u=>
              String(u.id)!==owner&&
              !inbox.blocks.includes(String(u.id))
            ).map(u=>`
              <option value="${esc(u.id)}">
                ${esc(u.name)}
              </option>
            `).join('')}
          </select>
        </label>

        <button data-gs-block>Blokir</button>

        ${inbox.blocks.map(id=>`
          <div class="gs-block-row">
            <span>${esc(
              members.find(u=>
                String(u.id)===String(id)
              )?.name||'Member'
            )}</span>
            <button data-gs-unblock="${esc(id)}">
              Buka blokir
            </button>
          </div>
        `).join('')}`;
    }

    function paint(){
      scroll.scrollTop=0;

      root.querySelectorAll('[data-gs-tab]')
        .forEach(b=>{
          b.dataset.active=b.dataset.gsTab===tab?'1':'0';
        });

      if(pending){recovery();return}
      if(tab==='shop')shop();
      if(tab==='inbox')history(true);
      if(tab==='history')history(false);
      if(tab==='privacy')privacy();
    }

    function recovery(){
      body.innerHTML='<section class="economyRecovery55"><h2>Cek pengiriman terakhir</h2><p>Belum ada kepastian dari server. Cek bukti dulu sebelum mengirim lagi. Jika belum tercatat, lanjut dengan permintaan yang sama.</p><button class="gs-primary" data-gs-check>Cek bukti kirim</button></section>';
    }

    function amountSummary(){
      const peer=$('[data-gs-peer]'), packId=$('[data-gs-wrap][data-active="1"]')?.dataset?.gsWrap;
      const wrap=catalog.wraps.find(w=>String(w.id)===packId);
      const summary=$('[data-gs-summary]');
      if(!summary||!chosen||!wrap)return;
      const total=Number(chosen.price)+Number(wrap.price);
      summary.textContent=(peer?.value?'Untuk '+peer.selectedOptions[0].textContent.trim():'Penerima belum dipilih')+' · hadiah '+Number(chosen.price).toLocaleString('id-ID')+' PSC · kemasan '+Number(wrap.price).toLocaleString('id-ID')+' PSC';
      $('[data-gs-total]').textContent=total.toLocaleString('id-ID')+' PSC';
    }

    async function sent(result){
      if(!active())return;
      if(Number.isFinite(result.balance))C.S.user.psc=result.balance;
      const receipt=result.item;
      unresolved.delete(owner);pending=null;tab='history';
      root.querySelectorAll('[data-gs-tab]').forEach(b=>{b.dataset.active=b.dataset.gsTab===tab?'1':'0'});
      body.innerHTML='<section class="economyRecovery55"><h2>Hadiah terkirim</h2>'+
        (receipt?'<p>Untuk <b>'+esc(receipt.peer?.name||'warga')+'</b><br>Biaya '+esc(receipt.price)+' PSC<br>Referensi '+esc(receipt.id)+'</p>':'<p>Pengiriman dikonfirmasi server.</p>')+
        '<button data-gs-back>Lihat riwayat</button></section>';
      status('');
    }

    async function sendPending(){
      try{await sent(await API.post(base+'/send',pending));}
      catch(err){
        if(err.status>=400&&err.status<500&&err.status!==408){
          unresolved.delete(owner);pending=null;
          if(!$('[data-gs-send]')){tab='shop';shop();}
          status(err.message||'Pengiriman ditolak.');
        }else if(active()){
          recovery();
          status('Koneksi terputus. Jangan buat pembayaran baru sebelum mengecek bukti.');
        }
      }
    }

    async function load(){
      const data=await Promise.all([
        API.get(base+'/catalog'),
        API.get(base+'/inbox'),
        API.get('/api/members/directory')
      ]);

      if(!active())return;

      [catalog,inbox]=data;
      members=data[2].items||[];

      paint();
    }

    async function loadCatalog(){
      body.innerHTML='<p class="gs-note" role="status">Memuat katalog…</p>';
      try{await load();return active();}
      catch{
        if(active())body.innerHTML='<section class="gs70State"><p class="gs-note" role="status">Hadiah belum termuat.</p><button type="button" data-gs-load>Coba lagi</button></section>';
        return false;
      }
    }

    root.addEventListener('change',async e=>{
      if(!active()||busy)return;

      if(e.target.matches('[data-gs-receiving]')){
        busy=true;

        try{
          await API.post(base+'/settings',{
            receiving:e.target.checked
          });

          await load();
        }catch(err){
          e.target.checked=!e.target.checked;
          status(err.message);
        }finally{
          busy=false;
        }
      }else{
        amountSummary();
      }
    });

    root.addEventListener('input',()=>{if(!busy)amountSummary();});

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-gs-close')){
        close();
        return;
      }

      if(!active()||busy)return;

      clearTimeout(animationTimer);
      busy=true;

      status('');

      try{
        if(b.hasAttribute('data-gs-check')){
          const result=await API.post(base+'/receipt',{requestId:pending.requestId});
          if(!active())return;
          if(result.item)await sent(result);
          else {
            body.innerHTML='<section class="economyRecovery55"><h2>Belum tercatat</h2><p>Lanjutkan pengiriman yang sama. Jika permintaan awal masuk belakangan, saldo tetap hanya dipotong sekali.</p><button class="gs-primary" data-gs-retry>Lanjutkan kiriman</button><button data-gs-check>Cek lagi tanpa mengirim</button></section>';
          }
        }else if(b.hasAttribute('data-gs-retry')){
          await sendPending();
        }else if(pending){recovery();}
        else if(b.hasAttribute('data-gs-load'))await loadCatalog();
        else if(b.hasAttribute('data-down51')){
          scroll.scrollTop=scroll.scrollHeight;
        }else if(b.dataset.gsTab){
          saved51=0;
          tab=b.dataset.gsTab;
          await loadCatalog();

        }else if(b.dataset.gsItem){
          saved51=scroll.scrollTop;
          compose(
            catalog.items.find(i=>i.id===b.dataset.gsItem)
          );
          amountSummary();

        }else if(b.hasAttribute('data-gs-back')){
          await load();
          scroll.scrollTop=saved51;

        }else if(b.dataset.gsWrap){
          root.querySelectorAll('[data-gs-wrap]')
            .forEach(el=>{
              const selected=el===b;

              el.dataset.active=selected?'1':'0';
              el.setAttribute(
                'aria-pressed',String(selected)
              );
            });

          amountSummary();

        }else if(b.hasAttribute('data-gs-send')){
          if(!pending){
            const peer=$('[data-gs-peer]').value;

            if(!peer)throw new Error('Pilih penerima dulu.');

            const wrapId=$('[data-gs-wrap][data-active="1"]')?.dataset?.gsWrap;
            const pack=catalog.wraps.find(w=>String(w.id)===wrapId);
            const total=Number(chosen.price)+Number(pack?.price??0);
            if(!pack||!Number.isFinite(total)||total<0)throw new Error('Periksa harga dan kemasan.');
            const name=$('[data-gs-peer]').selectedOptions[0].textContent.trim();
            if(!await window.ask49('Kirim hadiah?',chosen.name+' → '+name+'\nHadiah · '+chosen.price+' PSC\nKemasan · '+pack.price+' PSC\nTotal · '+total+' PSC','Kirim')||!active()||!b.isConnected)return;
            pending={
              peerId:peer,
              itemId:chosen.id,
              wrapId:$('[data-gs-wrap][data-active="1"]')
                .dataset.gsWrap,
              message:$('[data-gs-message]').value,
              requestId:requestId()
            };
          }

          unresolved.set(owner,pending);
          b.disabled=true;
          try{await sendPending();}finally{b.disabled=false;}

        }else if(b.dataset.gsOpen){
          const id=b.dataset.gsOpen;
          const delivery=inbox.items.find(i=>i.id===id);

          body.innerHTML=`
            <button data-gs-back>Kembali</button>
            <div class="gs-unboxing" data-gs-unboxing>
              ${A.packageArt(delivery.wrap)}
            </div>
            <div class="gs-reveal-copy">
              <h2>Hadiah dari ${esc(delivery.peer.name)}</h2>
              <button class="gs-primary"
                data-gs-reveal="${esc(id)}">
                ${delivery.openedAt?'Lihat hadiah':'Buka hadiah'}
              </button>
            </div>`;

        }else if(b.dataset.gsReveal){
          const result=await API.post(base+'/open',{
            id:b.dataset.gsReveal
          });

          if(!active())return;

          b.disabled=true;

          const stage=$('[data-gs-unboxing]');

          stage.classList.add('is-opening');

          const duration=matchMedia(
            '(prefers-reduced-motion: reduce)'
          ).matches?0:1100;

          animationTimer=setTimeout(()=>{
            if(!active()||!stage.isConnected)return;

            body.innerHTML='<button data-gs-back>Kembali</button>';

            const reveal=document.createElement('div');

            reveal.className='gs-reveal';
            body.appendChild(reveal);

            A.reveal(reveal,result.item);

            busy=false;
          },duration);

          return;

        }else if(b.hasAttribute('data-gs-block')||
                 b.dataset.gsUnblock){
          const peer=b.dataset.gsUnblock||
            $('[data-gs-block-peer]').value;

          if(!peer)throw new Error('Pilih warga dulu.');

          await API.post(base+'/block',{
            peerId:peer,
            action:b.dataset.gsUnblock?'unblock':'block'
          });

          await load();
        }
      }catch(err){
        status(err.message||'Permintaan gagal.');
      }finally{
        busy=false;
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      if(pending)recovery();else {
        busy=true;
        let loaded;
        try{loaded=await loadCatalog();}finally{busy=false;}
        if(loaded&&noticeId&&active()){
          const target=Array.from(root.querySelectorAll('[data-gs-open]')).find(b=>b.dataset.gsOpen===noticeId);
          if(target){
            target.closest('[data-delivery55]')?.classList.add('economyFocus55');
            target.focus();
            target.scrollIntoView({block:'nearest'});
            return true;
          }else status('Hadiah yang dirujuk belum terlihat. Cek Hadiah masuk atau riwayat.');
        }
      }
    }catch(err){
      status(err.message||'Hadiah belum tersedia.');
    }
  }

  window.PunkGiftStudio={open};

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-gift-studio]');

    if(b)open(b.dataset.peer||'');
  });
})();
