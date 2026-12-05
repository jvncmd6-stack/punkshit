(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const P=window.PunkPersonalization;
  const U=window.PunkMarketV2UI;

  if(!C||!API||!P||!U)return;

  const esc=C.esc;
  let panel=null;
  let state=null;
  let busy=false;
  let mode='all';
  let account='';
  let generation=0;

  const roomKinds=['wall','floor','furniture'];

  const labels={
    top:'Atasan',
    bottom:'Bawahan',
    shoes:'Sepatu',
    profileDecor:'Dekorasi profil',
    profileEmote:'Emote karakter',
    hairColor:'Warna rambut',
    topColor:'Warna atasan',
    bottomColor:'Warna bawahan',
    shoesColor:'Warna sepatu',
    accessory:'Accessory',
    furniture:'Furniture',
    wall:'Wallpaper',
    floor:'Lantai'
  };

  function preview(item){
    if(['profileDecor','profileEmote'].includes(item.kind)){
      return window.PunkProfileCosmeticArt.art(item.id);
    }
    if(item.kind==='furniture'){
      return P.renderFurniture(item.value);
    }

    if(['wall','floor'].includes(item.kind)){
      const color=/^#[0-9a-f]{6}$/i.test(item.color||'')
        ?item.color
        :item.value==='industrial'
          ?'#787d82':'#47362f';

      return `<svg viewBox="0 0 160 120"
        aria-hidden="true">
        <path d="M12 12H148V75L80 110 12 75Z"
          fill="${item.kind==='wall'?color:'#b7b5ac'}"/>
        <path d="M12 75L80 42 148 75 80 110Z"
          fill="${item.kind==='floor'?color:'#ae8863'}"/>
        <path d="M80 12V42"
          stroke="#0002" stroke-width="2"/>
        <path d="M80 42L12 75 80 110 148 75Z"
          fill="none" stroke="#ffffff20"/>
      </svg>`;
    }

    const avatar={
      ...state.profile.avatar,
      [item.kind]:item.value
    };

    return P.renderAvatar(avatar);
  }

  function owned(item){
    return state.shop.owned.includes(item.id);
  }

  function card(item){
    const has=owned(item);

    return `<article class="ic2-card">
      <button type="button"
        class="ic2-visual"
        data-ic2="detail"
        data-id="${esc(item.id)}"
        aria-label="Preview ${esc(item.name)}">
        ${preview(item)}
        ${has?'<span class="ic2-owned">Owned</span>':''}
      </button>

      <div class="ic2-info">
        <small>${esc(item.collection||labels[item.kind]||item.kind)}</small>
        <strong>${esc(item.name)}</strong>
        <div class="ic2-price">
          ${has?'Sudah dimiliki':
            U.price(item.price)+' PSC'}
        </div>

        <button type="button" class="ic2-button"
          data-ic2="${has?'studio':'detail'}"
          data-id="${esc(item.id)}">
          ${has?'Pakai':'Lihat'}
        </button>
      </div>
    </article>`;
  }

  function button(text,action,id=''){
    return `<button type="button" class="ic2-button"
      data-ic2="${action}" data-id="${esc(id)}">
      ${esc(text)}
    </button>`;
  }

  function head(title,subtitle){
    return `<header class="ic2-head">
      <div>
        <small>PUNKSHIT / STUDIO COLLECTION</small>
        <h2>${esc(title)}</h2>
        <p>${esc(subtitle)}</p>
      </div>

      <button type="button" class="ic2-close"
        data-ic2="close" aria-label="Tutup">×</button>
    </header>`;
  }

  function render(){
    if(!panel||!state)return;

    const items=state.shop.items.filter(i=>{
      if(mode==='owned')return owned(i);
      if(mode==='room')return roomKinds.includes(i.kind);
      if(mode==='fashion')return !roomKinds.includes(i.kind)
        &&!i.kind.startsWith('profile');
      if(mode==='profile')return i.kind.startsWith('profile');
      if(mode.startsWith('theme:')){
        return i.collection===mode.slice(6);
      }
      return true;
    });

    panel.innerHTML=`<div class="ic2-wrap">
      ${head('Studio Collection',
        'Temukan koleksi yang cocok sama gaya lu.')}

      <div class="ic2-summary">
        <div>
          <small>Saldo tersedia</small>
          <strong>${U.price(state.shop.balance)}
            <span>PSC</span></strong>
        </div>

        <div>
          <small>Koleksi gua</small>
          <strong>${state.shop.owned.length}
            <span>items</span></strong>
        </div>
      </div>

      <nav class="ic2-tabs">
        ${[
          ['all','Semua'],
          ['fashion','Fashion'],
          ['room','Interior'],
          ['owned','Milik gua'],
          ['profile','Dekor & emote'],
          ['theme:Soft Romance','Soft Romance'],
          ['theme:Urban Club','Urban Club'],
          ['theme:Everyday Cozy','Everyday Cozy'],
          ['theme:Dreamland','Dreamland']
        ].map(([id,label])=>`
          <button type="button"
            data-ic2="filter" data-id="${id}"
            aria-pressed="${mode===id}">
            ${label}
          </button>
        `).join('')}
      </nav>

      <div class="ic2-grid">
        ${items.map(card).join('')||
          '<p class="ic2-empty">Belum ada koleksi di sini.</p>'}
      </div>

      <p class="ic2-note">
        Item yang dimiliki otomatis tersedia pada
        Personal Studio. Gunakan dan simpan dari editor.
      </p>
    </div>`;
  }

  function detail(id){
    const item=state.shop.items.find(i=>i.id===id);

    if(!item||!panel)return;

    const has=owned(item);
    const room=roomKinds.includes(item.kind);

    panel.innerHTML=`<div class="ic2-wrap">
      ${head(item.name,labels[item.kind]||item.kind)}

      ${button('Kembali ke koleksi','back')}

      <div class="ic2-detail-art">
        ${preview(item)}
      </div>

      <div class="ic2-detail">
        <small>OFFICIAL STUDIO ITEM</small>
        <h3>${esc(item.name)}</h3>

        <p>${room
          ?'Gunakan item ini untuk personalisasi My Room.'
          :'Preview item pada karakter virtual lu.'}</p>

        <strong class="ic2-detail-price">
          ${has?'Sudah dimiliki':
            U.price(item.price)+' PSC'}
        </strong>

        <div class="ic2-checkout">
          <span>Saldo tersedia</span>
          <strong>${U.price(state.shop.balance)} PSC</strong>
        </div>

        ${has?button('Buka Studio','studio',id):
          `<button type="button"
            class="ic2-button primary"
            data-ic2="buy" data-id="${esc(id)}"
            ${state.shop.balance<item.price?'disabled':''}>
            ${state.shop.balance<item.price
              ?'PSC tidak cukup'
              :'Beli · '+U.price(item.price)+' PSC'}
          </button>`}

        <p class="ic2-note">
          Kepemilikan terhubung ke akun Punkshit lu.
          Pembelian tidak mengubah outfit secara otomatis.
        </p>

        <p data-ic2-status role="status"></p>
      </div>
    </div>`;

    panel.scrollTop=0;
  }

  function close(){
    if(busy)return;

    generation++;
    panel?.remove();
    panel=null;
    state=null;
  }

  async function load(){
    const token=++generation;
    const uid=String(C.S.user?.id||'');

    const [shop,profile]=await Promise.all([
      API.get('/api/personalization/shop'),
      API.get('/api/personalization/me')
    ]);

    if(token!==generation||!panel||
       uid!==String(C.S.user?.id||''))return false;

    state={shop,profile};
    return true;
  }

  async function open(){
    if(panel||!C.S.user?.id)return;

    account=String(C.S.user.id);
    mode='all';

    panel=document.createElement('section');
    panel.className='ic2-panel';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','Studio Collection');

    document.getElementById('ph').appendChild(panel);

    panel.innerHTML=`<div class="ic2-wrap">
      ${head('Studio Collection','Memuat koleksi...')}
    </div>`;

    panel.onclick=handle;

    try{
      if(await load())render();
    }catch(err){
      if(panel){
        panel.innerHTML=`<div class="ic2-wrap">
          ${head('Studio Collection','Koleksi belum tersedia.')}
          <p>${esc(err.message)}</p>
          ${button('Tutup','close')}
        </div>`;
      }
    }
  }

  async function handle(e){
    const b=e.target.closest('[data-ic2]');

    if(!b||busy)return;

    if(account!==String(C.S.user?.id||'')){
      close();
      return;
    }

    const action=b.dataset.ic2;
    const id=b.dataset.id;

    if(action==='close')return close();
    if(action==='back')return render();

    if(action==='filter'){
      mode=id;
      return render();
    }

    if(action==='detail')return detail(id);

    const item=state?.shop.items.find(i=>i.id===id);

    if(!item)return;

    if(action==='studio'){
      if(['profileDecor','profileEmote'].includes(item.kind)){
        if(!owned(item))return;
        close();
        return window.PunkProfileCosmetics.open(item.id);
      }
      if(!owned(item))return;

      const tab=roomKinds.includes(item.kind)
        ?'room':'avatar';

      close();

      return P.openStudio(tab);
    }

    if(action!=='buy'||owned(item))return;

    if(!confirm(
      'Beli '+item.name+' seharga '+item.price+' PSC?'
    ))return;

    busy=true;
    b.disabled=true;

    let purchased=false;

    try{
      const result=await API.post(
        '/api/personalization/shop/buy',
        {itemId:item.id}
      );

      if(!result.ok)throw new Error('Pembelian gagal.');

      purchased=true;

      if(account!==String(C.S.user?.id||''))return;

      state.shop.owned=result.owned;
      state.shop.balance=result.balance;

      C.S.user.psc=result.balance;

      const wallet=document.getElementById('wp');
      if(wallet){
        wallet.textContent=U.price(result.balance);
      }

      detail(id);

      const status=panel.querySelector('[data-ic2-status]');
      if(status){
        status.textContent=result.alreadyOwned
          ?'Item sudah ada di koleksi lu.'
          :'Item berhasil masuk ke koleksi lu.';
      }

    }catch(err){
      const status=panel?.querySelector('[data-ic2-status]');

      if(status){
        status.textContent=purchased
          ?'Pembelian diterima. Buka ulang koleksi untuk memuat hasil.'
          :'Status pembelian belum terkonfirmasi. Buka ulang koleksi sebelum mencoba lagi.';
      }

    }finally{
      busy=false;
      if(!purchased)b.disabled=false;

      if(account!==String(C.S.user?.id||'')){
        close();
      }
    }
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-studio-collection]')){
      open();
    }
  });

  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&panel&&!busy)close();
  });

  window.PunkStudioCollection={open};
})();
