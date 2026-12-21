(function(){
  const C=window.PunkCore;
  const U=window.PunkMarketV2UI;
  const esc=C.esc;

  function heading(title,sub=''){
    return `<header class="mv-heading">
      <h2>${esc(title.replace(/\.$/,''))}</h2>
    </header>`;
  }

  function section(title,content,sub=''){
    return `<section class="mv-section">
      <h3>${esc(title)}</h3>
      ${sub?`<p class="mv-sub">${esc(sub)}</p>`:''}
      ${content}
    </section>`;
  }

  function explore({data,query,category,saved}){
    if(!data)return '';

    const q=query.trim().toLowerCase();

    const items=data.items.filter(i=>{
      const match=[
        i.title,i.description,i.category,
        i.store_name,i.seller_name
      ].join(' ').toLowerCase().includes(q);

      return match &&
        (category==='all'||i.category===category);
    });

    const stores=data.stores.filter(s=>
      [s.name,s.bio,s.owner_name]
        .join(' ').toLowerCase().includes(q)
    );

    return `


      <form class="mv-search" data-mv-search>
        <input name="q" type="search" maxlength="50"
          value="${esc(query)}"
          placeholder="Cari karya atau toko"
          aria-label="Cari karya">
        <button type="submit" aria-label="Cari">${U.icon('search',18)}</button>
      </form>

      <div class="mv-categories" role="group" aria-label="Kategori karya">
        ${['all',...data.categories].map(c=>`
          <button type="button"
            class="${c===category?'active':''}"
            aria-pressed="${c===category}" data-mv-category="${esc(c)}">
            ${esc(c==='all'?'Semua':c)}
          </button>
        `).join('')}
      </div>

      ${section(
        q||category!=='all'?'Hasil pencarian':'Karya terbaru',
        U.grid(items,saved)
      )}
      ${!q&&category==='all'?`
        ${section(
          'Jelajahi toko',
          stores.length
            ?`<div class="mv-section-action">
                <button type="button" data-mv="all-stores">
                  Semua toko ${U.icon('arrow',14)}
                </button>
              </div>
              <div class="mv-stores">
              ${stores.slice(0,8).map(s=>U.store(s)).join('')}
            </div>`
            :'<p class="mv-sub">Belum ada toko aktif.</p>'
        )}

        ${data.popular.length?section(
          'Karya terlaris',
          U.grid(data.popular.slice(0,6),saved),
          'Berdasarkan penjualan tercatat.'
        ):''}
      `:q&&stores.length?section(
        'Toko ditemukan',
        `<div class="mv-stores">${
          stores.map(s=>U.store(s)).join('')
        }</div>`
      ):''}

    `;
  }


  window.PunkMarketV2Views={
    heading,section,explore
  };
})();
