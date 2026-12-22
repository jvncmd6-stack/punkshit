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

  async function open(initial='all'){
    if(overlay&&!overlay.isConnected)overlay=null;
    if(overlay){
      if(String(C.S.user?.id||'')===overlay.dataset.mbOwner)return;
      overlay.remove();overlay=null;
    }

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    const before=document.activeElement;
    root.className='ps-p-shell mb-shell';
    root.dataset.mbOwner=uid;
    root.style.zIndex='100080';

    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Trace privat');

    root.innerHTML=`
      <div class="mb-wrap">
        <header class="mb-header">
          <h2>Trace</h2>
          <button data-mb-close aria-label="Tutup">✕</button>
        </header>
        <main data-mb-main></main>
        <p data-mb-status role="status"></p>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const main=$('[data-mb-main]');

    let data=null,busy=false,detail=null,view=initial==='event'?'event':'main';
    let eventRows=[],eventDetail=null,eventBusy=false,revision=0,observer;

    const filter={
      kind:'all',
      favorite:false,
      peer:'',
      q:''
    };

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function close(restore=true){
      revision++;
      observer?.disconnect();
      main.replaceChildren?.();
      eventRows=[];eventDetail=null;
      root.remove();
      if(overlay===root)overlay=null;
      if(restore&&uid===String(C.S.user?.id||'')&&before?.isConnected)before.focus?.({preventScroll:true});
    }
    if(typeof MutationObserver!=='undefined'&&document.body){
      observer=new MutationObserver(()=>{
        if(!alive()){observer.disconnect();if(root.isConnected)close(false)}
      });
      observer.observe(document.body,{childList:true,subtree:true});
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

    const tabs=()=>`<nav class="mb-filters mb-tabs58" aria-label="Kategori Trace">${[
      ['all','Semua surat & hadiah'],
      ['letter','Surat'],
      ['gift','Hadiah'],
      ['favorite','Favorit'],
      ['event','Event · Titipan']
    ].map(([id,label])=>{
      const active=view==='event'?id==='event':id==='favorite'?filter.favorite:filter.kind===id&&!filter.favorite;
      return `<button data-mb-filter="${id}" data-active="${active}" aria-pressed="${active}">${label}</button>`;
    }).join('')}</nav>`;
    const goodId=id=>Number.isSafeInteger(id)&&id>0;
    const eventLabel=kind=>({kado:'Kado simbolis',surat:'Surat',foto:'Polaroid'})[kind]||'Polaroid';
    const moments=()=>`<div class="mb-event-head58"><small>ARSIP EVENT · PRIVAT</small><h3>Titipan Snowman</h3><p>Bookmark privat dari papan lu. Isi titipan baru dimuat saat dibuka.</p></div>`;
    const eventDate=(value,prefix='')=>Number.isFinite(value)&&!Number.isNaN(new Date(value).getTime())?prefix+date(value):'';
    function paintEvents(mode='ready'){
      eventDetail=null;
      main.innerHTML=tabs()+moments()+ (mode==='loading'
        ?'<p class="mb-empty">Memuat momen event…</p>'
        :mode==='error'?'<section class="mb-empty"><p>Momen event belum bisa dimuat.</p><button data-mb-event-refresh>Coba lagi</button></section>'
        :eventRows.length?`<div class="mb-event-list58">${eventRows.map(item=>`
          <button type="button" data-mb-event-id="${item.id}" class="mb-event-card58">
            <span class="mb-polaroid58" aria-hidden="true">◇</span>
            <span><strong>${esc(eventLabel(item.kind)+' · '+(item.name||'Snowman'))}</strong>
            <small>${esc(eventDate(item.at))}</small></span>
            <span aria-hidden="true">›</span>
          </button>`).join('')}</div>`
        :'<section class="mb-empty"><p>Belum ada titipan di Trace.</p><small>Buka titipan di papan Snowman dan pilih Simpan ke Trace.</small><button data-mb-source="snowman">Buka papan Snowman</button></section>');
    }

    function invalidAccount(){
      close(false);
      return false;
    }

    async function loadEvents(){
      const version=++revision;
      view='event';eventRows=[];
      paintEvents('loading');
      try{
        const result=await API.get(base+'/events');
        if(!alive()){if(root.isConnected)invalidAccount();return}
        if(version!==revision||view!=='event')return;
        if(String(result?.owner)!==uid||!Array.isArray(result.items))throw Error('Respons momen belum siap.');
        eventRows=result.items.filter(item=>goodId(item?.id));
        paintEvents();
      }catch(err){
        if(!alive()){if(root.isConnected)invalidAccount();return}
        if(version!==revision||view!=='event')return;
        paintEvents('error');
        status('Momen privat belum bisa dimuat. Coba lagi.');
      }
    }

    async function openMoment(id){
      if(!goodId(id)||eventBusy)return;
      const version=++revision;eventBusy=true;
      status('Memuat titipan…');
      try{
        const res=await API.get(base+'/event?id='+encodeURIComponent(id));
        if(!alive()){if(root.isConnected)invalidAccount();return}
        if(version!==revision||view!=='event')return;
        if(String(res?.owner)!==uid||res.item?.id!==id)throw Error('Momen tidak tersedia.');
        eventDetail=res.item;
        main.innerHTML=`<div class="mb-detail-nav"><button data-mb-event-back>Kembali ke event</button><small>PREVIEW PRIVAT</small></div>
          <article class="mb-polaroid-detail58">${eventDetail.photo?'<figure data-mb-event-photo></figure>':''}<h3>${esc(eventLabel(eventDetail.kind)+' · '+(eventDetail.name||'Snowman'))}</h3>
          <small>${esc(eventDate(eventDetail.at))} ${esc(eventDate(eventDetail.savedAt,'· Disimpan '))}</small>
          ${eventDetail.body?`<p>${esc(eventDetail.body)}</p>`:''}</article>
          <button type="button" data-mb-event-remove>Hapus bookmark dari Trace</button>
          <small class="mb-event-note58">Titipan asli tetap di papan Snowman.</small>`;
        const photo=String(eventDetail.photo||''),frame=$('[data-mb-event-photo]');
        if(frame&&photo.length<=12000000&&/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)){
          const img=document.createElement('img');
          img.alt='Polaroid Snowman';img.decoding='async';
          img.onerror=()=>{if(alive()&&revision===version)frame.textContent='Foto tidak bisa ditampilkan. Kembali lalu coba buka lagi.'};
          frame.append(img);img.src=photo;
        }else if(frame)frame.textContent='Foto tidak tersedia untuk ditampilkan.';
        status('');
        $('[data-mb-event-back]')?.focus?.({preventScroll:true});
      }catch(err){
        if(!alive()){if(root.isConnected)invalidAccount();return}
        if(version===revision&&view==='event')status('Titipan ini belum bisa dibuka. Muat ulang daftar dan coba lagi.');
      }finally{eventBusy=false}
    }

    async function removeMoment(){
      const id=eventDetail?.id;
      if(!goodId(id)||eventBusy)return;
      const version=revision;eventBusy=true;
      try{
        const text='Titipan asli tetap di papan Snowman.';
        const yes=window.ask49?await window.ask49('Hapus bookmark dari Trace?',text,'Hapus bookmark',true):window.confirm('Hapus bookmark dari Trace? '+text);
        if(!yes||!alive()||version!==revision||eventDetail?.id!==id)return;
        const result=await API.post(base+'/event-remove',{id});
        if(!alive()){if(root.isConnected)invalidAccount();return}
        if(version!==revision||view!=='event')return;
        if(String(result?.owner)!==uid||result.id!==id||result.saved!==false)throw Error('Bookmark belum dikonfirmasi.');
        eventRows=eventRows.filter(item=>item.id!==id);revision++;
        paintEvents();
        status('Bookmark dihapus. Titipan asli tetap di papan Snowman.');
      }catch(err){
        if(alive()&&version===revision)status('Bookmark belum bisa dihapus. Coba lagi.');
      }finally{eventBusy=false}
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

        ${tabs()}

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
          <button data-mb-source="letters">Surat</button>
          <button data-mb-source="gifts">Hadiah</button>
        </div>`;
    }

    async function load(more=false){
      const version=revision;
      const params=new URLSearchParams({
        kind:filter.kind,
        favorite:filter.favorite?'1':'0',
        q:filter.q,
        peer:filter.peer,
        offset:String(more?data.nextOffset:0)
      });

      const result=await API.get(base+'?'+params.toString());

      if(!alive()||view!=='main'||version!==revision)return;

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
      if(busy||!alive()||view!=='main')return;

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
         busy||!alive()||view!=='main')return;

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

      if(!alive()){if(root.isConnected)invalidAccount();return}
      if(b.dataset.mbFilter==='event'||b.hasAttribute('data-mb-event-refresh')){
        status('');
        if(!eventBusy&&(view!=='event'||b.hasAttribute('data-mb-event-refresh')))await loadEvents();
        return;
      }
      if(b.dataset.mbEventId){await openMoment(Number(b.dataset.mbEventId));return}
      if(b.hasAttribute('data-mb-event-back')){
        if(!eventBusy){revision++;paintEvents();status('')}
        return;
      }
      if(b.hasAttribute('data-mb-event-remove')){await removeMoment();return}
      if(b.dataset.mbSource==='snowman'){
        close();window.board50?.();return;
      }
      if(view==='event'){
        if(!b.dataset.mbFilter||eventBusy)return;
        view='main';revision++;eventDetail=null;
        main.textContent='Memuat kenangan…';
      }
      if(busy||!alive()||(!data&&!b.dataset.mbFilter))return;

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
      if(view==='event')await loadEvents();
      else await load();
    }catch(err){
      status(err.message);
    }
  }

  window.PunkMemoryBox={open};

  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-open-memory-box]');
    if(button)open(button.dataset.openMemoryBox==='event'?'event':'all');
  });
})();
