(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const A=window.PunkRakaRoomArt;
  const esc=C.esc;

  const base='/api/raka/living';

  let overlay=null;

  async function open(){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell raka-living';
    root.style.zIndex='100090';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Ruang Mas Raka');

    root.innerHTML=`
      <div class="rk-wrap">
        <header class="rk-header">
          <div>
            <small>PENGHUNI MARKAS</small>
            <h2>Mas Raka</h2>
          </div>
          <button data-rk-close aria-label="Tutup">✕</button>
        </header>

        <section class="rk-scene" data-rk-scene></section>

        <div class="rk-meta">
          <span data-rk-place></span>
          <span data-rk-mood></span>
        </div>

        <div class="rk-conversation" data-rk-conversation
          aria-live="polite" aria-label="Percakapan"></div>

        <details class="rk-topics">
          <summary>Topik obrolan</summary>
          <div class="rk-suggestions">
          <button data-rk-say="Lagi apa?">Lagi apa?</button>
          <button data-rk-say="Gua gabut">Lagi gabut</button>
          <button data-rk-say="Jokes dong">Bercanda</button>
          <button data-rk-say="Ngopi yuk">Ngopi</button>
          <button data-rk-say="Ada event apa?">Agenda</button>
          <button data-rk-say="Cek misi gua">Misi</button>
          <button data-rk-say="Ada surat baru?">Surat</button>
          <button data-rk-say="Ada hadiah baru?">Hadiah</button>
          <button data-rk-say="Ada undangan?">Undangan</button>
          <button data-rk-say="Siapa yang online?">Warga aktif</button>

        </div>
        </details>

        <form class="rk-compose" data-rk-form>
          <input maxlength="600" name="message"
            aria-label="Pesan untuk Mas Raka"
            disabled placeholder="Ngobrol sama Raka...">
          <button type="submit" disabled aria-label="Kirim">
            <svg width="20" height="20" viewBox="0 0 24 24"
              fill="none" stroke="currentColor"
              stroke-width="1.7">
              <path d="M22 2L9 15M22 2L15 22L9 15L2 9Z"/>
            </svg>
          </button>
        </form>

        <p data-rk-status role="status"></p>

        <details class="rk-privacy">
          <summary>Tentang Mas Raka</summary>
          <p>
            Mas Raka adalah karakter virtual dengan respons berbasis aturan.
            Konteks topik berlaku 15 menit.
            Isi pesan tidak disimpan oleh engine percakapan ini. Informasi akun diambil dari data terverifikasi saat diperlukan.
          </p>
          <button data-rk-reset>Reset percakapan</button>
        </details>
      </div>`;

    document.body.appendChild(root);
    overlay=root;

    const $=s=>root.querySelector(s);
    const chat=$('[data-rk-conversation]');
    const input=$('[name="message"]');

    let busy=false;
    let enabled=false;
    let timer=null;
    let lastSend=0;

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function close(){
      clearInterval(timer);
      root.remove();

      if(overlay===root)overlay=null;
    }

    function status(text){
      if(alive())$('[data-rk-status]').textContent=text;
    }

    function bubble(text,own=false){
      const div=document.createElement('div');

      div.className='rk-bubble'+(own?' own':'');
      div.textContent=text;

      chat.appendChild(div);

      while(chat.children.length>40){
        chat.firstElementChild.remove();
      }

      chat.scrollTop=chat.scrollHeight;
    }

    let renderedScene='';

    function life(state){
      if(!alive()||!state)return;

      const scene=String(state.scene||'lounge');
      const container=$('[data-rk-scene]');

      if(renderedScene!==scene||
         !container.querySelector('.rk-character')){
        container.innerHTML=A.render(scene);

        window.PunkRakaAvatar?.mount(
          container,scene
        );

        renderedScene=scene;
      }

      $('[data-rk-place]').textContent=
        state.place+' · '+state.routine;

      $('[data-rk-mood]').textContent=state.mood;
    }

    async function refresh(initial=false){
      const result=await API.get(base);

      if(!alive())return;

      enabled=result.enabled;

      life(result.life);

      input.disabled=!enabled;

      root.querySelectorAll('[data-rk-say], [type="submit"]')
        .forEach(b=>b.disabled=!enabled);

      if(initial){
        bubble(enabled
          ?result.life.dialogue
          :'Mas Raka sedang tidak aktif.');
      }
    }

    async function send(text){
      text=String(text||'').trim();

      if(!alive()||busy||!enabled||!text)return;

      if(Date.now()-lastSend<1800){
        status('Kirim satu-satu ya, cuy.');
        return;
      }

      busy=true;
      lastSend=Date.now();

      bubble(text,true);
      input.value='';
      input.disabled=true;
      $('[type="submit"]').disabled=true;
      status('Mas Raka sedang merespons...');

      try{
        const result=await API.post(base+'/chat',{text});

        if(!alive())return;

        life(result.life);
        bubble(result.text);

        const action=window.PunkRakaActions?.button(
          result.action
        );

        if(action){
          chat.appendChild(action);
          chat.scrollTop=chat.scrollHeight;
        }
        status('');

      }catch(err){
        status(err.message||'Pesan belum bisa diproses.');
        if(alive())input.value=text;
      }finally{
        busy=false;
        if(alive()){
          input.disabled=!enabled;
          $('[type="submit"]').disabled=!enabled;
        }
      }
    }

    root.addEventListener('submit',e=>{
      if(!e.target.matches('[data-rk-form]'))return;
      e.preventDefault();

      void send(input.value);
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b)return;

      if(b.hasAttribute('data-rk-close')){
        close();
        return;
      }

      if(!alive()||busy)return;

      if(b.dataset.rkAction){
        const id=b.dataset.rkAction;
        close();

        window.PunkNavigation.navigate(
          ()=>window.PunkRakaActions?.navigate(id),
          ()=>open()
        );

      }else if(b.dataset.rkSay){
        const topics=b.closest('details');
        if(topics)topics.open=false;
        await send(b.dataset.rkSay);

      }else if(b.hasAttribute('data-rk-reset')){
        if(!confirm('Bersihkan konteks percakapan ini?'))return;

        busy=true;

        try{
          await API.post(base+'/reset',{});

          if(!alive())return;

          chat.replaceChildren();
          status('Konteks berhasil dibersihkan.');

        }catch(err){
          status(err.message);

        }finally{busy=false;}
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      await refresh(true);
    }catch(err){
      status(err.message||'Ruang Mas Raka belum tersedia.');
    }

    if(!alive())return;

    timer=setInterval(()=>{
      if(!alive()){
        close();
        return;
      }

      if(!document.hidden&&!busy){
        void refresh().catch(()=>{});
      }
    },60000);
  }

  window.PunkRakaLiving={open};
})();
