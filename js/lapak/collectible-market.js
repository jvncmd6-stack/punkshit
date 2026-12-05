(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const P=window.PunkPersonalization;

  if(!C||!API||!P||!window.PunkCollectibleMarketViews)return;

  const esc=C.esc;
  const base='/api/warga-market/collectibles';

  const tabs=[
    ['market','Belanja'],
    ['inventory','Koleksi gua'],
    ['mine','Etalase'],
    ['history','Riwayat']
  ];

  let panel=null;
  let state=null;
  let profile=null;
  let account='';
  let mode='market';
  let busy=false;
  let generation=0;
  let query='';

  const uid=()=>String(C.S.user?.id||'');

  function current(token){
    return token===generation&&
      panel?.isConnected&&account===uid();
  }

  function button(label,action,id='',disabled=false){
    return `<button type="button"
      data-rs="${esc(action)}"
      data-id="${esc(id)}"
      ${disabled?'disabled':''}>
      ${esc(label)}
    </button>`;
  }

  const {art,content}=window.PunkCollectibleMarketViews({
    P,esc,button,
    get profile(){return profile;},
    get query(){return query;},
    get state(){return state;},
    get mode(){return mode;},
    get account(){return account;}
  });

  function render(){
    if(!panel?.isConnected)return;

    panel.innerHTML=`<div class="rs-wrap">
      <header class="ps-p-head rs-head">
        <div>
          <small>PUNKSHIT COLLECTION</small>
          <h2>Resale Market</h2>
        </div>
        ${button('Tutup','close')}
      </header>

      <div class="rs-wallet">
        <span>Saldo lu</span>
        <strong>${state?.balance??'—'} PSC</strong>
        ${button('Muat ulang','refresh')}
      </div>

      <nav class="rs-tabs" aria-label="Resale">
        ${tabs.map(([key,label])=>`
          <button type="button"
            data-rs="tab"
            data-id="${key}"
            aria-pressed="${mode===key}">
            ${esc(label)}
          </button>`).join('')}
      </nav>

      <form data-rs-search class="rs-search">
        <input type="search"
          maxlength="50" name="q"
          value="${esc(query)}"
          placeholder="Cari koleksi..."
          aria-label="Cari koleksi">
        <button type="submit">Cari</button>
      </form>

      <p class="rs-hint">${
        mode==='inventory'
          ?'Lepas item dari profil, outfit, ruangan dan preset sebelum dijual.'
          :mode==='mine'
            ?'Maksimal 8 listing aktif. Biaya penjualan 5%.'
            :mode==='history'
              ?'Riwayat 50 transaksi terakhir.'
              :'Koleksi asli dari inventory member.'
      }</p>

      <p data-rs-status role="status"></p>

      <div class="rs-grid">
        ${content()}
      </div>

      ${mode==='inventory'
        ?button('Buka Studio Collection','official')
        :''}
    </div>`;
  }

  function status(message){
    const el=panel?.querySelector('[data-rs-status]');
    if(el)el.textContent=message;
  }

  async function refresh(token){
    const [data,p]=await Promise.all([
      API.get(base),
      API.get('/api/personalization/me')
    ]);

    if(!current(token))return false;

    state=data;
    profile=p;

    if(Number.isFinite(data.balance)){
      C.S.user.psc=data.balance;

      const wallet=document.getElementById('wp');
      if(wallet){
        wallet.textContent=
          data.balance.toLocaleString('id-ID');
      }
    }

    render();

    return true;
  }

  function close(){
    generation++;
    panel?.remove();
    panel=null;
    state=null;
    profile=null;
    busy=false;
  }

  function sellForm(item){
    const body=panel.querySelector('.rs-grid');

    body.innerHTML=`<form data-rs-list
      data-id="${esc(item.id)}"
      class="rs-sell-form">

      <div class="rs-form-art">
        ${art(item)}
      </div>

      <h3>${esc(item.name)}</h3>

      <label>
        Harga jual (PSC)
        <input type="number" name="price"
          min="1" max="${item.price}"
          step="1" required
          value="${Math.max(
            1,Math.floor(item.price*.8)
          )}">
      </label>

      <small>Harga resmi: ${item.price} PSC</small>

      <div class="rs-net">
        <span>Pendapatan bersih</span>
        <strong data-rs-net></strong>
      </div>

      <p>Item tetap milik lu sampai terjual.</p>

      <button class="rs-primary" type="submit">
        Pasang listing
      </button>

      ${button('Kembali','back')}
    </form>`;

    const form=body.querySelector('form');

    const calculate=()=>{
      const p=Number(form.elements.price.value);

      form.querySelector('[data-rs-net]')
        .textContent=Number.isSafeInteger(p)&&
          p>=1&&p<=item.price
          ?(p-Math.floor(p*.05))+' PSC'
          :'—';
    };

    form.addEventListener('input',calculate);
    calculate();
  }

  async function mutate(path,data){
    if(busy||account!==uid()||
       !panel?.isConnected)return;

    busy=true;

    const token=generation;
    let accepted=false;

    panel.querySelectorAll('button,input')
      .forEach(el=>{
        el.dataset.rsWasDisabled=String(el.disabled);
        el.disabled=true;
      });

    status('Memproses transaksi...');

    try{
      const result=await API.post(base+path,data);

      if(!result.ok){
        throw new Error('Transaksi tidak diterima.');
      }

      accepted=true;

      if(await refresh(token)){
        status(
          path==='/buy'
            ?'Item masuk ke koleksi lu.'
            :path==='/list'
              ?'Listing berhasil dibuat.'
              :'Listing dibatalkan.'
        );
      }

    }catch(err){
      if(current(token)){
        status(accepted
          ?'Transaksi diterima. Muat ulang koleksi.'
          :String(err.message||
            'Status belum terkonfirmasi. Muat ulang sebelum mencoba lagi.'));

        panel.querySelectorAll('[data-rs-was-disabled]')
          .forEach(el=>{
            el.disabled=
              el.dataset.rsWasDisabled==='true';

            delete el.dataset.rsWasDisabled;
          });
      }
    }finally{
      if(token===generation)busy=false;
    }
  }

  async function onClick(e){
    const b=e.target.closest('[data-rs]');

    if(!b||!panel?.contains(b))return;

    const action=b.dataset.rs;
    const id=b.dataset.id;

    if(action==='close')return close();

    if(busy||account!==uid())return;

    if(action==='tab'){
      mode=id;
      query='';
      return render();
    }

    if(action==='back')return render();

    if(action==='refresh'){
      busy=true;
      const token=generation;

      try{
        await refresh(token);
      }catch(err){
        if(current(token))status(err.message);
      }finally{
        if(token===generation)busy=false;
      }

      return;
    }

    if(action==='official'){
      close();
      window.PunkStudioCollection?.open();
      return;
    }

    if(action==='list'){
      const item=state?.inventory.find(i=>i.id===id);

      if(item&&!item.equipped)sellForm(item);
      return;
    }

    if(action==='buy'){
      const row=state?.items.find(r=>r.id===id);

      if(!row)return;

      if(confirm(
        'Beli '+row.item.name+
        ' seharga '+row.price+' PSC?'
      )){
        await mutate('/buy',{
          id,expectedPrice:row.price
        });
      }

      return;
    }

    if(action==='cancel'){
      if(!state?.mine.some(r=>r.id===id))return;

      if(confirm('Batalkan listing ini?')){
        await mutate('/cancel',{id});
      }
    }
  }

  async function onSubmit(e){
    const form=e.target;

    if(!form.matches(
      '[data-rs-search],[data-rs-list]'
    ))return;

    e.preventDefault();

    if(busy||account!==uid())return;

    if(form.hasAttribute('data-rs-search')){
      query=form.elements.q.value.trim().slice(0,50);
      render();
      return;
    }

    const item=state?.inventory.find(i=>
      i.id===form.dataset.id
    );

    if(!item||item.equipped)return;

    const price=Number(form.elements.price.value);

    if(!Number.isSafeInteger(price)||
       price<1||price>item.price){
      status('Harga tidak valid.');
      return;
    }

    if(confirm(
      'Jual '+item.name+' seharga '+price+
      ' PSC? Pendapatan bersih '+(
        price-Math.floor(price*.05)
      )+' PSC.'
    )){
      await mutate('/list',{
        itemId:item.id,price
      });
    }
  }

  async function open(){
    if(!uid())return;

    if(panel?.isConnected)return;

    account=uid();
    mode='market';
    query='';
    state=null;
    profile=null;

    const token=++generation;

    panel=document.createElement('section');
    panel.className='ps-p-shell rs-shell';

    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','Resale Market');

    panel.addEventListener('click',onClick);
    panel.addEventListener('submit',onSubmit);

    document.body.appendChild(panel);

    render();

    busy=true;

    try{
      await refresh(token);
    }catch(err){
      if(current(token))status(err.message);
    }finally{
      if(token===generation)busy=false;
    }
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-collectible-market]')){
      open();
    }
  });

  setInterval(()=>{
    if(panel&&(
      !panel.isConnected||account!==uid()
    ))close();
  },1000);

  window.PunkCollectibleMarket={open,close};
})();
