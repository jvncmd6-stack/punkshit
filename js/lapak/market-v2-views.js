(function(){
  const C=window.PunkCore;
  const U=window.PunkMarketV2UI;
  const esc=C.esc;

  function heading(title,sub=''){
    return `<header class="mv-heading">
      <small>PUNKSHIT MARKETPLACE</small>
      <h2>${esc(title)}</h2>
      ${sub?`<p>${esc(sub)}</p>`:''}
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
      ${heading('Explore.','Discover, create, collect.')}

      <button type="button" class="ic2-entry"
        data-open-studio-collection>
        <span class="ic2-entry-art">
          ${U.icon('bag',29)}
        </span>
        <span class="ic2-entry-copy">
          <small>OFFICIAL COLLECTION</small>
          <strong>Personal Studio</strong>
          <span>Fashion, furniture & personal style.</span>
        </span>
        ${U.icon('arrow',18)}
      </button>


      <form class="mv-search" data-mv-search>
        ${U.icon('search',19)}
        <input name="q" type="search" maxlength="50"
          value="${esc(query)}"
          placeholder="Cari toko atau produk"
          aria-label="Cari marketplace">
        <button type="submit">Cari</button>
      </form>

      ${!q&&category==='all'?`
        <section class="mv-editorial">
          <div>
            <small>THE CREATOR EDIT</small>
            <h2>Made by<br>our people.</h2>
            <p>Temukan karya dan koleksi member.</p>
            <button data-mv="all-stores">
              Explore stores ${U.icon('arrow',16)}
            </button>
          </div>
          <div class="mv-editorial-art">
            ${U.icon('store',86)}
          </div>
        </section>

        ${section(
          'Popular stores',
          stores.length
            ?`<div class="mv-stores">
              ${stores.slice(0,8).map(s=>U.store(s)).join('')}
            </div>`
            :'<p class="mv-sub">Belum ada toko aktif.</p>'
        )}

        ${data.popular.length?section(
          'Most popular',
          U.grid(data.popular.slice(0,6),saved),
          'Berdasarkan penjualan tercatat.'
        ):''}
      `:q&&stores.length?section(
        'Matching stores',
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
        q||category!=='all'?'Search results':'Latest products',
        U.grid(items,saved)
      )}
    `;
  }


  window.PunkMarketV2Views={
    heading,section,explore
  };
})();
