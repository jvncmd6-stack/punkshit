(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const A=window.PunkProfileCosmeticArt;
  const esc=C.esc;

  let generation=0;

  async function open(preselect=''){
    const token=++generation;
    const owner=String(C.S.user?.id||'');

    if(!owner)return;

    C.sheet('<section data-pc-loading>'+
      '<h2>Dekorasi profil</h2>'+
      '<p>Memuat koleksi...</p></section>');

    const current=()=>token===generation&&
      owner===String(C.S.user?.id||'');

    try{
      const [shop,me]=await Promise.all([
        API.get('/api/personalization/shop'),
        API.get('/api/living-profile/me')
      ]);

      if(!current()||
         !document.querySelector('#sh.open [data-pc-loading]')){
        return;
      }

      const items=shop.items.filter(i=>
        shop.owned.includes(i.id)&&
        ['profileDecor','profileEmote'].includes(i.kind)
      );

      const settings={
        left:'',right:'',emote:'',motion:'walk',
        ...me.cosmetics
      };

      const picked=items.find(i=>i.id===preselect);

      if(picked?.kind==='profileEmote'){
        settings.emote=picked.id;
      }

      if(picked?.kind==='profileDecor'&&
         settings.right!==picked.id){
        settings.left=picked.id;
      }

      function options(kind,value){
        return '<option value="">Tidak dipasang</option>'+
          items.filter(i=>i.kind===kind)
            .map(i=>`<option value="${esc(i.id)}"
              ${value===i.id?'selected':''}>
              ${esc(i.name)}
            </option>`).join('');
      }

      C.sheet(`<section class="pcos-settings"
        data-pcos-editor>

        <h2>Dekorasi profil</h2>
        <p>Atur tempat nongkrong karakter lu.</p>

        <div class="pcos-preview">
          <div data-pcos-preview="left"></div>
          <div data-pcos-preview="right"></div>
        </div>

        <label>Dekorasi kiri
          <select name="left">
            ${options('profileDecor',settings.left)}
          </select>
        </label>

        <label>Dekorasi kanan
          <select name="right">
            ${options('profileDecor',settings.right)}
          </select>
        </label>

        <label>Emote saat disentuh
          <select name="emote">
            ${options('profileEmote',settings.emote)}
          </select>
        </label>

        <label>Aktivitas avatar
          <select name="motion">
            <option value="walk"
              ${settings.motion==='walk'?'selected':''}>
              Jalan-jalan
            </option>
            <option value="idle"
              ${settings.motion==='idle'?'selected':''}>
              Nongkrong
            </option>
          </select>
        </label>

        <button class="btn" data-pcos-save>
          Simpan tampilan
        </button>

        <p role="status" data-pcos-status></p>

        <button class="btn b2" data-pcos-shop>
          Lihat koleksi di Lapak
        </button>
      </section>`);

      const root=document.querySelector(
        '#sh.open [data-pcos-editor]'
      );

      if(!root)return;

      const read=()=>Object.fromEntries(
        [...root.querySelectorAll('select')]
          .map(el=>[el.name,el.value])
      );

      function preview(){
        const selected=read();

        for(const side of ['left','right']){
          root.querySelector(
            '[data-pcos-preview="'+side+'"]'
          ).innerHTML=A.art(selected[side]);
        }
      }

      root.onchange=preview;
      preview();

      root.onclick=async e=>{
        const b=e.target.closest('button');

        if(!b||!current()||b.disabled)return;

        if(b.hasAttribute('data-pcos-shop')){
          C.shut();
          window.PunkStudioCollection?.open();
          return;
        }

        if(!b.hasAttribute('data-pcos-save'))return;

        b.disabled=true;

        const status=root.querySelector(
          '[data-pcos-status]'
        );

        try{
          await API.post(
            '/api/living-profile/cosmetics',read()
          );

          if(!current()||!root.isConnected)return;

          status.textContent='Tampilan tersimpan.';

          document.dispatchEvent(
            new Event('punk-profile-cosmetics-saved')
          );

        }catch(err){
          status.textContent=err.message;
        }finally{
          b.disabled=false;
        }
      };

    }catch(err){
      if(current()&&document.querySelector(
        '#sh.open [data-pc-loading]'
      )){
        C.sheet('<h2>Dekorasi profil</h2><p>'+
          esc(err.message)+'</p>');
      }
    }
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-profile-cosmetics]')){
      open();
    }
  });

  window.PunkProfileCosmetics={open};
})();
