(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const A=window.PunkStationery;
  const esc=C.esc;
  const base='/api/post-office';

  let overlay=null;

  async function open(initialPeer='',navigation={}){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell po-shell';
    root.style.zIndex='100070';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Surat');

    root.innerHTML=`
      <div class="po-wrap">
        <header class="po-header">
          <div>
            <span class="po-kicker">KOTAK PRIBADI</span>
            <h2>Surat</h2>
          </div>
          <button data-close aria-label="Tutup">✕</button>
        </header>
        <nav class="po-tabs" aria-label="Kotak surat">
          <button data-tab="inbox">Masuk</button>
          <button data-tab="outbox">Terkirim</button>
          <button data-tab="archive">Arsip</button>
          <button data-tab="privacy">Privasi</button>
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
    let current=null,pending=null,replyTo='';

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

    function paint(){
      writing=false;
      pending=null;

      root.querySelectorAll('[data-tab]').forEach(b=>{
        b.dataset.active=b.dataset.tab===tab?'1':'0';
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

      main.innerHTML=`
        <button class="po-primary" data-compose>
          Tulis surat ${draft?'· Lanjutkan draf':''}
        </button>
        ${tab==='inbox'?`
          <p class="po-note">${box.unread} surat belum dibaca</p>
        `:''}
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
            </button>`).join('')||
            '<p class="po-note">Belum ada surat di halaman ini.</p>'}
        </div>
        ${box.nextOffset!==null?'<button data-more>Muat surat lainnya</button>':''}`;
    }

    async function load(){
      const data=await Promise.all([
        API.get(base+'/mailbox'),
        API.get(base+'/catalog'),
        API.get('/api/members/directory'),
        API.get(base+'/draft')
      ]);

      if(!alive())return;

      [box,catalog]=data;
      members=data[2].items||[];
      draft=data[3].draft;

      paint();
    }

    function compose(d={}){
      writing=true;
      pending=null;
      replyTo=d.replyTo||'';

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

      main.innerHTML=`
        ${A.page(item)}
        <div class="po-actions">
          <button data-reply>Balas</button>
          <button data-archive>${item.archived?'Keluarkan dari arsip':'Arsipkan'}</button>
          <button data-back>Kembali</button>
        </div>`;
    }

    root.addEventListener('input',()=>{
      if(!busy)pending=null;

      if(writing){
        $('[data-count]').textContent=$('[data-text]').value.length+'/3000';
      }
    });

    root.addEventListener('change',async e=>{
      if(!alive()||busy)return;
      pending=null;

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

      if(!catalog)return;

      busy=true;
      status('');

      try{
        if(b.dataset.tab){
          if(!leave())return;
          tab=b.dataset.tab;
          await load();

        }else if(b.hasAttribute('data-compose')){
          compose(draft||{});

        }else if(b.dataset.paper){
          pending=null;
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
          if(!pending){
            const p=payload();

            if(!p.peerId||!p.subject.trim()||!p.body.trim()){
              throw new Error('Lengkapi surat dahulu.');
            }

            const recipient=$('[data-peer]').selectedOptions[0].textContent.trim();
            if(!await window.ask49('Kirim surat?',recipient+'\n'+p.subject+'\nBiaya kertas · '+selected().price+' PSC','Kirim')||!alive()||!b.isConnected)return;

            pending={...p,requestId:crypto.randomUUID()};
          }

          const r=await API.post(base+'/send',pending);

          if(!alive())return;

          C.S.user.psc=r.balance;
          writing=false;
          draft=null;
          pending=null;
          tab='outbox';

          try{await load();status('Surat berhasil dikirim.');}
          catch{if(alive()){main.innerHTML='<div class="economyRecovery55"><h2>Surat terkirim</h2><p>Daftar surat belum bisa dimuat. Jangan kirim ulang.</p><button data-back>Lihat Terkirim</button></div>';}}

        }else if(b.dataset.letter){
          const item=box.items.find(i=>i.id===b.dataset.letter);

          if(item.direction==='incoming'&&!item.openedAt){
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
                <button class="po-secondary" data-back>Kembali</button>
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
          await load();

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
      main.textContent='Memuat korespondensi...';
      await load();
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
      status(err.message||'Surat belum tersedia.');
    }
  }

  window.PunkPostOffice={open};

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-post-office]');
    if(b)open(b.dataset.peer||'');
  });
})();
