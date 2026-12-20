(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const Cards=window.PunkShowcaseCards;
  const esc=C.esc;
  const base='/api/showcase';

  let overlay=null;

  async function open(initial='latest',author=''){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell showcase-shell';
    root.style.zIndex='100120';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Showcase');

    overlay=root;

    root.innerHTML=`
      <div class="sw-wrap">
        <header class="sw-header">
          <h2>Galeri karya</h2>
          <button data-sw-close aria-label="Tutup">✕</button>
        </header>

        <button class="sw-primary" data-sw-publish>
          Publish artwork
        </button>

        <nav class="sw-tabs" data-sw-tabs></nav>

        <select data-sw-category aria-label="Kategori">
          <option value="all">Semua karya</option>
          ${[
            'editorial','moodboard','fashion',
            'room','photobooth','art','other'
          ].map(c=>`<option value="${c}">${c}</option>`).join('')}
        </select>

        <main data-sw-body></main>

        <button class="sw-secondary" data-sw-more hidden>
          Muat lainnya
        </button>

        <p data-sw-status role="status"></p>
      </div>`;

    document.body.appendChild(root);

    const $=s=>root.querySelector(s);

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    const loader=window.PunkShowcaseImages.mount(root,alive);

    let mode=initial,offset=0,staff=false;
    let category='all',busy=false;
    let items=[];

    function status(v){
      if(alive())$('[data-sw-status]').textContent=v;
    }

    function close(){
      loader.close();
      root.remove();

      if(overlay===root)overlay=null;
    }

    function tabs(){
      const all=[
        ['latest','Latest'],
        ['featured','Spotlight'],
        ['friends','Friends'],
        ['mine','My Works']
      ];

      if(mode==='portfolio'){
        all.push(['portfolio','Portfolio']);
      }

      if(staff)all.push(['moderation','Review']);

      $('[data-sw-tabs]').innerHTML=all.map(([id,name])=>`
        <button data-sw-tab="${id}"
          data-active="${mode===id}">${name}</button>
      `).join('');
    }

    async function load(append=false){
      if(!append)offset=0;

      if(mode==='moderation'){
        const result=await API.get(base+'/moderation');

        if(!alive())return;

        items=result.items;

        $('[data-sw-body]').innerHTML=`
          <h3 class="sw-section-title">Pending review</h3>
          <div class="sw-grid">
            ${items.map(i=>Cards.card(i,mode,uid,staff)).join('')||
              '<p class="sw-note">Tidak ada antrean.</p>'}
          </div>

          <h3 class="sw-section-title">Reports</h3>

          ${Cards.reports(result.reports)||
            '<p class="sw-note">Tidak ada laporan.</p>'}`;

        $('[data-sw-more]').hidden=true;

      }else{
        const params=new URLSearchParams({
          mode,category,offset:String(offset),author
        });

        const result=await API.get(base+'?'+params);

        if(!alive())return;

        staff=result.staff;

        items=append
          ?[...items,...result.items]
          :result.items;

        const html=result.items.map(
          i=>Cards.card(i,mode,uid,staff)
        ).join('');

        if(append){
          $('[data-sw-grid]').insertAdjacentHTML(
            'beforeend',html
          );
        }else{
          $('[data-sw-body]').innerHTML=`
            <div class="sw-grid" data-sw-grid>
              ${html||'<p class="sw-note">Belum ada karya.</p>'}
            </div>`;
        }

        $('[data-sw-more]').hidden=!result.more;
      }

      $('[data-sw-category]').hidden=mode==='moderation';

      tabs();
      loader.refresh();
    }

    async function share(id){
      const result=await API.get(
        base+'/image/'+encodeURIComponent(id)
      );

      if(!alive())return;

      const bytes=Uint8Array.from(
        atob(result.data),c=>c.charCodeAt(0)
      );

      const file=new File(
        [bytes],'punkshit-artwork.webp',
        {type:'image/webp'}
      );

      if(navigator.share&&navigator.canShare?.({
        files:[file]
      })){
        try{
          await navigator.share({files:[file]});
          return;
        }catch(err){
          if(err.name==='AbortError')return;
        }
      }

      const url=URL.createObjectURL(file);
      const a=document.createElement('a');

      a.href=url;
      a.download=file.name;

      document.body.appendChild(a);
      a.click();
      a.remove();

      setTimeout(()=>URL.revokeObjectURL(url),30000);

      status('File siap disimpan dan dibagikan.');
    }

    root.addEventListener('change',async e=>{
      if(!e.target.matches('[data-sw-category]')||
         busy||!alive())return;

      busy=true;

      try{
        category=e.target.value;
        await load();
      }catch(err){
        status(err.message);
      }finally{busy=false;}
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-sw-close')){
        close();
        return;
      }

      if(!alive()||busy)return;

      busy=true;
      status('');

      try{
        if(b.hasAttribute('data-sw-publish')){
          close();
          window.PunkShowcasePublish.open();

        }else if(b.dataset.swTab){
          mode=b.dataset.swTab;
          await load();

        }else if(b.dataset.swPortfolio){
          author=b.dataset.swPortfolio;
          mode='portfolio';
          category='all';
          $('[data-sw-category]').value='all';
          await load();

        }else if(b.hasAttribute('data-sw-more')){
          offset=items.length;
          await load(true);

        }else if(b.dataset.swLike){
          await API.post(base+'/like',{
            id:b.dataset.swLike,
            value:b.dataset.value==='1'
          });

          await load();

        }else if(b.dataset.swShare){
          await share(b.dataset.swShare);

        }else if(b.dataset.swWithdraw){
          if(!confirm('Tarik karya dan hapus gambar dari galeri?')){
            return;
          }

          await API.post(base+'/withdraw',{
            id:b.dataset.swWithdraw
          });

          await load();

        }else if(b.dataset.swReport){
          const reason=prompt(
            'Alasan: spam, harassment, privacy, other',
            'privacy'
          );

          if(reason===null)return;

          if(!['spam','harassment','privacy','other']
            .includes(reason)){
            throw new Error('Alasan tidak valid.');
          }

          const detail=prompt('Catatan tambahan:','');

          if(detail===null)return;

          await API.post(base+'/report',{
            id:b.dataset.swReport,
            reason,detail
          });

          status('Laporan diterima.');

        }else if(b.dataset.swReview){
          const action=b.dataset.swReview;
          let note='';

          if(action==='reject'){
            note=prompt('Alasan penolakan:','');

            if(note===null)return;
          }

          await API.post(base+'/review',{
            id:b.dataset.id,
            action,
            value:b.dataset.value==='1',
            note
          });

          await load();

        }else if(b.dataset.swResolve){
          if(!confirm('Proses laporan ini?'))return;

          await API.post(base+'/resolve-report',{
            id:Number(b.dataset.id),
            action:b.dataset.swResolve
          });

          await load();

        }else if(b.dataset.swInspect){
          const img=document.createElement('img');

          img.dataset.swImage=b.dataset.swInspect;
          img.className='sw-report-image';
          img.alt='Karya yang dilaporkan';

          b.replaceWith(img);
          loader.refresh();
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
      $('[data-sw-body]').textContent='Memuat karya...';
      await load();
    }catch(err){
      status(err.message);
    }
  }

  window.PunkShowcase={open};

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-showcase]');

    if(!b)return;

    C.shut();

    open(
      b.dataset.author?'portfolio':'latest',
      b.dataset.author||''
    );
  });
})();
