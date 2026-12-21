(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const A=window.PunkStationery;
  const esc=C.esc;
  const base='/api/post-office';

  const icons={
    back:'<path d="m15 18-6-6 6-6"/>',
    compose:'<path d="M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6"/><path d="m11 13 1-4 6-6 3 3-6 6z"/>',
    privacy:'<path d="M12 21s7-3.5 7-10V6l-7-3-7 3v5c0 6.5 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>'
  };
  const icon=(type)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[type]+'</svg>';
  const emptyArt=`<svg class="po-empty-art64" aria-hidden="true" viewBox="0 0 144 100" fill="none">
    <ellipse cx="72" cy="51" rx="57" ry="43" fill="#26354b"/>
    <path d="M52 47V25a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v28" fill="#b7cde7" stroke="#0b1422" stroke-width="2" transform="rotate(8 76 38)"/>
    <path d="M61 30h26M61 37h17" stroke="#687f9c" stroke-width="2" stroke-linecap="round" transform="rotate(8 76 38)"/>
    <rect x="30" y="40" width="83" height="46" rx="7" fill="#d2a88e" stroke="#3c2e3b" stroke-width="2"/>
    <path d="m32 78 27-21m52 21L85 57" stroke="#a97765" stroke-width="2"/>
    <path d="m31 45 34 24a11 11 0 0 0 12 0l35-24" fill="#efd4bf" stroke="#a97765" stroke-width="2"/>
    <circle cx="71" cy="66" r="8" fill="#aa4b58"/><path d="m68 66 2 2 4-4" stroke="#ffe5d5" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M22 28h8m-4-4v8m90-5h10m-5-5v10" stroke="#b9cce2" stroke-width="2" stroke-linecap="round"/>
  </svg>`;

  let overlay=null;

  async function open(initialPeer='',navigation={}){
    const uid=String(C.S.user?.id||'');
    if(overlay?.isConnected){
      if(overlay.dataset.postOwner===uid)return;
      overlay.remove();
    }
    overlay=null;
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell po-shell';
    root.dataset.postOwner=uid;
    root.style.zIndex='100070';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Surat');

    root.innerHTML=`
      <div class="po-wrap">
        <header class="po-header">
          <button type="button" data-close aria-label="Kembali ke halaman sebelumnya">${icon('back')}</button>
          <button type="button" data-po-back64 data-back hidden aria-label="Kembali ke kotak surat">${icon('back')}</button>
          <h2>Surat</h2>
          <button type="button" data-tab="privacy" class="po-privacy64" aria-label="Privasi surat" aria-pressed="false">${icon('privacy')} <span>Privasi</span></button>
        </header>
        <nav class="po-tabs" aria-label="Kotak surat">
          <button type="button" data-tab="inbox" aria-pressed="true">Masuk</button>
          <button type="button" data-tab="outbox" aria-pressed="false">Terkirim</button>
          <button type="button" data-tab="archive" aria-pressed="false">Arsip</button>
        </nav>
        <main data-body></main>
        <p data-status role="status"></p>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const main=$('[data-body]');

    const noticeId=String(navigation?.noticeId||'');
    let box,catalog,members=[],draft;
    let tab=(!noticeId&&navigation?.tab==='privacy')?'privacy':'inbox',busy=false,writing=false;
    let current=null,recovery=null,replyTo='',folder='inbox';

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function status(v){
      if(alive())$('[data-status]').textContent=v;
    }

    function leave(){
      return !writing||confirm(
        'Keluar dari penulisan? Pastikan draf sudah disimpan.'
      );
    }

    function close(){
      root.remove();
      if(overlay===root)overlay=null;
    }

    function options(selected=''){
      return '<option value="">Pilih warga</option>'+
        members.filter(u=>String(u.id)!==uid).map(u=>`
          <option value="${esc(u.id)}"
            ${String(u.id)===selected?'selected':''}>
            ${esc(u.name)}
          </option>`).join('');
    }

    function chrome(screen, title, focus=false){
      root.dataset.poScreen64=screen;
      root.scrollTop=0;
      const inFolder=screen==='folder';
      const headerBack=$('[data-po-back64]');
      headerBack.hidden=inFolder;
      // The close control remains available to Telegram's navigation manager.
      $('[data-close]').classList.toggle('po-hide-close64',!inFolder);
      $('.po-tabs').hidden=!inFolder;
      $('.po-privacy64').hidden=!inFolder;
      $('h2').textContent=title;
      if(focus&&!inFolder)headerBack.focus({preventScroll:true});
    }

    function paint(){
      writing=false;
      chrome(tab==='privacy'?'sub':'folder',tab==='privacy'?'Privasi surat':'Surat');

      root.querySelectorAll('[data-tab]').forEach(b=>{
        const selected=b.dataset.tab===tab;
        b.dataset.active=selected?'1':'0';
        b.setAttribute('aria-pressed',String(selected));
      });

      if(tab==='privacy'){
        main.innerHTML=`
          <label class="po-row">
            Terima surat baru
            <input type="checkbox" data-receive ${box.receiving?'checked':''}>
          </label>
          <label>Blokir pengirim</label>
          <select data-block-peer>${options()}</select>
          <button class="po-primary" data-block>Blokir</button>
          ${box.blocks.map(id=>`
            <div class="po-row">
              ${esc(members.find(u=>String(u.id)===id)?.name||'Member')}
              <button data-unblock="${esc(id)}">Buka blokir</button>
            </div>`).join('')}
          <p class="po-note">Blokir berlaku untuk surat baru.</p>`;
        return;
      }

      const items=box.items.filter(i=>
        tab==='archive'?i.archived:
        !i.archived&&i.direction===(tab==='inbox'?'incoming':'outgoing')
      );

      const emptyCopy={
        inbox:['Belum ada surat masuk','Surat baru akan muncul di sini.'],
        outbox:['Belum ada surat terkirim','Surat yang lu kirim akan muncul di sini.'],
        archive:['Arsip masih kosong','Surat yang lu arsipkan akan tersimpan di sini.']
      };
      const composeAction=`<button type="button" data-compose class="po-compose64">${icon('compose')} ${draft?'Lanjutkan draf':'Tulis surat'}</button>`;
      if(!items.length){
        const [title,description]=box.nextOffset!==null?
          ['Belum ada surat di bagian ini','Cek surat lainnya untuk melihat daftar lebih lama.']:emptyCopy[tab];
        main.innerHTML=`<section class="po-empty64">${emptyArt}<h3>${title}</h3><p>${description}</p>${tab!=='archive'?composeAction:''}</section>
          ${box.nextOffset!==null?'<button type="button" class="po-more64" data-more>Muat surat lainnya</button>':''}`;
        return;
      }

      main.innerHTML=`
        <div class="po-folderbar64">
          <span>${tab==='inbox'&&box.unread?`${esc(box.unread)} belum dibaca`:''}</span>
          ${tab!=='archive'?composeAction:''}
        </div>
        <div class="po-list">
          ${items.map(i=>`
            <button class="po-mail" data-letter="${esc(i.id)}">
              <div class="po-mail-art">${A.envelope(i.stationery)}</div>
              <div class="po-mail-copy">
                <strong>${esc(i.subject)}</strong>
                <span>${esc(i.peer.name)}</span>
                <small>${i.openedAt?'Dibaca':'Tersegel'} · ${esc(i.stationery.name)}</small>
              </div>
              ${!i.openedAt&&i.direction==='incoming'?'<i class="po-unread"></i>':''}
            </button>`).join('')}
        </div>
        ${box.nextOffset!==null?'<button type="button" class="po-more64" data-more>Muat surat lainnya</button>':''}`;
    }

    async function load(){
      const data=await Promise.all([
        API.get(base+'/mailbox'),
        API.get(base+'/catalog'),
        API.get('/api/members/directory'),
        API.get(base+'/draft'),
        API.get(base+'/attempt')
      ]);

      if(!alive())return;

      [box,catalog]=data;
      members=data[2].items||[];
      draft=data[3].draft;
      recovery=data[4].attempt;
      if(recovery)paintRecovery(recovery);
      else paint();
    }

    function paintRecovery(a){
      writing=false;
      recovery=a;
      chrome('recovery','Status kiriman',true);
      if(a?.state==='sent'){
        C.S.user.psc=a.balance;
        main.innerHTML='<section class="po-empty64"><h3>Surat terkirim</h3><p>Udah diterima sistem. Nggak perlu kirim ulang.</p><button class="po-primary" data-recovery-done>Lihat Terkirim</button></section>';
      }else if(a?.state==='pending'){
        main.innerHTML=`<section class="po-empty64"><h3>Surat belum tercatat terkirim</h3><p>Ke ${esc(a.recipient)} · ${esc(a.subject)}</p><button class="po-primary" data-recovery-send>Periksa &amp; kirim ulang</button><button class="po-secondary" data-recovery-edit>Kembalikan ke draf</button></section>`;
      }else{
        main.innerHTML='<section class="po-empty64"><h3>Status kiriman belum jelas</h3><p>Periksa dulu sebelum kirim lagi.</p><button class="po-primary" data-recovery-check>Periksa status</button></section>';
      }
    }

    async function checkRecovery(){
      const r=await API.get(base+'/attempt');
      if(!alive())return null;
      recovery=r.attempt;
      if(recovery)paintRecovery(recovery);
      return recovery;
    }

    async function submitAttempt(key){
      try{
        const r=await API.post(base+'/attempt/send',{requestId:key});
        if(alive())paintRecovery(r.attempt);
      }catch(err){
        if(!alive())return;
        const a=await checkRecovery().catch(()=>null);
        if(!alive())return;
        if(!a)paintRecovery(null);
        if(a?.state!=='sent')status(err.message||'Periksa status sebelum kirim lagi.');
      }
    }

    function compose(d={}){
      writing=true;
      replyTo=d.replyTo||'';
      chrome('sub',replyTo?'Balas surat':'Tulis surat',true);

      main.innerHTML=`
        <label>Penerima</label>
        <select data-peer>${options(d.peerId||initialPeer)}</select>
        <label>Judul surat</label>
        <input data-subject maxlength="80" value="${esc(d.subject||'')}">

        <label>Kertas &amp; amplop</label>
        <div class="po-stationery">
          ${catalog.items.map(s=>`
            <button data-paper="${esc(s.id)}"
              data-active="${s.id===(d.stationeryId||'classic')?'1':'0'}">
              <div class="po-sample" style="${A.palette(s)}">
                ${A.motif(s)}
                <i></i><i></i><i></i>
              </div>
              <strong>${esc(s.name)}</strong>
              <small>${s.price?s.price+' PSC':'Gratis'}</small>
            </button>`).join('')}
        </div>

        <div class="po-writing" data-writing>
          <div data-motif></div>
          <textarea rows="12" maxlength="3000" data-text
            placeholder="Tulis surat…">${esc(d.body||'')}</textarea>
        </div>

        <div class="po-row">
          <small data-count></small>
          <strong data-cost></strong>
        </div>
        <p class="po-note economyPay55">Saldo tersedia ${catalog.balance} PSC. Pemeriksaan penerima dan biaya belum mengirim surat.</p>
        <button class="po-primary" data-send>Periksa &amp; kirim</button>
        <button class="po-secondary" data-draft>Simpan draf</button>`;

      updatePaper();
    }

    function selected(){
      return catalog.items.find(s=>
        s.id===$('[data-paper][data-active="1"]').dataset.paper
      );
    }

    function updatePaper(){
      const s=selected();

      $('[data-writing]').style.cssText=A.palette(s);
      $('[data-motif]').innerHTML=A.motif(s);
      $('[data-cost]').textContent=s.price?s.price+' PSC':'Gratis';
      $('[data-count]').textContent=$('[data-text]').value.length+'/3000';
    }

    function payload(){
      return {
        peerId:$('[data-peer]').value,
        subject:$('[data-subject]').value,
        body:$('[data-text]').value,
        stationeryId:selected().id,replyTo
      };
    }

    function read(item){
      writing=false;
      current=item;
      chrome('sub','Baca surat',true);

      main.innerHTML=`
        ${A.page(item)}
        <div class="po-actions">
          <button data-reply>Balas</button>
          <button data-archive>${item.archived?'Keluarkan dari arsip':'Arsipkan'}</button>
        </div>`;
    }

    root.addEventListener('input',()=>{
      if(writing){
        $('[data-count]').textContent=$('[data-text]').value.length+'/3000';
      }
    });

    root.addEventListener('change',async e=>{
      if(!alive()||busy)return;

      if(e.target.matches('[data-receive]')){
        busy=true;

        try{
          await API.post(base+'/settings',{receiving:e.target.checked});
          await load();
        }catch(err){
          e.target.checked=!e.target.checked;
          status(err.message);
        }finally{busy=false;}
      }
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b||busy||!alive())return;

      if(b.hasAttribute('data-close')){
        if(leave())close();
        return;
      }

      if(!catalog&&!b.hasAttribute('data-retry64'))return;

      busy=true;
      status('');

      try{
        if(b.hasAttribute('data-recovery-check')){
          if(!await checkRecovery()&&alive())await load();

        }else if(b.hasAttribute('data-recovery-send')){
          const a=await checkRecovery();
          if(!alive())return;
          if(!a){await load();return;}
          if(a.state!=='pending')return;
          const ok=await window.ask49('Kirim ulang surat?',a.recipient+'\n'+a.subject+'\nBiaya kertas · '+a.price+' PSC','Kirim');
          if(ok&&alive())await submitAttempt(a.requestId);

        }else if(b.hasAttribute('data-recovery-edit')||b.hasAttribute('data-recovery-done')){
          const edit=b.hasAttribute('data-recovery-edit');
          const a=await checkRecovery();
          if(!alive())return;
          if(!a){await load();return;}
          if(edit?a.state!=='pending':a.state!=='sent')return;
          if(edit&&a.replacesDraft&&(!await window.ask49('Ganti draf sebelumnya?','Surat ini akan mengganti draf yang lu simpan sebelumnya.','Ganti draf')||!alive()))return;
          const r=await API.post(base+'/attempt/finish',{requestId:a.requestId,action:edit?'edit':'ack',replaceDraft:edit&&a.replacesDraft});
          if(!alive())return;
          if(r.attempt.state==='sent'||r.attempt.state==='pending'){
            paintRecovery(r.attempt);
            return;
          }
          if(!edit)folder=tab='outbox';
          await load();
          if(alive()&&edit&&!recovery&&draft)compose(draft);

        }else if(b.hasAttribute('data-retry64')){
          await load();

        }else if(b.dataset.tab){
          if(!leave())return;
          if(tab!=='privacy')folder=tab;
          tab=b.dataset.tab;
          paint();
          if(tab==='privacy')$('[data-po-back64]').focus({preventScroll:true});

        }else if(b.hasAttribute('data-compose')){
          compose(draft||{});

        }else if(b.dataset.paper){
          root.querySelectorAll('[data-paper]').forEach(x=>{
            x.dataset.active=x===b?'1':'0';
          });
          updatePaper();

        }else if(b.hasAttribute('data-draft')){
          const p=payload();
          await API.post(base+'/draft',p);
          draft=p;
          status('Draf tersimpan.');

        }else if(b.hasAttribute('data-send')){
          const p=payload();
          if(!p.peerId||!p.subject.trim()||!p.body.trim())throw new Error('Lengkapi surat dahulu.');
          const recipient=$('[data-peer]').selectedOptions[0].textContent.trim();
          if(!await window.ask49('Kirim surat?',recipient+'\n'+p.subject+'\nBiaya kertas · '+selected().price+' PSC','Kirim')||!alive()||!b.isConnected)return;
          const key=crypto.randomUUID();
          try{
            const r=await API.post(base+'/attempt/prepare',{...p,requestId:key});
            if(!alive())return;
            if(r.attempt?.state==='pending'&&r.attempt.requestId===key){
              paintRecovery(r.attempt);
              await submitAttempt(key);
            }else paintRecovery(r.attempt);
          }catch(err){
            if(!alive())return;
            // No delivery was attempted without a confirmed snapshot. Keep the
            // editable form if the staging response itself was lost.
            const a=await checkRecovery().catch(()=>null);
            if(alive()&&!a)status('Surat belum dikirim. Draf belum terkonfirmasi tersimpan; jangan tutup sebelum simpan atau coba lagi.');
          }

        }else if(b.dataset.letter){
          const item=box.items.find(i=>i.id===b.dataset.letter);

          if(item.direction==='incoming'&&!item.openedAt){
            chrome('sub','Surat tersegel',true);
            main.innerHTML=`
              <div class="po-sealed" data-envelope>
                ${A.envelope(item.stationery)}
              </div>
              <div class="po-opening-copy">
                <span class="po-kicker">SURAT UNTUKMU</span>
                <h2>${esc(item.subject)}</h2>
                <p>Dari ${esc(item.peer.name)}</p>
                <button class="po-primary" data-open="${esc(item.id)}">
                  Buka segel
                </button>
              </div>`;
          }else{
            const r=await API.post(base+'/open',{id:item.id});
            if(alive())read(r.item);
          }

        }else if(b.dataset.open){
          const r=await API.post(base+'/open',{id:b.dataset.open});

          if(!alive())return;

          $('[data-envelope]').classList.add('opening');
          b.disabled=true;

          await new Promise(resolve=>setTimeout(resolve,
            matchMedia('(prefers-reduced-motion: reduce)').matches?0:1700
          ));

          if(alive())read(r.item);

        }else if(b.hasAttribute('data-reply')){
          compose({
            peerId:current.peer.id,
            replyTo:current.id,
            subject:('Re: '+current.subject.replace(/^Re:\\s*/i,'')).slice(0,80)
          });

        }else if(b.hasAttribute('data-archive')){
          await API.post(base+'/archive',{
            id:current.id,archived:!current.archived
          });
          await load();

        }else if(b.hasAttribute('data-more')){
          const next=await API.get(base+'/mailbox?offset='+box.nextOffset);

          if(!alive())return;

          box.items=[...new Map(
            [...box.items,...next.items].map(i=>[i.id,i])
          ).values()];
          box.nextOffset=next.nextOffset;
          paint();

        }else if(b.hasAttribute('data-back')){
          if(!leave())return;
          if(tab==='privacy')tab=folder;
          if(root.dataset.poScreen64==='recovery'){close();return;}
          await load();
          if(alive())root.querySelector('[data-tab][aria-pressed="true"]')?.focus({preventScroll:true});

        }else if(b.hasAttribute('data-block')||b.dataset.unblock){
          const peer=b.dataset.unblock||$('[data-block-peer]').value;
          if(!peer)throw new Error('Pilih warga dahulu.');

          await API.post(base+'/block',{
            peerId:peer,action:b.dataset.unblock?'unblock':'block'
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
      if(e.key==='Escape'&&!busy&&leave())close();
    });

    try{
      main.innerHTML='<p class="po-loading64" role="status">Memuat surat…</p>';
      await load();
      if(alive()&&recovery)return;
      if(alive()&&noticeId){
        const ref=box.items.find(r=>String(r.id)===noticeId&&r.direction==='incoming');
        if(ref?.archived){tab='archive';paint();}
        const target=Array.from(root.querySelectorAll('[data-letter]')).find(b=>b.dataset.letter===noticeId);
        if(ref&&target){target.classList.add('economyFocus55');target.focus();target.scrollIntoView({block:'nearest'});return true;}
        else status('Surat yang dirujuk belum terlihat. Coba Muat surat lainnya atau cek Arsip.');
      }
      if(alive()&&!noticeId&&tab!=='privacy'&&initialPeer&&members.some(m=>String(m.id)===initialPeer)){
        if(draft)status('Ada draf pribadi. Buka Tulis surat untuk memeriksa penerima sebelum mengirim.');
        else compose({peerId:initialPeer});
      }
    }catch(err){
      if(alive()){
        main.innerHTML='<section class="po-empty64"><h3>Surat belum bisa dimuat</h3><button type="button" class="po-compose64" data-retry64>Coba lagi</button></section>';
        status(err.message||'Surat belum tersedia.');
      }
    }
  }

  window.PunkPostOffice={open};

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-post-office]');
    if(b)open(b.dataset.peer||'');
  });
})();
