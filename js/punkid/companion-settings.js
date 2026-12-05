(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;
  const base='/api/spark-companion';

  let root=null;

  function open(){
    if(root?.isConnected)return;

    const owner=String(C.S.user?.id||'');
    if(!owner)return;

    const el=document.createElement('div');
    el.className='ps-p-shell lc-shell';

    el.setAttribute('role','dialog');
    el.setAttribute('aria-modal','true');
    el.setAttribute('aria-label','Spark Companion');

    el.innerHTML=`
      <div class="lc-wrap">
        <header class="ps-p-header lc-header">
          <h2>Spark Companion</h2>
          <button data-lc-close
            aria-label="Tutup">✕</button>
        </header>

        <p class="lc-description">
          Pilih api Spark asli untuk menemani avatar lu.
        </p>

        <main data-lc-body></main>
        <p data-lc-status role="status"></p>
      </div>`;

    document.body.append(el);
    root=el;

    const $=s=>el.querySelector(s);

    let state={items:[],selection:null};
    let busy=false;
    let generation=0;

    const alive=()=>el.isConnected&&
      owner===String(C.S.user?.id||'');

    function close(){
      generation++;
      el.remove();
      if(root===el)root=null;
    }

    function status(message){
      if(alive())$('[data-lc-status]').textContent=message;
    }

    function render(){
      if(!alive())return;

      const body=$('[data-lc-body]');

      if(!state.items.length){
        body.innerHTML=`
          <section class="lc-empty">
            <h3>Belum ada Spark yang dipulihkan</h3>
            <p>
              Selesaikan pemulihan pasangan lama
              untuk menggunakan companion asli.
            </p>
            <button data-lc-recovery class="lc-primary">
              Pemulihan Spark
            </button>
          </section>`;
        return;
      }

      body.innerHTML=state.items.map(item=>{
        const id=Number(item.pairId);

        const selected=state.selection?.pairId===id
          ?state.selection:null;

        const own=Boolean(item.publication?.mine);
        const peer=Boolean(item.publication?.partner);

        return `<article class="lc-card"
          data-lc-pair="${id}">

          <div class="lc-character" data-lc-art></div>

          <h3>${esc(item.petName||'Spark')}</h3>

          <p>${Number(item.streak)||0} hari streak</p>

          <small>
            Partner: ${esc(item.partner.name)}
          </small>

          <div class="lc-permission">
            <span>Izin publikasi lu</span>
            <button data-lc-consent="${id}"
              data-allow="${own?'0':'1'}">
              ${own?'Cabut izin':'Izinkan'}
            </button>
          </div>

          <div class="lc-permission">
            <span>Izin partner</span>
            <strong>${peer?'Diizinkan':'Belum'}</strong>
          </div>

          <label>Tampilkan kepada
            <select data-lc-visibility>
              <option value="private">Gua sendiri</option>
              <option value="members"
                ${own&&peer?'':'disabled'}
                ${selected?.visibility==='members'&&own&&peer
                  ?'selected':''}>
                Member Punkshit
              </option>
            </select>
          </label>

          <label>Posisi
            <select data-lc-position>
              <option value="left"
                ${selected?.position==='left'?'selected':''}>
                Kiri
              </option>
              <option value="right"
                ${selected?.position!=='left'?'selected':''}>
                Kanan
              </option>
            </select>
          </label>

          <button class="lc-primary" data-lc-save="${id}">
            ${selected?'Simpan pengaturan':'Pasang companion'}
          </button>

          ${selected?`
            <button class="lc-secondary" data-lc-remove>
              Lepas dari profil
            </button>`:''}
        </article>`;
      }).join('');

      for(const card of body.querySelectorAll(
        '[data-lc-pair]'
      )){
        const item=state.items.find(x=>
          Number(x.pairId)===Number(card.dataset.lcPair)
        );

        try{
          card.querySelector('[data-lc-art]').append(
            window.PunkCompanionArt.render(item)
          );
        }catch{}
      }
    }

    async function load(){
      const token=++generation;

      status('Memuat companion...');

      try{
        const data=await API.get(base);

        if(!alive()||token!==generation)return;

        state={
          items:Array.isArray(data.items)?data.items:[],
          selection:data.selection||null
        };

        render();
        status('');

      }catch(err){
        if(!alive()||token!==generation)return;

        status(err.message||'Companion belum tersedia.');

        $('[data-lc-body]').innerHTML=`
          <button data-lc-retry class="lc-primary">
            Coba lagi
          </button>`;
      }
    }

    async function mutate(path,payload){
      if(busy||!alive())return;

      busy=true;

      const controls=[...el.querySelectorAll(
        'button,select'
      )].filter(x=>
        !x.disabled&&!x.hasAttribute('data-lc-close')
      );

      controls.forEach(x=>x.disabled=true);

      status('Menyimpan...');

      try{
        await API.post(base+path,payload);

        if(!alive())return;

        window.PunkCompanionProfile?.refresh();

        await load();

      }catch(err){
        status(err.message||'Pengaturan gagal disimpan.');

      }finally{
        busy=false;

        if(alive()){
          controls.forEach(x=>{
            if(x.isConnected)x.disabled=false;
          });
        }
      }
    }

    el.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;

      if(b.hasAttribute('data-lc-close')){
        close();
        return;
      }

      if(busy||!alive())return;

      if(b.hasAttribute('data-lc-retry')){
        void load();

      }else if(b.hasAttribute('data-lc-recovery')){
        close();
        if(typeof window.PunkNavigation?.navigate==='function'){
          window.PunkNavigation.navigate(
            ()=>window.PunkSparkRecovery.open(),
            ()=>open()
          );
        }else{
          window.PunkSparkRecovery?.open();
        }

      }else if(b.hasAttribute('data-lc-consent')){
        const allow=b.dataset.allow==='1';

        if(!confirm(allow
          ?'Izinkan karakter, nama, penampilan, dan streak Spark ditampilkan pada profil partner?'
          :'Cabut izin penampilan publik Spark?'))return;

        void mutate('/consent',{
          pairId:Number(b.dataset.lcConsent),
          allow
        });

      }else if(b.hasAttribute('data-lc-save')){
        const card=b.closest('[data-lc-pair]');

        void mutate('/select',{
          pairId:Number(b.dataset.lcSave),
          visibility:card.querySelector(
            '[data-lc-visibility]'
          ).value,
          position:card.querySelector(
            '[data-lc-position]'
          ).value
        });

      }else if(b.hasAttribute('data-lc-remove')){
        void mutate('/select',{pairId:null});
      }
    };

    const watcher=setInterval(()=>{
      if(!alive()){
        clearInterval(watcher);
        close();
      }
    },1000);

    void load();
  }

  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-lp-companion-settings]')){
      return;
    }

    C.shut();
    open();
  });

  window.PunkCompanionSettings={open};
})();
