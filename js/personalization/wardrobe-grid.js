(function(){
  const P=window.PunkPersonalization;
  const F=window.PunkFashionCollection;

  const LABELS={
    looks:'Outfit',
    top:'Atasan',
    bottom:'Bawahan',
    shoes:'Sepatu',
    accessory:'Aksesori',
    hair:'Rambut',
    expression:'Ekspresi',
    identity:'Identitas'
  };

  const ICONS={
    looks:'M3 5h8v14H3zM13 5h8v6h-8zM13 13h8v6h-8z',
    top:'M8 3L3 7l3 5 3-2v11h6V10l3 2 3-5-5-4-4 3z',
    bottom:'M6 3h12l2 18h-7l-1-11-1 11H4z',
    shoes:'M3 8h5l4 6 8 2v4H3z',
    accessory:'M12 3l3 6 6 3-6 3-3 6-3-6-6-3 6-3z',
    hair:'M4 16V9a8 8 0 0116 0v7M4 10q7 2 12-6',
    expression:'M12 2a10 10 0 100 20 10 10 0 000-20M7 10h1m8 0h1M8 15q4 4 8 0',
    identity:'M12 3a4 4 0 100 8 4 4 0 000-8M4 21v-3q8-8 16 0v3z'
  };

  function categoryIcon(key){
    return `<svg viewBox="0 0 24 24"
      width="22" height="22" fill="none"
      stroke="currentColor" stroke-width="1.5"
      stroke-linecap="round" stroke-linejoin="round"
      aria-hidden="true">
      <path d="${ICONS[key]||ICONS.identity}"/>
    </svg>`;
  }

  const COLORS={
    hair:'hairColor',
    top:'topColor',
    bottom:'bottomColor',
    shoes:'shoesColor'
  };

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  const name=v=>String(v)
    .replace(/_/g,' ')
    .replace(/\b\w/g,c=>c.toUpperCase());

  P.mountWardrobe=function(root,state,changed){
    const c=state.catalog;

    let tab='looks';
    let filter='all';
    let fitting=null;

    const undo=[];
    const redo=[];

    function snapshot(){
      return JSON.parse(JSON.stringify(state.avatar));
    }

    function allowed(key,value){
      return P.canUse(c,key,value);
    }

    function premium(key,value){
      return c.premium?.find(
        i=>i.kind===key&&i.value===value
      );
    }

    function commit(fn){
      undo.push(snapshot());

      if(undo.length>30)undo.shift();

      redo.length=0;
      fitting=null;

      fn();

      changed();
      render();
    }

    function matches(key,value){
      if(filter==='owned')return allowed(key,value);
      if(filter==='premium')return !!premium(key,value);

      return true;
    }

    function previewAvatar(){
      return fitting
        ?{...state.avatar,[fitting.key]:fitting.value}
        :state.avatar;
    }

    function select(key,value){
      const list=c.options[key]||c.palette[key]||[];

      if(!list.includes(value))return;

      if(allowed(key,value)){
        return commit(()=>{
          state.avatar[key]=value;
        });
      }

      const item=premium(key,value);

      if(!item)return;

      fitting={key,value,item};
      render();
    }

    function swatches(key,filterItems=true){
      const values=(c.palette[key]||[])
        .filter(v=>!filterItems||matches(key,v));

      return `<div class="wd2-colors">
        ${values.map(v=>{
          const item=premium(key,v);
          const locked=!allowed(key,v);
          const selected=previewAvatar()[key]===v;

          return `<button type="button"
            class="wd2-swatch"
            aria-label="${esc(
              (item?.name||v)+(locked?' Premium':'')
            )}"
            aria-pressed="${selected}"
            data-wd-color="${esc(key)}"
            data-value="${esc(v)}"
            style="--swatch:${esc(v)}">
            ${locked?'<span class="wd2-swatch-lock">✦</span>':''}
          </button>`;
        }).join('')||'<small>Belum ada warna.</small>'}
      </div>`;
    }

    function collection(){
      const a=state.avatar;

      return `<div class="wd2-look-grid">
        ${F.looks.map(look=>{
          const avatar=F.apply(
            a,c,look.outfit,P.canUse
          );

          return `<button type="button"
            class="wd2-look"
            data-wd-look="${esc(look.id)}">
            <div class="wd2-look-preview">
              ${P.renderAvatar(avatar)}
            </div>
            <strong>${esc(look.name)}</strong>
            <small>Gunakan outfit</small>
          </button>`;
        }).join('')}
      </div>`;
    }

    function identity(){
      const a=state.avatar;

      return `<section class="wd2-identity">
        <div class="wd2-label">Model karakter</div>

        <div class="wd2-choice">
          ${['male','female'].map(value=>`
            <button type="button"
              data-wd-base="${value}"
              data-active="${a.base===value?1:0}">
              ${name(value)}
            </button>
          `).join('')}
        </div>

        <div class="wd2-label">Warna kulit</div>
        ${swatches('skin',false)}
      </section>`;
    }

    function options(){
      const a=state.avatar;

      const values=(c.options[tab]||[])
        .filter(v=>matches(tab,v));

      return `
        <div class="wd2-filters">
          ${[
            ['all','Semua'],
            ['owned','Dimiliki'],
            ['premium','Premium']
          ].map(([id,label])=>`
            <button type="button"
              data-wd-filter="${id}"
              data-active="${filter===id?1:0}">
              ${label}
            </button>
          `).join('')}
        </div>

        <div class="wd-grid">
          ${values.map(v=>{
            const item=premium(tab,v);
            const locked=!allowed(tab,v);

            const selected=
              a[tab]===v&&!locked;

            const trying=
              fitting?.key===tab&&
              fitting?.value===v;

            return `<button type="button"
              data-wd-option="${esc(v)}"
              data-active="${selected||trying?1:0}">

              <div class="wd-thumb">
                ${P.renderWardrobeThumbnail(
                  {...a,[tab]:v},tab
                )}

                ${locked?`
                  <span class="wd2-premium">✦</span>
                `:''}
              </div>

              <strong>${esc(name(v))}</strong>

              <small>${
                trying?'Dicoba':
                selected?'Dipakai':
                locked?item.price+' PSC':'Dimiliki'
              }</small>
            </button>`;
          }).join('')}
        </div>

        ${!values.length?`
          <p class="wd2-empty">
            Tidak ada item pada kategori ini.
          </p>`:''}

        ${COLORS[tab]?`
          <section class="wd2-color-section">
            <div class="wd2-label">Warna</div>
            ${swatches(COLORS[tab])}
          </section>`:''}
      `;
    }

    function render(){
      const avatar=previewAvatar();

      root.innerHTML=`
        <div class="wd2-shell">

          <div class="wd-stage">
            <div class="wd-platform"></div>

            ${P.renderAvatar(avatar)}

            ${fitting?`
              <span class="wd2-try-badge">
                Pratinjau
              </span>`:''}
          </div>

          <div class="wd2-tools">
            <button type="button"
              data-wd-history="undo"
              aria-label="Urungkan"
              ${undo.length?'':'disabled'}>
              ↶
            </button>

            <button type="button"
              data-wd-history="redo"
              aria-label="Ulangi"
              ${redo.length?'':'disabled'}>
              ↷
            </button>

            <button type="button"
              class="wd2-shuffle" data-wd-random>
              Acak gaya
            </button>
          </div>

          ${fitting?`
            <div class="wd2-fitting">
              <div>
                <strong>${esc(fitting.item.name)}</strong>
                <small>${fitting.item.price} PSC</small>
              </div>

              <button type="button" data-wd-cancel>
                Lepas
              </button>

              <p>
                Preview saja. Beli melalui Studio Shop
                untuk menggunakan item ini.
              </p>
            </div>`:''}

          <div class="wd-tabs">
            ${Object.entries(LABELS).map(
              ([key,label])=>`
                <button type="button"
                  data-wd-tab="${key}"
                  data-active="${tab===key?1:0}"
                  aria-pressed="${tab===key}">
                  ${categoryIcon(key)}
                  <span>${label}</span>
                </button>`
            ).join('')}
          </div>

          ${tab==='looks'?collection():
            tab==='identity'?identity():options()}

        </div>`;
    }

    root.onclick=e=>{
      const t=e.target;

      const category=t.closest('[data-wd-tab]');

      if(category){
        tab=category.dataset.wdTab;
        filter='all';
        fitting=null;
        return render();
      }

      const f=t.closest('[data-wd-filter]');

      if(f){
        filter=f.dataset.wdFilter;
        fitting=null;
        return render();
      }

      if(t.closest('[data-wd-cancel]')){
        fitting=null;
        return render();
      }

      const look=t.closest('[data-wd-look]');

      if(look){
        const item=F.looks.find(
          l=>l.id===look.dataset.wdLook
        );

        if(item){
          return commit(()=>{
            state.avatar=F.apply(
              state.avatar,c,item.outfit,P.canUse
            );
          });
        }
      }

      const base=t.closest('[data-wd-base]');

      if(base&&c.options.base.includes(base.dataset.wdBase)){
        return commit(()=>{
          state.avatar.base=base.dataset.wdBase;
        });
      }

      const option=t.closest('[data-wd-option]');

      if(option){
        return select(tab,option.dataset.wdOption);
      }

      const color=t.closest('[data-wd-color]');

      if(color){
        return select(
          color.dataset.wdColor,color.dataset.value
        );
      }

      const history=t.closest('[data-wd-history]');

      if(history){
        const isUndo=history.dataset.wdHistory==='undo';
        const from=isUndo?undo:redo;
        const to=isUndo?redo:undo;

        if(!from.length)return;

        fitting=null;

        to.push(snapshot());
        state.avatar=from.pop();

        changed();
        return render();
      }

      if(t.closest('[data-wd-random]')){
        return commit(()=>{
          state.avatar=F.shuffle(
            state.avatar,c,P.canUse
          );
        });
      }
    };

    render();
  };
})();
