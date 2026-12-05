(function(){
  const P=window.PunkPersonalization;
  const API=window.PunkAPI;

  const previous=P.mountExtras;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  P.canUse=function(catalog,kind,value){
    const premium=catalog.premium?.find(
      i=>i.kind===kind && i.value===value
    );

    return !premium ||
      !!catalog.owned?.includes(premium.id);
  };

  function preview(item,state){
    if(item.kind==='furniture'){
      return P.renderFurniture(item.value);
    }

    if(['wall','floor'].includes(item.kind)){
      const color=item.kind==='wall'
        ?state.catalog.walls[item.value]
        :state.catalog.floors[item.value];

      return `<div style="width:100%;height:100%;
        border-radius:10px;background:${color}">
      </div>`;
    }

    return P.renderAvatar({
      ...state.avatar,[item.kind]:item.value
    });
  }

  async function shop(state,kind,apply){
    if(document.querySelector('[data-personal-shop]'))return;

    const overlay=document.createElement('div');
    overlay.className='ps-p-shell';
    overlay.dataset.personalShop='1';
    overlay.style.zIndex='100002';

    overlay.innerHTML=`
      <div class="ps-p-content">

        <div class="ps-p-header">
          <div>
            <small style="color:#bdd96a">
              PERSONAL COLLECTION
            </small>
            <h2>Studio Shop</h2>
          </div>
          <button data-shop-close>Close</button>
        </div>

        <div class="ps-p-panel">
          <small>Available Balance</small>
          <h2 data-shop-balance>Loading...</h2>
        </div>

        <div class="ps-p-actions">
          <button data-shop-filter="all">All</button>
          <button data-shop-filter="avatar">Fashion</button>
          <button data-shop-filter="room">Furniture</button>
          <button data-shop-filter="owned">Owned</button>
        </div>

        <p data-shop-status class="ps-p-note"></p>
        <div class="ps-p-furniture" data-shop-list></div>
      </div>`;

    document.body.appendChild(overlay);

    let data=null;
    let filter='all';
    let busy=false;
    let purchased=false;

    const roomTypes=['wall','floor','furniture'];

    function status(v){
      overlay.querySelector('[data-shop-status]')
        .textContent=v;
    }

    function render(){
      overlay.querySelector('[data-shop-balance]')
        .textContent=data.balance+' PSC';

      overlay.querySelectorAll('[data-shop-filter]')
        .forEach(b=>{
          b.dataset.active=
            b.dataset.shopFilter===filter?'1':'0';
        });

      const items=data.items.filter(i=>{
        if(filter==='owned')return data.owned.includes(i.id);
        if(filter==='room')return roomTypes.includes(i.kind);
        if(filter==='avatar')return !roomTypes.includes(i.kind);
        return true;
      });

      overlay.querySelector('[data-shop-list]')
        .innerHTML=items.length?items.map(i=>{
          const own=data.owned.includes(i.id);

          return `<button data-shop-buy="${esc(i.id)}"
            ${own||data.balance<i.price?'disabled':''}>

            <div style="height:94px">
              ${preview(i,state)}
            </div>

            <strong>${esc(i.name)}</strong>
            <span>${own?'OWNED':i.price+' PSC'}</span>
          </button>`;
        }).join(''):'<p>No items yet.</p>';
    }

    function close(){
      if(busy)return;

      overlay.remove();

      if(purchased){
        apply(structuredClone(state[kind]));
      }
    }

    overlay.onclick=async e=>{
      if(e.target.closest('[data-shop-close]')){
        return close();
      }

      if(busy || !data)return;

      const f=e.target.closest('[data-shop-filter]');

      if(f){
        filter=f.dataset.shopFilter;
        return render();
      }

      const b=e.target.closest('[data-shop-buy]');
      if(!b)return;

      const item=data.items.find(
        i=>i.id===b.dataset.shopBuy
      );

      if(!item || data.owned.includes(item.id))return;

      if(!confirm(
        'Beli '+item.name+' seharga '+item.price+' PSC?'
      ))return;

      busy=true;
      status('Processing purchase...');

      try{
        const result=await API.post(
          '/api/personalization/shop/buy',
          {itemId:item.id}
        );

        data.balance=result.balance;
        data.owned=result.owned;

        state.catalog.owned=result.owned;
        purchased=true;

        render();

        status(result.alreadyOwned?
          'Item sudah dimiliki.':
          'Purchase successful. Item unlocked.');

      }catch(err){
        status(err.message||'Pembelian gagal.');

      }finally{
        busy=false;
      }
    };

    try{
      data=await API.get('/api/personalization/shop');
      data.items=data.items.filter(
        i=>!i.kind.startsWith('profile')
      );

      if(overlay.isConnected)render();

    }catch(e){
      status(e.message||'Shop unavailable.');
    }
  }

  P.mountExtras=function(root,state,kind,apply,isBusy){
    previous(root,state,kind,apply,isBusy);

    const button=document.createElement('button');
    button.type='button';
    button.textContent='Studio Shop';

    button.style.cssText=
      'width:100%;margin:8px 0;background:#bdd96a;color:#20251b';

    button.onclick=()=>{
      if(!isBusy())shop(state,kind,apply);
    };

    root.appendChild(button);
  };
})();
