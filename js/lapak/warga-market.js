(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const L=window.PunkLapak;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  const themes={
    street:'#36445c',
    minimal:'#777c82',
    vintage:'#89694e',
    pastel:'#99788e',
    industrial:'#4c5057'
  };

  let overlay=null;

  function btn(name,action,value=''){
    return `<button type="button"
      data-wm="${action}" data-value="${esc(value)}">
      ${esc(name)}
    </button>`;
  }

  function open(){
    if(overlay)return;

    const root=document.createElement('div');
    overlay=root;

    root.style.cssText=`
      position:fixed;inset:0;z-index:99999;
      background:#17191f;color:#f6f4ef;
      overflow:auto;color-scheme:dark`;

    root.innerHTML=`
      <style>
        .wm-wrap{
          max-width:640px;margin:auto;
          padding:18px 16px 60px;
        }
        .wm-head{
          display:flex;align-items:center;
          justify-content:space-between;gap:10px;
        }
        .wm-actions{
          display:flex;gap:7px;flex-wrap:wrap;
          margin:12px 0;
        }
        .wm-card{
          background:#242832;
          border-radius:14px;padding:14px;
          margin:10px 0;
        }
        .wm-cover{
          border-radius:16px;padding:25px 16px;
          margin-bottom:12px;
        }
        .wm-wrap button{
          border:0;background:#343a46;color:#fff;
          padding:10px 12px;border-radius:9px;
          font-size:12px;font-weight:600;
        }
        .wm-wrap input,.wm-wrap textarea,.wm-wrap select{
          width:100%;box-sizing:border-box;
          background:#242832;color:#fff;
          border:1px solid #ffffff16;
          padding:12px;border-radius:9px;margin:5px 0 10px;
        }
        .wm-wrap small{opacity:.7}
        .wm-wrap label{font-size:11px}
        .wm-wrap h3{margin:5px 0}
      </style>

      <div class="wm-wrap">
        <div class="wm-head">
          <div>
            <small>INDEPENDENT CREATORS</small>
            <h2 style="margin:5px 0">Lapak Warga</h2>
          </div>
          ${btn('Close','close')}
        </div>

        <div class="wm-actions">
          ${btn('Explore','explore')}
          ${btn('My Store','mine')}
          ${btn('Wishlist','wishlist')}
        </div>

        <div data-wm-body></div>
        <p data-wm-status style="font-size:12px"></p>
      </div>`;


    root.classList.add('ps-p-shell','wm-dialog');
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Lapak Warga');

    document.body.appendChild(root);

    const body=root.querySelector('[data-wm-body]');
    let request=0;
    let busy=false;
    let currentItems=[];
    let tab='explore';

    function status(v){
      root.querySelector('[data-wm-status]').textContent=v;
    }

    function close(){
      if(busy)return;

      request++;
      root.remove();
      overlay=null;
    }

    function products(items,wishlist=false){
      currentItems=items;

      return items.length?items.map(i=>`
        <div class="wm-card">
          <small>${esc(i.category)}</small>
          <h3>${esc(i.title)}</h3>
          <strong style="color:#bdd96a">
            ${Number(i.price)} PSC
          </strong>
          <p style="font-size:12px;opacity:.8">
            ${esc(i.description)}
          </p>
          <small>
            Stock: ${i.stock<0?'Unlimited':Number(i.stock)}
          </small>

          <div class="wm-actions">
            ${btn('View Product','product',i.id)}
            ${btn(
              wishlist?'Remove Wishlist':'Save Wishlist',
              wishlist?'unwish':'wish',i.id
            )}
          </div>
        </div>`).join(''):'<p>Belum ada produk.</p>';
    }

    async function load(page,value=''){
      const token=++request;

      tab=page;
      body.textContent='Loading...';
      status('');

      try{
        if(page==='explore'){
          const data=await API.get(
            '/api/warga-market/stores?q='+encodeURIComponent(value)
          );

          if(token!==request)return;

          body.innerHTML=`
            <input data-wm-search maxlength="50"
              placeholder="Cari toko atau kreator"
              value="${esc(value)}">
            ${btn('Search','search')}

            <h3 style="margin-top:20px">Explore Stores</h3>

            ${data.items.map(s=>`
              <div class="wm-card"
                style="border-left:5px solid ${
                  themes[s.theme]||themes.street}">

                <h3>${esc(s.name)}</h3>
                <small>by ${esc(s.owner_name)}</small>
                <p>${esc(s.bio||'Independent store')}</p>
                <small>${Number(s.products)} products</small>
                <div class="wm-actions">
                  ${btn('Visit Store','store',s.id)}
                </div>
              </div>`).join('')||'<p>Belum ada toko.</p>'}`;

        }else if(page==='store'){
          const data=await API.get(
            '/api/warga-market/stores/'+encodeURIComponent(value)
          );

          if(token!==request)return;

          const s=data.store;

          body.innerHTML=`
            <div class="wm-cover"
              style="background:${themes[s.theme]||themes.street}">
              <small>INDEPENDENT STORE</small>
              <h2>${esc(s.name)}</h2>
              <small>by ${esc(s.owner_name)}</small>
              <p>${esc(s.bio)}</p>
            </div>

            <h3>Product Collection</h3>
            ${products(data.items)}`;

        }else if(page==='wishlist'){
          const data=await API.get('/api/warga-market/wishlist');

          if(token!==request)return;

          body.innerHTML=`
            <h3>Saved Products</h3>
            ${products(data.items,true)}`;

        }else if(page==='mine'){
          const data=await API.get('/api/warga-market/me');

          if(token!==request)return;

          const s=data.store||{};

          body.innerHTML=`
            <h3>Seller Center</h3>

            <div class="wm-card">
              <small>Total Sales</small>
              <h2>${Number(data.stats.orders)}</h2>
              <small>Estimated Net Sales</small>
              <h2 style="color:#bdd96a">
                ${Number(data.stats.net)} PSC
              </h2>
            </div>

            <div class="wm-card">
              <h3>Store Identity</h3>
              <p style="font-size:11px">
                Profil toko yang disimpan akan tampil di direktori.
              </p>

              <form data-wm-form>
                <label>Store Name</label>
                <input name="name" required minlength="3"
                  maxlength="40" value="${esc(s.name)}">

                <label>Store Bio</label>
                <textarea name="bio" maxlength="160">${
                  esc(s.bio)}</textarea>

                <label>Store Theme</label>
                <select name="theme">
                  ${data.themes.map(t=>`
                    <option value="${esc(t)}"
                      ${t===s.theme?'selected':''}>
                      ${esc(t)}
                    </option>`).join('')}
                </select>

                <button type="submit">Save Store</button>
              </form>
            </div>

            <div class="wm-actions">
              ${btn('Add Product','add-product')}
            </div>

            <h3>My Products</h3>
            ${products(data.items)}`;
        }
      }catch(e){
        if(token===request){
          body.textContent=e.message||'Market unavailable.';
        }
      }
    }

    root.onclick=async e=>{
      const b=e.target.closest('[data-wm]');
      if(!b || busy)return;

      const action=b.dataset.wm;
      const value=b.dataset.value;

      if(action==='close')return close();

      if(['explore','mine','wishlist'].includes(action)){
        return load(action);
      }

      if(action==='search'){
        return load('explore',
          body.querySelector('[data-wm-search]').value);
      }

      if(action==='store')return load('store',value);

      if(action==='add-product'){
        close();
        return L.openNewShopItemSheet();
      }

      if(action==='product'){
        const item=currentItems.find(i=>String(i.id)===value);
        if(!item)return;

        close();
        return L.openShopItemDetail(item);
      }

      if(['wish','unwish'].includes(action)){
        busy=true;
        b.disabled=true;

        try{
          await API.post('/api/warga-market/wishlist',{
            itemId:value,
            action:action==='wish'?'add':'remove'
          });

          status(action==='wish'?'Saved to wishlist.':'Removed.');

          if(tab==='wishlist')await load('wishlist');

        }catch(err){
          status(err.message||'Request gagal.');
        }finally{
          busy=false;
          b.disabled=false;
        }
      }
    };

    root.onsubmit=async e=>{
      if(!e.target.matches('[data-wm-form]'))return;

      e.preventDefault();
      if(busy)return;

      const data=Object.fromEntries(new FormData(e.target));
      busy=true;

      try{
        await API.post('/api/warga-market/profile',data);
        await load('mine');
        status('Store updated.');
      }catch(err){
        status(err.message||'Save gagal.');
      }finally{
        busy=false;
      }
    };

    load('explore');
  }

  const previous=C.Views.lapakwarga;

  if(typeof previous==='function'){
    C.Views.lapakwarga=function(){
      return `
        <section class="grp" style="margin:10px 0;
          padding:14px;border-radius:16px">

          <small style="opacity:.7">COMMUNITY MARKETPLACE</small>
          <h3 style="margin:6px 0">Explore Lapak Warga</h3>
          <p style="font-size:12px">
            Discover creators, independent stores and local collections.
          </p>

          <button data-open-warga-market
            style="background:#bdd96a;color:#20251b;
            padding:12px;border:0;border-radius:10px;
            font-weight:800;width:100%">
            Open Marketplace
          </button>
        </section>`+previous.apply(this,arguments);
    };
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-warga-market]'))open();
  });
})();
