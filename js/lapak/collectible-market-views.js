(function(){
  'use strict';

  window.PunkCollectibleMarketViews=function(ctx){
    const P=ctx.P;
    const esc=ctx.esc;
    const button=ctx.button;

  function art(item){
    if(!item)return '';

    try{
      if(item.kind==='furniture'){
        return P.renderFurniture(item.value);
      }

      if(item.kind.startsWith('profile')){
        return window.PunkProfileCosmeticArt
          ?.art(item.id)||'';
      }

      if(['wall','floor'].includes(item.kind)){
        const color=/^#[a-f0-9]{6}$/i.test(item.color||'')
          ?item.color
          :item.value==='industrial'
            ?'#787d82':'#47362f';

        return `<svg viewBox="0 0 120 100">
          <path d="M10 8H110V64L60 94 10 64Z"
            fill="${item.kind==='wall'?color:'#b7b5ac'}"/>
          <path d="M10 64L60 42 110 64 60 94Z"
            fill="${item.kind==='floor'?color:'#ae8863'}"/>
          <path d="M60 8V42"
            stroke="#0002" stroke-width="2"/>
        </svg>`;
      }

      if(!ctx.profile?.avatar)return '';

      return P.renderAvatar({
        ...ctx.profile.avatar,
        [item.kind]:item.value
      });

    }catch{
      return '';
    }
  }

  function match(item,seller=''){
    return [
      item?.name,item?.collection,
      item?.kind,seller
    ].join(' ').toLowerCase()
      .includes(ctx.query.toLowerCase());
  }

  function empty(message){
    return `<div class="rs-empty">
      <strong>Belum ada koleksi</strong>
      <p>${esc(message)}</p>
    </div>`;
  }

  function card(item,info,action,id,disabled=false){
    return `<article class="rs-card">
      <div class="rs-art">${art(item)}</div>

      <div class="rs-copy">
        <small>${esc(item.collection||'Studio')}</small>
        <strong>${esc(item.name)}</strong>
        ${info}
        ${action?button(
          action.label,action.name,id,disabled
        ):''}
      </div>
    </article>`;
  }

  function content(){
    if(!ctx.state)return empty('Memuat koleksi...');

    if(ctx.mode==='market'){
      const rows=ctx.state.items.filter(r=>
        r.item&&match(r.item,r.sellerName)
      );

      return rows.length
        ?rows.map(r=>card(
          r.item,
          `<small>Dijual ${esc(r.sellerName)}</small>
          <b>${r.price} PSC</b>
          <small>Harga resmi ${r.item.price} PSC</small>`,
          {label:'Beli',name:'buy'},
          r.id,
          ctx.state.balance<r.price
        )).join('')
        :empty('Belum ada item resale yang tersedia.');
    }

    if(ctx.mode==='inventory'){
      const rows=ctx.state.inventory.filter(i=>match(i));

      return rows.length
        ?rows.map(i=>card(
          i,
          i.equipped
            ?'<small>Sedang dipakai atau tersimpan di preset.</small>'
            :`<small>Harga resmi ${i.price} PSC</small>`,
          {
            label:i.equipped?'Lepas item dulu':'Jual',
            name:'list'
          },
          i.id,
          i.equipped
        )).join('')
        :empty('Beli koleksi resmi untuk mulai berjualan.');
    }

    if(ctx.mode==='mine'){
      const rows=ctx.state.mine.filter(r=>
        r.item&&match(r.item)
      );

      return rows.length
        ?rows.map(r=>card(
          r.item,
          `<b>${r.price} PSC</b>
          <small>Aktif di etalase</small>`,
          {label:'Batalkan listing',name:'cancel'},
          r.id
        )).join('')
        :empty('Lu belum mempunyai listing aktif.');
    }

    const rows=ctx.state.history.filter(r=>
      r.item&&match(r.item,r.sellerName)
    );

    return rows.length
      ?rows.map(r=>{
        const sold=r.sellerId===ctx.account;

        return card(
          r.item,
          `<small>${sold?'Terjual':'Dibeli'}</small>
          <b>${sold?'+':'-'}${
            sold?r.price-r.fee:r.price
          } PSC</b>
          <small>${
            esc(new Date(r.createdAt)
              .toLocaleDateString('id-ID'))
          }</small>`,
          null,r.id
        );
      }).join('')
      :empty('Belum ada transaksi koleksi.');
  }


    return {art,content};
  };
})();
