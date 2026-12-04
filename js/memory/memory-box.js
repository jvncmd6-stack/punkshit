(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;

  const base='/api/memory-box';

  let overlay=null;

  const heart=`<svg viewBox="0 0 24 24"
    width="19" height="19" fill="none"
    stroke="currentColor" stroke-width="1.5"
    aria-hidden="true">
    <path d="M20.8 5.5a5.5 5.5 0 0 0-7.8 0L12 6.6
      l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22
      l8.8-8.7a5.5 5.5 0 0 0 0-7.8Z"/>
  </svg>`;

  function date(timestamp,month=false){
    return new Intl.DateTimeFormat('id-ID',{
      timeZone:'Asia/Jakarta',
      ...(month
        ?{month:'long',year:'numeric'}
        :{day:'numeric',month:'short',year:'numeric'})
    }).format(new Date(timestamp));
  }

  function visual(item){
    if(item.kind==='letter'&&item.stationery){
      return window.PunkStationery.envelope(item.stationery);
    }

    if(item.item){
      return window.PunkGiftArt.visual(item.item);
    }

    return '';
  }

  async function open(){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell mb-shell';
    root.style.zIndex='100080';

    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Memory Box');

    root.innerHTML=`
      <div class="mb-wrap">
        <header class="mb-header">
          <h2>Memory Box</h2>
          <button data-mb-close aria-label="Tutup">✕</button>
        </header>
        <main data-mb-main></main>
        <p data-mb-status role="status"></p>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const main=$('[data-mb-main]');

    let data=null,busy=false,detail=null;

    const filter={
      kind:'all',
      favorite:false,
      peer:'',
      q:''
    };

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function close(){
      root.remove();
      if(overlay===root)overlay=null;
    }

    function status(text){
      if(alive())$('[data-mb-status]').textContent=text;
    }

    function card(item){
      return `<article class="mb-item">
        <button class="mb-object"
          data-mb-detail="${esc(item.id)}"
          data-kind="${esc(item.kind)}">
          ${visual(item)}
        </button>
        <button class="mb-favorite"
          data-mb-favorite="${esc(item.id)}"
          data-kind="${esc(item.kind)}"
          data-value="${item.favorite?'0':'1'}"
          aria-pressed="${item.favorite}"
          aria-label="Favorit">
          ${heart}
        </button>
        <button class="mb-item-copy"
          data-mb-detail="${esc(item.id)}"
          data-kind="${esc(item.kind)}">
          <small>${esc(date(item.createdAt))}</small>
          <strong>${esc(item.title)}</strong>
          <span>Dari ${esc(item.peer.name)}</span>
        </button>
      </article>`;
    }

    function paint(){
      detail=null;

      const groups=new Map();

      for(const item of data.items){
        const label=date(item.createdAt,true);

        if(!groups.has(label))groups.set(label,[]);
        groups.get(label).push(item);
      }

      main.innerHTML=`
        <div class="mb-intro">
          <p>Hal-hal kecil yang layak dikenang.</p>
          <span>${data.stats.letters} surat · ${data.stats.gifts} hadiah</span>
        </div>

        <form data-mb-search class="mb-search">
          <input name="q" maxlength="80" type="search"
            placeholder="Cari kenangan..."
            aria-label="Cari kenangan"
            value="${esc(filter.q)}">
          <button type="submit">Cari</button>
        </form>

        <div class="mb-filters">
          ${[
            ['all','Semua'],
            ['letter','Surat'],
            ['gift','Hadiah'],
            ['favorite','Favorit']
          ].map(([id,name])=>`
            <button data-mb-filter="${id}"
              data-active="${id==='favorite'
                ?filter.favorite
                :filter.kind===id&&!filter.favorite}">
              ${name}
            </button>`).join('')}
        </div>

        <select data-mb-peer aria-label="Filter pengirim">
          <option value="">Semua member</option>
          ${data.people.map(p=>`
            <option value="${esc(p.id)}"
              ${p.id===filter.peer?'selected':''}>
              ${esc(p.name)}
            </option>`).join('')}
        </select>

        ${[...groups].map(([month,items])=>`
          <section class="mb-month">
            <h3>${esc(month)}</h3>
            <div class="mb-grid">
              ${items.map(card).join('')}
            </div>
          </section>`).join('')||
          '<p class="mb-empty">Belum ada kenangan di sini. Surat dan hadiah yang sudah dibuka akan muncul otomatis.</p>'}

        ${data.nextOffset!==null?`
          <button class="mb-more" data-mb-more>
            Muat kenangan lainnya
          </button>
        `:''}

        <div class="mb-footnote">
          <button data-mb-source="letters">Post Office</button>
          <button data-mb-source="gifts">Gift Studio</button>
        </div>`;
    }

    async function load(more=false){
      const params=new URLSearchParams({
        kind:filter.kind,
        favorite:filter.favorite?'1':'0',
        q:filter.q,
        peer:filter.peer,
        offset:String(more?data.nextOffset:0)
      });

      const result=await API.get(base+'?'+params.toString());

      if(!alive())return;

      if(more){
        result.items=[...new Map(
          [...data.items,...result.items]
            .map(i=>[i.kind+':'+i.id,i])
        ).values()];
      }

      data=result;
      paint();
    }

    function read(item){
      detail=item;

      main.innerHTML=`
        <div class="mb-detail-nav">
          <button data-mb-back>Kembali</button>
          <button data-mb-favorite="${esc(item.id)}"
            data-kind="${esc(item.kind)}"
            data-value="${item.favorite?'0':'1'}"
            aria-pressed="${item.favorite}">
            ${heart}
            ${item.favorite?'Tersimpan':'Favorit'}
          </button>
        </div>

        ${item.kind==='letter'
          ?window.PunkStationery.page({
              ...item,subject:item.title,direction:'incoming'
            })
          :`<div class="mb-gift-detail">
              <div class="mb-display">${visual(item)}</div>
              <h2>${esc(item.title)}</h2>
              <p>Dari ${esc(item.peer.name)}</p>
              <small>${esc(date(item.createdAt))}</small>
              ${item.message?`
                <blockquote>${esc(item.message)}</blockquote>
              `:''}
            </div>`}`;
    }

    root.addEventListener('submit',async e=>{
      if(!e.target.matches('[data-mb-search]'))return;

      e.preventDefault();
      if(busy||!alive())return;

      busy=true;

      try{
        filter.q=String(
          new FormData(e.target).get('q')||''
        );

        await load();
      }catch(err){
        status(err.message);
      }finally{busy=false;}
    });

    root.addEventListener('change',async e=>{
      if(!e.target.matches('[data-mb-peer]')||
         busy||!alive())return;

      busy=true;

      try{
        filter.peer=e.target.value;
        await load();
      }catch(err){
        status(err.message);
      }finally{busy=false;}
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b)return;

      if(b.hasAttribute('data-mb-close')){
        close();
        return;
      }

      if(busy||!alive()||!data)return;

      busy=true;
      status('');

      try{
        if(b.dataset.mbFilter){
          filter.favorite=b.dataset.mbFilter==='favorite';
          filter.kind=filter.favorite?'all':b.dataset.mbFilter;

          await load();

        }else if(b.dataset.mbDetail){
          const item=await API.get(
            base+'/'+b.dataset.kind+'/'+
            encodeURIComponent(b.dataset.mbDetail)
          );

          if(alive())read(item);

        }else if(b.dataset.mbFavorite){
          const value=b.dataset.value==='1';

          await API.post(base+'/favorite',{
            kind:b.dataset.kind,
            id:b.dataset.mbFavorite,
            favorite:value
          });

          if(!alive())return;

          if(detail){
            detail.favorite=value;
            read(detail);
          }else{
            await load();
          }

        }else if(b.hasAttribute('data-mb-back')){
          await load();

        }else if(b.hasAttribute('data-mb-more')){
          await load(true);

        }else if(b.dataset.mbSource){
          close();

          if(b.dataset.mbSource==='letters'){
            window.PunkPostOffice?.open();
          }else{
            window.PunkGiftStudio?.open();
          }
        }
      }catch(err){
        status(err.message||'Permintaan gagal.');
      }finally{busy=false;}
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      main.textContent='Membuka koleksi...';
      await load();
    }catch(err){
      status(err.message);
    }
  }

  window.PunkMemoryBox={open};

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-memory-box]')){
      open();
    }
  });
})();
