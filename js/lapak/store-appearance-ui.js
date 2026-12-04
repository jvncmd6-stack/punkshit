(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  const esc=C.esc;

  function url(raw){
    if(typeof raw!=='string'||
       !/^\/uploads\/stores\/[0-9a-f-]{36}\.webp$/i.test(raw)){
      return '';
    }

    try{
      const parsed=new URL(
        API.assetUrl(raw),location.href
      );

      return ['https:','http:'].includes(parsed.protocol)
        ?parsed.href:'';
    }catch(_){return '';}
  }

  function color(value){
    return /^#[0-9a-f]{6}$/i.test(value||'')
      ?value:'#a7c9bf';
  }

  function position(value){
    const n=Number(value);

    return Number.isFinite(n)
      ?Math.max(0,Math.min(100,n)):50;
  }

  function image(raw,cls,style=''){
    const src=url(raw);

    return src
      ?`<img class="${cls}" src="${esc(src)}"
        style="${esc(style)}"
        alt="" loading="lazy" decoding="async">`
      :'';
  }

  function logo(store){
    return `<div class="sa-logo">
      ${image(store.appearance?.logo,'sa-logo-image')||
        esc((store.name||'S').slice(0,1).toUpperCase())}
    </div>`;
  }

  function storeAccent(store){
    const themes={
      street:'#425f77',
      minimal:'#818890',
      vintage:'#967559',
      pastel:'#ac829c',
      industrial:'#5b636a'
    };

    const a=store.appearance||{};

    return color(
      Number(a.revision)>0
        ?a.accent
        :(themes[store.theme]||themes.street)
    );
  }

  function cover(store,compact=false){
    const a=store.appearance||{};

    return `<div class="sa-cover ${compact?'compact':''}"
      style="--sa-accent:${storeAccent(store)}">

      ${image(a.cover,'sa-cover-image',
        'object-position:'+position(a.coverX)+'% '+
        position(a.coverY)+'%')}

      ${logo(store)}
    </div>`;
  }

  function storefront(store){
    const a=store.appearance||{};

    return `<section class="sa-storefront"
      style="--sa-accent:${storeAccent(store)}">

      ${cover(store)}

      <div class="sa-brand">
        <h2>${esc(store.name)}</h2>
        <small>by ${esc(store.owner_name||'')}</small>

        ${a.tagline?`
          <p class="sa-tagline">${esc(a.tagline)}</p>
        `:''}

        ${store.bio?`
          <p class="sa-bio">${esc(store.bio)}</p>
        `:''}
      </div>
    </section>`;
  }

  function featured(store,items){
    const ids=store.appearance?.featured||[];

    return ids.map(id=>items.find(
      i=>String(i.id)===String(id)
    )).filter(Boolean);
  }

  function background(store){
    return image(
      store.appearance?.background,
      'sa-background'
    );
  }

  function notes(store){
    const value=store.appearance?.notes;

    return value?`
      <section class="sa-notes">
        <h3>Catatan pemesanan</h3>
        <p>${esc(value)}</p>
      </section>`:'';
  }

  window.PunkStoreAppearance={
    url,color,cover,logo,storefront,
    featured,background,notes
  };
})();
