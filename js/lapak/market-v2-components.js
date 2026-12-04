(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;

  const themes={
    street:['#263747','#425f77'],
    minimal:['#42474e','#818890'],
    vintage:['#503a2d','#967559'],
    pastel:['#684f69','#ac829c'],
    industrial:['#292d32','#5b636a']
  };

  const paths={
    search:'M21 21l-5-5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    heart:'M20.8 5.5a5.5 5.5 0 0 0-7.8 0L12 6.6l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.7a5.5 5.5 0 0 0 0-7.8',
    bag:'M5 8h14l2 13H3L5 8zm4 0V5a3 3 0 0 1 6 0v3',
    store:'M3 10l2-7h14l2 7M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 13v8h14v-8M10 21v-6h4v6',
    compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-3 5-5 3 3-5 5-3',
    arrow:'m9 18 6-6-6-6',
    back:'m15 18-6-6 6-6',
    plus:'M12 5v14M5 12h14',
    box:'M3 7l9-5 9 5v10l-9 5-9-5V7zm0 0 9 5 9-5M12 12v10'
  };

  function icon(name,size=20){
    return `<svg viewBox="0 0 24 24"
      width="${size}" height="${size}"
      fill="none" stroke="currentColor"
      stroke-width="1.6" stroke-linecap="round"
      stroke-linejoin="round" aria-hidden="true">
      <path d="${paths[name]||paths.box}"/>
    </svg>`;
  }

  function media(i){
    const raw=String(i.image_url||i.imageUrl||'');
    let url='';

    try{
      if(raw){
        const parsed=new URL(
          API.assetUrl(raw),location.href
        );

        if(['https:','http:'].includes(parsed.protocol)){
          url=parsed.href;
        }
      }
    }catch(_){}

    if(!url){
      return `<div class="mv-placeholder">
        ${icon('box',35)}
      </div>`;
    }

    return /\.(webm|mp4)(?:[?#].*)?$/i.test(raw)
      ?`<video src="${esc(url)}" muted playsinline
        preload="metadata"></video>`
      :`<img src="${esc(url)}" loading="lazy"
        decoding="async" alt="${esc(i.title)}">`;
  }

  function price(n){
    return new Intl.NumberFormat('id-ID').format(
      Number(n)||0
    );
  }

  function product(i,saved=new Set()){
    const id=String(i.id);
    const isSaved=saved.has(id);

    return `<article class="mv-product">
      <button class="mv-product-media"
        type="button" data-mv-product="${esc(id)}">
        ${media(i)}
      </button>

      <button type="button"
        class="mv-save ${isSaved?'selected':''}"
        data-mv-save="${esc(id)}"
        aria-label="${isSaved?'Hapus dari':'Simpan ke'} wishlist"
        aria-pressed="${isSaved}">
        ${icon('heart',18)}
      </button>

      <button type="button" class="mv-product-info"
        data-mv-product="${esc(id)}">

        <small>${esc(i.store_name||i.seller_name||'Store')}</small>

        <strong>${esc(i.title)}</strong>

        <span class="mv-price">
          ${price(i.price)} <small>PSC</small>
        </span>

        <span class="mv-product-meta">
          ${Number(i.sold_count)||0} terjual
          · ${Number(i.stock)<0?'Unlimited':
            (Number(i.stock)||0)+' stok'}
        </span>
      </button>
    </article>`;
  }

  function store(s,large=false){
    const colors=themes[s.theme]||themes.street;

    return `<button type="button"
      class="mv-store ${large?'mv-store-large':''}"
      data-mv-store="${esc(s.id)}">

      <div class="mv-store-cover"
        style="--mv-c1:${colors[0]};--mv-c2:${colors[1]}">

        <div class="mv-store-logo">
          ${esc((s.name||'S').slice(0,1).toUpperCase())}
        </div>

        <span>INDEPENDENT STORE</span>
      </div>

      <div class="mv-store-copy">
        <strong>${esc(s.name)}</strong>
        <small>by ${esc(s.owner_name)}</small>
        <p>${esc(s.bio||'Koleksi karya member Punkshit.')}</p>
        <span>${Number(s.products)||0} produk</span>
      </div>
    </button>`;
  }

  function grid(items,saved){
    return items.length
      ?`<div class="mv-products">${
        items.map(i=>product(i,saved)).join('')
      }</div>`
      :`<div class="mv-empty">
        ${icon('box',32)}
        <strong>Belum ada produk</strong>
        <p>Koleksi baru akan muncul di sini.</p>
      </div>`;
  }

  window.PunkMarketV2UI={
    icon,media,price,product,store,grid,themes
  };
})();
