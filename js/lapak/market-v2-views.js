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
        ${U.icon('search',19)}
        <input name="q" type="search" maxlength="50"
          value="${esc(query)}"
          placeholder="Cari toko atau produk"
          aria-label="Cari marketplace">
        <button type="submit">Cari</button>
      </form>

      <button type="button" class="ic2-entry"
        data-open-studio-collection>
        <span class="ic2-entry-art">
          ${U.icon('bag',29)}
        </span>
        <span class="ic2-entry-copy">

          <strong>Studio Collection</strong>
          <span>Fashion dan interior resmi OS.</span>
        </span>
        ${U.icon('arrow',18)}
      </button>


      <button type="button" class="ic2-entry"
        data-open-collectible-market>
        <span class="ic2-entry-art">
          ${U.icon('bag',29)}
        </span>
        <span class="ic2-entry-copy">
          <strong>Resale Market</strong>
          <span>Jual dan beli koleksi milik member.</span>
        </span>
        ${U.icon('arrow',18)}
      </button>

      <button type="button" class="ic2-entry"
        data-open-gift-studio>
        <span class="ic2-entry-art">
          ${U.icon('box',29)}
        </span>
        <span class="ic2-entry-copy">
          <strong>Gift Studio</strong>
          <span>Kirim hadiah, buka kejutan.</span>
        </span>
        ${U.icon('arrow',18)}
      </button>


      <button type="button" class="ic2-entry" data-open-post-office>
        <span class="ic2-entry-art">
          <svg viewBox="0 0 24 24" width="29" height="29"
            fill="none" stroke="currentColor" stroke-width="1.4">
            <rect x="2" y="4" width="20" height="16" rx="2"/>
            <path d="M3 6l9 8 9-8M3 19l6-7M21 19l-6-7"/>
          </svg>
        </span>
        <span class="ic2-entry-copy">
          <strong>Post Office</strong>
          <span>Private correspondence</span>
        </span>
        ${U.icon('arrow',18)}
      </button>


      <button type="button" class="ic2-entry"
        data-open-memory-box>
        <span class="ic2-entry-art">
          ${U.icon('heart',27)}
        </span>
        <span class="ic2-entry-copy">
          <strong>Memory Box</strong>
          <span>Surat dan hadiah yang lu simpan.</span>
        </span>
        ${U.icon('arrow',18)}
      </button>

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
          'Produk terlaris',
          U.grid(data.popular.slice(0,6),saved),
          'Berdasarkan penjualan tercatat.'
        ):''}
      `:q&&stores.length?section(
        'Toko ditemukan',
        `<div class="mv-stores">${
          stores.map(s=>U.store(s)).join('')
        }</div>`
      ):''}

      <div class="mv-categories">
        ${['all',...data.categories].map(c=>`
          <button type="button"
            class="${c===category?'active':''}"
            data-mv-category="${esc(c)}">
            ${esc(c==='all'?'Semua':c)}
          </button>
        `).join('')}
      </div>

      ${section(
        q||category!=='all'?'Hasil pencarian':'Produk terbaru',
        U.grid(items,saved)
      )}
    `;
  }


  window.PunkMarketV2Views={
    heading,section,explore
  };
})();
