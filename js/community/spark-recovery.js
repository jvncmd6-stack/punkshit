(function(){
  'use strict';
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;
  const base='/api/spark-recovery';
  let overlay=null;
  const labels={
    review:'Dalam peninjauan',
    approved:'Disetujui',
    revoked:'Dicabut'
  };
  function open(){
    if(overlay?.isConnected)return;
    const uid=String(C.S.user?.id||'');
    if(!uid)return;
    const root=document.createElement('div');
    root.className='ps-p-shell sr-shell';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Pemulihan Spark');
    root.innerHTML=`
      <div class="sr-wrap">
        <header class="ps-p-header sr-header">
          <h2>Pemulihan Spark</h2>
          <button data-sr-close
            aria-label="Tutup">✕</button>
        </header>
        <nav class="sr-tabs" hidden>
          <button data-sr-tab="mine">
            Spark gua
          </button>
          <button data-sr-tab="review">
            Peninjauan
          </button>
        </nav>
        <main data-sr-content></main>
        <p data-sr-status role="status"
          aria-live="polite"></p>
      </div>`;
    document.body.appendChild(root);
    overlay=root;
    const $=s=>root.querySelector(s);
    let tab='mine';
    let items=[],activePairs=[];
    let canReview=false;
    let busy=false;
    let generation=0;
    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');
    function close(){
      generation++;
      root.remove();
      if(overlay===root)overlay=null;
    }
    function status(message){
      if(alive()){
        $('[data-sr-status]').textContent=message;
      }
    }
    function heading(title,description){
      return `<section class="sr-intro">
        <h3>${esc(title)}</h3>
        <p>${esc(description)}</p>
      </section>`;
    }
    function memberCard(item){
      return `<article class="sr-card">
        <div class="sr-card-head">
          <div>
            <small>Pasangan Spark</small>
            <h3>${esc(item.partner.name)}</h3>
          </div>
          <span class="sr-status"
            data-status="${esc(item.status)}">
            ${esc(labels[item.status]||'Ditinjau')}
          </span>
        </div>
        <div class="sr-consent">
          <span>Persetujuan lu</span>
          <strong>
            ${item.myConsent?'Setuju':'Belum'}
          </strong>
        </div>
        <div class="sr-consent">
          <span>Persetujuan partner</span>
          <strong>
            ${item.partnerConsent?'Setuju':'Belum'}
          </strong>
        </div>
        <button class="sr-primary"
          data-sr-consent="${Number(item.pairId)}"
          data-allow="${item.myConsent?'0':'1'}">
          ${item.myConsent
            ?'Tarik persetujuan'
            :'Konfirmasi pasangan'}
        </button>
        ${window.PunkSparkRestoredCard.render(item,activePairs)}
        <small class="sr-note">
          Konfirmasi hanya jika hubungan ini
          memang milik lu.
        </small>
        <button class="sr-danger"
          data-sr-revoke="${Number(item.pairId)}">
          Cabut permohonan
        </button>
      </article>`;
    }
    function reviewerCard(item){
      const ready=item.eligible&&
        item.aConsent&&item.bConsent&&
        item.status==='review';
      return `<article class="sr-card">
        <div class="sr-card-head">
          <div>
            <small>Legacy recovery</small>
            <h3>Pair #${Number(item.pairId)}</h3>
          </div>
          <span class="sr-status"
            data-status="${esc(item.status)}">
            ${esc(labels[item.status]||'Ditinjau')}
          </span>
        </div>
        <div class="sr-consent">
          <span>Peserta A</span>
          <strong>
            ${item.aConsent?'Setuju':'Belum'}
          </strong>
        </div>
        <div class="sr-consent">
          <span>Peserta B</span>
          <strong>
            ${item.bConsent?'Setuju':'Belum'}
          </strong>
        </div>
        <div class="sr-evidence">
          <small>Referensi bukti</small>
          <p>${esc(item.evidenceRef)}</p>
        </div>
        <button class="sr-primary"
          data-sr-approve="${Number(item.pairId)}"
          ${ready?'':'disabled'}>
          Sahkan pemulihan
        </button>
        ${item.status!=='revoked'?`
          <button class="sr-danger"
            data-sr-revoke="${Number(item.pairId)}">
            Cabut pemulihan
          </button>`:''}
      </article>`;
    }
    function reviewForm(){
      return `<details class="sr-form-box">
        <summary>Buat permohonan pemulihan</summary>
        <form data-sr-nominate>
          <label>
            Pair ID lama
            <input name="pairId"
              inputmode="numeric"
              pattern="[0-9]+"
              required>
          </label>
          <label>
            ID Telegram peserta A
            <input name="aId"
              inputmode="numeric"
              pattern="[0-9]{1,20}"
              required>
          </label>
          <label>
            ID Telegram peserta B
            <input name="bId"
              inputmode="numeric"
              pattern="[0-9]{1,20}"
              required>
          </label>
          <label>
            Referensi bukti historis
            <input name="evidenceRef"
              minlength="8" maxlength="160"
              required>
          </label>
          <label class="sr-check">
            <input type="checkbox" required>
            <span>
              Gua sudah memeriksa bukti kepemilikan
              historis kedua akun, bukan hanya
              kecocokan username sekarang.
            </span>
          </label>
          <button type="submit" class="sr-primary">
            Buat permohonan
          </button>
        </form>
      </details>`;
    }
    function render(){
      if(!alive())return;
      const content=$('[data-sr-content]');
      $('.sr-tabs').hidden=!canReview;
      root.querySelectorAll('[data-sr-tab]')
        .forEach(b=>{
          b.setAttribute('aria-pressed',
            String(b.dataset.srTab===tab));
        });
      if(tab==='review'&&canReview){
        content.innerHTML=
          heading(
            'Peninjauan identitas',
            'Periksa bukti dan persetujuan kedua peserta.'
          )+
          reviewForm()+
          (items.length
            ?items.map(reviewerCard).join('')
            :'<p class="sr-empty">Belum ada permohonan.</p>');
      }else{
        content.innerHTML=
          heading(
            'Api lama lu tetap tersimpan.',
            'Pemulihan memastikan Spark kembali ke akun yang benar.'
          )+
          (items.length
            ?items.map(memberCard).join('')
            :`<p class="sr-empty">
              Belum ada permohonan untuk akun lu.
              Hubungi Owner jika Spark lama belum muncul.
            </p>`);
      }
    }
    async function load(){
      const token=++generation;
      const requestedTab=tab;
      status('Memuat pemulihan...');
      try{
        const own=await API.get(base);
        if(!alive()||token!==generation)return;
        canReview=Boolean(own.canReview);
        activePairs=Array.isArray(own.activePairs)?own.activePairs:[];
        if(requestedTab==='review'&&canReview){
          const result=await API.get(base+'/review');
          if(!alive()||token!==generation)return;
          items=result.items||[];
        }else{
          tab='mine';
          items=own.items||[];
        }
        render();
        status('');
      }catch(err){
        if(!alive()||token!==generation)return;
        status(err.message||'Pemulihan belum tersedia.');
        if(!$('[data-sr-content]').children.length){
          $('[data-sr-content]').innerHTML=`
            <button class="sr-primary"
              data-sr-retry>Coba lagi</button>`;
        }
      }
    }
    async function mutate(path,payload){
      if(busy||!alive())return;
      busy=true;
      const controls=[...root.querySelectorAll(
        'button,input'
      )].filter(el=>
        !el.disabled&&!el.hasAttribute('data-sr-close')
      );
      controls.forEach(el=>el.disabled=true);
      status('Memproses...');
      try{
        await API.post(base+path,payload);
        if(alive())await load();
      }catch(err){
        status(err.message||'Permintaan gagal.');
      }finally{
        busy=false;
        if(alive()){
          controls.forEach(el=>{
            if(el.isConnected)el.disabled=false;
          });
        }
      }
    }
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-sr-close')){
        close();
        return;
      }
      if(busy||!alive())return;
      if(b.hasAttribute('data-sr-retry')){
        void load();
        return;
      }
      if(b.dataset.srTab){
        if(b.dataset.srTab==='review'&&!canReview)return;
        if(tab===b.dataset.srTab)return;
        tab=b.dataset.srTab;
        items=[];
        $('[data-sr-content]').replaceChildren();
        void load();
        return;
      }
      const id=Number(
        b.dataset.srActivate||b.dataset.srConsent||
        b.dataset.srApprove||
        b.dataset.srRevoke||0
      );
      const item=items.find(
        x=>Number(x.pairId)===id
      );
      if(!item)return;
      const payload={
        pairId:id,
        revision:item.revision
      };
      if(b.hasAttribute('data-sr-activate')){
        if(item.status!=='approved')return;
        if(!confirm('Pulihkan Spark dan progres lama?'))return;
        void mutate('/activate',{pairId:id});
      }else if(b.hasAttribute('data-sr-consent')){
        const allow=b.dataset.allow==='1';
        if(!confirm(allow
          ?'Konfirmasi kepemilikan Spark lama ini?'
          :'Tarik persetujuan pemulihan?'))return;
        void mutate('/consent',{
          ...payload,allow
        });
      }else if(b.hasAttribute('data-sr-approve')){
        if(!canReview||
           !item.eligible||
           !item.aConsent||
           !item.bConsent)return;
        if(!confirm(
          'Bukti historis dan kedua persetujuan sudah diperiksa?'
        ))return;
        void mutate('/approve',payload);
      }else if(b.hasAttribute('data-sr-revoke')){
        if(!confirm('Cabut pemulihan pasangan ini?'))return;
        void mutate('/revoke',payload);
      }
    });
    root.addEventListener('submit',e=>{
      const form=e.target.closest('[data-sr-nominate]');
      if(!form)return;
      e.preventDefault();
      if(busy||!canReview||!form.reportValidity())return;
      const data=new FormData(form);
      void mutate('/nominate',{
        pairId:Number(data.get('pairId')),
        aId:String(data.get('aId')).trim(),
        bId:String(data.get('bId')).trim(),
        evidenceRef:String(
          data.get('evidenceRef')
        ).trim()
      });
    });
    const watcher=setInterval(()=>{
      if(!alive()){
        clearInterval(watcher);
        close();
      }
    },1000);
    void load();
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-open-spark-recovery]')){
      return;
    }
    e.preventDefault();
    C.shut();
    open();
  });
  window.PunkSparkRecovery={open};
})();
