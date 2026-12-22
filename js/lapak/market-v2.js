(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const L=window.PunkLapak;
  const U=window.PunkMarketV2UI;

  if(!C||!L||!U)return;

  const S=C.S;
  const esc=C.esc;
  const previous=()=>window.PunkCoreFallback.getFallbackView('lapakwarga');

  document.addEventListener('click',async e=>{
    const box=e.target.closest('[data-copy-brief]')?.closest('.vbrief');
    if(!box)return;
    const field=box.querySelector('textarea'),status=box.querySelector('[role=status]');
    try{await navigator.clipboard.writeText(field.value);status.textContent='Brief disalin.'}
    catch{field.focus();field.select();status.textContent='Pilih Salin pada perangkatmu.'}
  });
  const base='/api/warga-market';

  let brief='';
  document.addEventListener('input',e=>{
    if(e.target.matches('.vbrief textarea'))brief=e.target.value;
  });
  let data=null;
  let saved=new Set();
  let products=new Map();
  let page='explore';
  let selectedStore='';
  let query='';
  let category='all';
  let owner='';
  let request=0;
  let busy=false;
  let loadedAt=0;

  function root(){
    return document.querySelector('[data-market-v2]');
  }

  function body(){
    return root()?.querySelector('[data-mv-content]');
  }

  function notice(message){
    C.notify('Lapak Warga','Marketplace',message);
  }

  function remember(items){
    for(const item of items||[]){
      products.set(String(item.id),item);
    }
  }

  function identity(){
    const id=String(S.user?.id||'');

    if(owner===id)return;

    owner=id;
    brief='';
    request++;
    data=null;
    products.clear();
    saved.clear();
    page='explore';
    selectedStore='';
    query='';
    category='all';
    loadedAt=0;
    busy=false;
  }

  function button(label,action,value=''){
    return `<button type="button"
      class="mv-button"
      data-mv="${action}" data-value="${esc(value)}">
      ${esc(label)}
    </button>`;
  }

  function nav(){
    return `<nav class="mv-nav" aria-label="Menu Karya Warga">
      ${[
        ['explore','Jelajah'],
        ['saved','Disimpan'],
        ['orders','Pesanan'],
        ['mine','Toko saya']
      ].map(([id,label])=>`
        <button type="button"
          data-mv-page="${id}"
          aria-current="${
            page===id ||
            (id==='explore'&&page==='store')
              ?'page':'false'}">
          <span>${label}</span>
        </button>
      `).join('')}
    </nav>`;
  }

  function updateNav(){
    const n=root()?.querySelector('[data-mv-nav]');
    if(n)n.innerHTML=nav();
  }

  const V=window.PunkMarketV2Views;
  const heading=V.heading;
  const section=V.section;

  function explore(){
    return V.explore({
      data,query,category,saved
    });
  }

  async function discover(force=false){
    if(data&&!force&&Date.now()-loadedAt<30000)return;

    const account=owner;
    const result=await API.get(base+'/discover');

    if(account!==owner)return;

    data=result;
    saved=new Set(result.saved.map(String));
    remember(result.items);
    loadedAt=Date.now();
  }

  async function load(next=page,value=''){
    identity();

    const token=++request;
    const account=owner;

    if(page!==next ||
       (next==='store'&&value&&value!==selectedStore)){
      const sc=document.getElementById('sc');
      if(sc)sc.scrollTop=0;
    }

    page=next;
    const tools=root()?.querySelector('[data-brief-tools]');
    if(tools)tools.hidden=page!=='explore';

    if(next==='store')selectedStore=value||selectedStore;

    updateNav();

    if(!body())return;

    body().innerHTML=`
      <div class="mv-loading">
        <i></i><i></i><i></i>
      </div>`;

    try{
      let html='';

      if(next==='explore'||next==='all-stores'){
        await discover();

        html=next==='explore'?explore():`
          ${heading('Semua toko')}
          ${button('Kembali','explore')}
          <div class="mv-store-grid">
            ${data.stores.map(s=>U.store(s)).join('')}
          </div>`;

      }else if(next==='store'){
        const result=await API.get(
          base+'/stores/'+encodeURIComponent(selectedStore)
        );

        if(token!==request||account!==owner)return;

        remember(result.items);

        const store=result.store;
        const colors=U.themes[store.theme]||U.themes.street;

        html=`
          ${button('Kembali','explore')}

          <div class="sa-public-store">
            ${window.PunkStoreAppearance.background(store)}
            ${window.PunkStoreAppearance.storefront(store)}

            ${window.PunkStoreAppearance.featured(
              store,result.items
            ).length?section(
              'Produk unggulan',
              U.grid(
                window.PunkStoreAppearance.featured(
                  store,result.items
                ),saved
              )
            ):''}

            ${section(
              'Koleksi produk',
              U.grid(
                result.items.filter(i=>
                  !window.PunkStoreAppearance.featured(
                    store,result.items
                  ).some(f=>String(f.id)===String(i.id))
                ),saved
              )
            )}

            ${window.PunkStoreAppearance.notes(store)}
          </div>`;

      }else if(next==='saved'){
        const result=await API.get(base+'/wishlist');

        if(token!==request||account!==owner)return;

        remember(result.items);
        saved=new Set(result.items.map(i=>String(i.id)));

        html=heading('Disimpan')+
          U.grid(result.items,saved);

      }else if(next==='mine'){
        const result=await API.get(base+'/me');

        if(token!==request||account!==owner)return;

        const store=result.store||{};
        remember(result.items);

        html=`
          ${heading('Kelola toko')}

          <div class="mv-stats">
            <div>
              <small>Total pesanan</small>
              <strong>${U.price(result.stats.orders)}</strong>
            </div>
            <div>
              <small>Pendapatan bersih</small>
              <strong>${U.price(result.stats.net)}
                <small>PSC</small>
              </strong>
            </div>
          </div>

          ${window.PunkStoreAppearance.storefront(store)}

          <button class="mv-button"
            type="button" data-open-store-customizer>
            Edit tampilan toko
          </button>

          <form class="mv-form" data-mv-store-form>
            <h3>Identitas toko</h3>

            <label>Nama toko
              <input name="name" required minlength="3"
                maxlength="40" value="${esc(store.name)}">
            </label>

            <label>Deskripsi toko
              <textarea name="bio" maxlength="160">${
                esc(store.bio)}</textarea>
            </label>

            <label>Tema toko
              <select name="theme">
                ${result.themes.map(t=>`
                  <option value="${esc(t)}"
                    ${t===store.theme?'selected':''}>
                    ${esc(t)}
                  </option>
                `).join('')}
              </select>
            </label>

            <button class="mv-button primary" type="submit">
              Simpan identitas
            </button>
          </form>

          <div class="mv-section-head">
            <h3>Produk saya</h3>
            ${button('Tambah produk','add-product')}
          </div>

          ${U.grid(result.items,saved)}

          ${button('Kelola produk','legacy')}`;

      }else if(next==='orders'){
        html=`
          ${heading('Pesanan')}

          <div class="mv-empty">
            ${U.icon('bag',32)}
            <strong>Order management</strong>
            <p>Lihat transaksi dan pesanan melalui
              panel transaksi yang sudah tersedia.</p>
            ${button('Lihat transaksi','legacy')}
          </div>`;
      }

      if(token===request && account===owner && body()){
        body().innerHTML=html;
      }

    }catch(e){
      if(token===request && body()){
        body().innerHTML=`
          <div class="mv-empty">
            <strong>Katalog belum tersedia</strong>
            <p>${esc(e.message)}</p>
            ${button('Coba lagi','retry')}
          </div>`;
      }
    }
  }

  C.Views.lapakwarga=function(){
    identity();

    if(page==='legacy'){
      return `<button type="button"
        class="mv-button" data-mv="return-market">
        Kembali ke Karya Warga
      </button>`+previous.apply(this,arguments);
    }

    setTimeout(()=>{
      if(S.curApp==='lapakwarga'&&root()){
        load(page,selectedStore);
      }
    },0);

    return `<div data-market-v2>
      <div data-mv-nav>${nav()}</div>
      ${L.recoveryButton63?.()||''}
      <div data-brief-tools class="kw64Links" role="group" aria-label="Galeri dan komisi">
        <span class="kw69Note">Hasil dari kreator</span><button type="button" data-open-commission>Komisi</button><details class="vbrief"><summary>Susun brief</summary>
        <p>Sepakati biaya, tenggat, revisi, dan hak pakai dengan kreator. Menyalin brief tidak mengirim pesan atau memotong PSC.</p>
        <button type="button" data-open-showcase>Galeri portofolio</button>
        <textarea rows="6" maxlength="1500" aria-label="Brief karya">${brief?esc(brief):`Karya yang dibutuhkan:
Ukuran, format, dan referensi:
Tenggat:
Anggaran PSC:
Revisi:
Izin penggunaan:`}</textarea>
        <button type="button" data-copy-brief>Salin brief</button>
        <p role="status"></p></details>
        </div>
      <div data-mv-content></div>
    </div>`;
  };

  document.addEventListener('click',async e=>{
    const b=e.target.closest(
      '[data-mv],[data-mv-page],[data-mv-store],'+
      '[data-mv-product],[data-mv-save],[data-mv-category]'
    );

    if(!b||busy||S.curApp!=='lapakwarga')return;

    const action=b.dataset.mv;

    if(b.dataset.mvPage)return load(b.dataset.mvPage);

    if(b.dataset.mvStore){
      return load('store',b.dataset.mvStore);
    }

    if(b.dataset.mvProduct){
      const item=products.get(b.dataset.mvProduct);

      if(!item)return;

      const account=owner;
      let existing=(S.market||[]).find(
        i=>String(i.id)===String(item.id)
      );

      if(!existing){
        busy=true;
        try{
          const latest=await API.get('/api/shop');

          if(account!==String(S.user?.id||'')
            ||S.curApp!=='lapakwarga')return;

          S.market=latest.items||[];
          S.marketOrders=latest.orders||[];

          existing=S.market.find(
            i=>String(i.id)===String(item.id)
          );
        }catch(err){
          notice(err.message||'Katalog belum tersedia.');
          return;
        }finally{
          busy=false;
        }
      }

      if(!existing){
        notice('Produk sudah tidak tersedia.');
        return;
      }

      if(!b.isConnected || account!==String(S.user?.id||'') || S.curApp!=='lapakwarga')return;
      b.focus({preventScroll:true});
      return L.openShopItemDetail(existing);
    }

    if(b.dataset.mvCategory){
      category=b.dataset.mvCategory;
      if(body())body().innerHTML=explore();
      return;
    }

    if(b.dataset.mvSave){
      const id=b.dataset.mvSave;
      const removing=saved.has(id);

      busy=true;
      b.disabled=true;

      try{
        const result=await API.post(base+'/wishlist',{
          itemId:id,
          action:removing?'remove':'add'
        });

        if(result.saved)saved.add(id);
        else saved.delete(id);

        notice(result.saved?'Disimpan.':'Dihapus dari wishlist.');
        await load(page,selectedStore);
      }catch(err){
        notice(err.message);
      }finally{
        busy=false;
        b.disabled=false;
      }

      return;
    }

    if(action==='add-product'){
      return L.openNewShopItemSheet();
    }

    if(action==='legacy'){
      page='legacy';
      request++;
      return C.refresh();
    }

    if(action==='return-market'){
      page='explore';
      loadedAt=0;
      return C.refresh();
    }

    if(action==='explore'){
      query='';
      category='all';
      return load('explore');
    }

    if(action==='all-stores')return load('all-stores');
    if(action==='retry')return load(page,selectedStore);
  });

  document.addEventListener(
    'punk-store-appearance-saved',()=>{
      loadedAt=0;
      data=null;
      if(S.curApp==='lapakwarga')load('mine');
    }
  );

  document.addEventListener('submit',async e=>{
    if(e.target.matches('[data-mv-search]')){
      e.preventDefault();

      query=String(new FormData(e.target).get('q')||'');
      category='all';

      if(body())body().innerHTML=explore();
      return;
    }

    if(!e.target.matches('[data-mv-store-form]'))return;

    e.preventDefault();
    if(busy)return;
    busy=true;

    const form=e.target;
    const submit=form.querySelector('[type="submit"]');
    submit.disabled=true;

    try{
      await API.post(base+'/profile',
        Object.fromEntries(new FormData(form))
      );

      loadedAt=0;
      await load('mine');
      notice('Identitas toko updated.');
    }catch(err){
      notice(err.message);
    }finally{
      busy=false;
      submit.disabled=false;
    }
  });
})();
