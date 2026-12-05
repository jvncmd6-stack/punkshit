(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const base='/api/spark-recovery/automatic';

  let overlay=null;

  async function open(){
    if(overlay?.isConnected)return;

    const owner=String(C.S.user?.id||'');
    if(!owner)return;

    const root=document.createElement('div');

    root.className='ps-p-shell sr-shell';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');

    root.innerHTML=`
      <div class="sr-wrap">
        <header class="ps-p-header sr-header">
          <h2>Spark Buddies</h2>
          <button data-auto-close
            aria-label="Tutup">✕</button>
        </header>
        <main data-auto-content></main>
        <p data-auto-status role="status"></p>
      </div>`;

    document.body.append(root);
    overlay=root;

    const $=s=>root.querySelector(s);
    const alive=()=>root.isConnected&&
      owner===String(C.S.user?.id||'');

    let candidates=[],reviews=[];
    let busy=false;

    function close(){
      root.remove();
      if(overlay===root)overlay=null;
    }

    async function load(){
      if(!alive())return;

      $('[data-auto-status]').textContent='Memuat Spark...';

      try{
        const [pending,recovered]=await Promise.all([
          API.get(base),
          API.get('/api/spark-recovery')
        ]);

        if(!alive())return;

        candidates=pending.items||[];

        const active=recovered.activePairs||[];

        reviews=recovered.canReview
          ?(await API.get(base+'/review')).items||[]
          :[];

        if(!alive())return;

        $('[data-auto-content]').innerHTML=`
          <section class="sr-intro">
            <h3>Api lu, cerita lu.</h3>
            <p>Lanjutkan perjalanan bersama partner.</p>
          </section>

          ${active.map(p=>`
            <article class="sr-card">
              <div data-auto-art="${Number(p.pairId)}"></div>
              <h3>${C.esc(p.petName)}</h3>
              <p>${C.esc(p.partner.name)}</p>
              <div class="sr-restored-stats">
                <span><b>${Number(p.streak)}</b>Hari</span>
                <span><b>${Number(p.xp)}</b>XP</span>
              </div>
            </article>
          `).join('')}

          ${candidates.map(p=>`
            <article class="sr-card">
              <h3>${C.esc(p.partner.name)}</h3>

              <p class="sr-note">
                Api lama lu masih tersimpan.
              </p>

              <p class="sr-note">
                ${p.mine
                  ?'Lu sudah memberikan konfirmasi.'
                  :'Kenali partner lu? Tekan Pulihkan Spark.'}
                ${p.partnerReady
                  ?'Partner sudah konfirmasi.'
                  :'Menunggu partner.'}
              </p>

              <button class="sr-primary"
                data-auto-confirm="${Number(p.pairId)}">
                ${p.mine
                  ?'Tarik konfirmasi'
                  :'Pulihkan Spark'}
              </button>
            </article>
          `).join('')}

          ${!active.length&&!candidates.length?`
            <p class="sr-empty">
              Belum ada Spark yang tersedia.
            </p>`:''}

          <button class="sr-primary" data-auto-settings>
            Atur Companion
          </button>

          ${recovered.canReview?`
            <details class="sr-form-box">
              <summary>Kelola pemulihan lama</summary>

              <p class="sr-note">
                ${reviews.length} pasangan dalam antrean.
              </p>

              ${reviews.map(p=>`
                <article class="sr-card">
                  <h3>${C.esc(p.aName)} &amp; ${C.esc(p.bName)}</h3>

                  <p class="sr-note">
                    ${C.esc(p.aUsername)} · ${C.esc(p.bUsername)}
                  </p>

                  <p>
                    ${(Number(p.aConsent)+Number(p.bConsent))}
                    dari 2 konfirmasi
                  </p>

                  <button class="sr-primary"
                    data-auto-finalize="${Number(p.pairId)}"
                    ${p.eligible&&p.aConsent&&p.bConsent
                      ?'':'disabled'}>
                    Pulihkan Spark
                  </button>
                </article>
              `).join('')}

              <button class="sr-danger" data-auto-review>
                Peninjauan manual
              </button>
            </details>`:''}`;

        for(const p of active){
          try{
            const host=root.querySelector(
              '[data-auto-art="'+Number(p.pairId)+'"]'
            );

            host.className='lc-character';

            host.append(
              window.PunkCompanionArt.render(p)
            );
          }catch{}
        }

        $('[data-auto-status]').textContent='';

      }catch(err){
        if(!alive())return;

        $('[data-auto-status]').textContent=
          err.message||'Spark belum tersedia.';
      }
    }

    root.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b)return;

      if(b.hasAttribute('data-auto-close')){
        close();
        return;
      }

      if(busy||!alive())return;

      if(b.hasAttribute('data-auto-review')){
        close();
        window.PunkSparkRecovery?.open();
        return;
      }

      if(b.hasAttribute('data-auto-settings')){
        close();
        window.PunkCompanionSettings?.open();
        return;
      }

      if(b.hasAttribute('data-auto-finalize')){
        const review=reviews.find(p=>
          p.pairId===Number(b.dataset.autoFinalize)
        );

        if(!review||!review.eligible||
           !review.aConsent||!review.bConsent)return;

        const evidence=prompt(
          'Masukkan referensi bukti historis yang telah diperiksa.'
        );

        if(!evidence||evidence.trim().length<8)return;

        if(!confirm(
          'Kepemilikan historis sudah diperiksa dan kedua partner telah setuju?'
        ))return;

        busy=true;
        b.disabled=true;

        try{
          await API.post(base+'/finalize',{
            pairId:review.pairId,
            revision:review.revision,
            evidenceRef:evidence.trim(),
            verified:true
          });

          await load();

        }catch(err){
          if(alive()){
            $('[data-auto-status]').textContent=err.message;
          }
        }finally{
          busy=false;
          b.disabled=false;
        }

        return;
      }

      const p=candidates.find(x=>
        x.pairId===Number(b.dataset.autoConfirm)
      );

      if(!p)return;

      busy=true;
      b.disabled=true;

      try{
        await API.post(base+'/confirm',{
          pairId:p.pairId,
          revision:p.revision,
          allow:!p.mine
        });

        await load();

      }catch(err){
        if(alive()){
          $('[data-auto-status]').textContent=err.message;
        }
      }finally{
        busy=false;
        b.disabled=false;
      }
    };

    const watcher=setInterval(()=>{
      if(!alive()){
        clearInterval(watcher);
        close();
      }
    },1000);

    await load();
  }

  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-open-spark-buddies]')){
      return;
    }

    e.preventDefault();
    open();
  });

  window.PunkSparkBuddies={open};
})();
