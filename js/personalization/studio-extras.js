(function(){
  const P=window.PunkPersonalization;
  const API=window.PunkAPI;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  function inner(svg){
    return svg.replace(/^<svg[^>]*>/,'')
      .replace(/<\/svg>\s*$/,'');
  }

  function picture(state,kind){
    if(kind==='avatar'){
      return P.renderAvatar(state.avatar);
    }

    const r=state.room;
    const c=state.catalog;

    let art=`
      <rect width="480" height="320"
        fill="${c.walls[r.wall]}"/>
      <rect y="138" width="480" height="182"
        fill="${c.floors[r.floor]}"/>
      <rect y="138" width="480" height="5"
        fill="#584c43"/>`;

    for(let y=162;y<320;y+=24){
      art+=`<path d="M0 ${y}H480"
        stroke="#000" opacity=".12"/>`;
    }

    const items=[...r.items].sort((a,b)=>a.z-b.z);

    const avatar={
      type:'avatar',x:252,y:224,z:17,
      scale:1,rotation:0
    };

    items.push(avatar);
    items.sort((a,b)=>a.z-b.z);

    for(const i of items){
      if(i.type==='avatar'){
        art+=`<g transform="translate(217 165)
          scale(1.16)">
          ${inner(P.renderAvatar(state.avatar))}
        </g>`;
        continue;
      }

      const f=c.furniture.find(x=>x.id===i.type);
      if(!f)continue;

      const scale=Math.min(
        f.w/120,f.h/100
      )*i.scale;

      art+=`<g transform="translate(${i.x} ${i.y})
        rotate(${i.rotation})
        scale(${scale})
        translate(-60 -50)">
        ${inner(P.renderFurniture(i.type))}
      </g>`;
    }

    if(r.lighting==='night'){
      art+=`<rect width="480" height="320"
        fill="#14234e" opacity=".33"/>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 320">
      ${art}</svg>`;
  }

  async function makePNG(state,kind){
    const svg=picture(state,kind);

    const url=URL.createObjectURL(
      new Blob([svg],{type:'image/svg+xml'})
    );

    try{
      const img=new Image();
      img.src=url;
      await img.decode();

      const canvas=document.createElement('canvas');

      canvas.width=kind==='room'?1440:768;
      canvas.height=kind==='room'?960:1152;

      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingEnabled=false;

      ctx.drawImage(
        img,0,0,canvas.width,canvas.height
      );

      return await new Promise((resolve,reject)=>{
        canvas.toBlob(
          blob=>blob?resolve(blob):
            reject(new Error('Export gagal.')),
          'image/png'
        );
      });
    }finally{
      URL.revokeObjectURL(url);
    }
  }

  async function photo(state,kind){
    const overlay=document.createElement('div');
    overlay.className='ps-p-shell';
    overlay.style.zIndex='100000';

    overlay.innerHTML=`
      <div class="ps-p-content">
        <div class="ps-p-header">
          <h2>Photo Mode</h2>
          <button data-photo-close>Close</button>
        </div>
        <div style="margin:24px 0;text-align:center"
          data-photo-preview>Rendering...</div>
        <button data-photo-save disabled>
          Save PNG
        </button>
        <p class="ps-p-note" data-photo-status></p>
      </div>`;

    document.body.appendChild(overlay);

    let url=null;

    function close(){
      if(url)URL.revokeObjectURL(url);
      overlay.remove();
    }

    overlay.querySelector('[data-photo-close]')
      .onclick=close;

    try{
      const blob=await makePNG(state,kind);

      if(!overlay.isConnected)return;

      url=URL.createObjectURL(blob);

      const img=document.createElement('img');

      img.src=url;
      img.style.cssText=
        'max-width:100%;max-height:60vh;object-fit:contain';

      overlay.querySelector('[data-photo-preview]')
        .replaceChildren(img);

      const save=overlay.querySelector('[data-photo-save]');

      save.disabled=false;

      save.onclick=()=>{
        const a=document.createElement('a');

        a.href=url;
        a.download='punkshit-'+kind+'-'+Date.now()+'.png';

        document.body.appendChild(a);
        a.click();
        a.remove();

        overlay.querySelector('[data-photo-status]')
          .textContent='Jika download tidak muncul, coba buka melalui browser.';
      };
    }catch(e){
      if(overlay.isConnected){
        overlay.querySelector('[data-photo-preview]')
          .textContent=e.message||'Photo export gagal.';
      }
    }
  }

  P.mountExtras=function(root,state,kind,apply,isBusy){
    let items=[];
    let busy=false;

    root.innerHTML=`
      <div class="ps-p-actions">
        <button data-extra="presets">My Presets</button>
        <button data-extra="photo">Photo Mode</button>
      </div>
      <div data-presets-panel hidden></div>`;

    const panel=root.querySelector('[data-presets-panel]');

    function status(v){
      const el=panel.querySelector('[data-preset-status]');
      if(el)el.textContent=v;
    }

    function render(){
      const list=items.filter(i=>i.kind===kind);

      panel.innerHTML=`
        <div class="ps-p-panel">
          <strong>
            ${kind==='avatar'?'Outfit':'Room'} Presets
          </strong>

          ${Array.from({length:5},(_,n)=>{
            const slot=n+1;
            const item=list.find(i=>i.slot===slot);

            return `<div style="padding:10px 0">
              <small>SLOT ${slot}</small>
              <div style="margin:4px 0">
                ${item?esc(item.name):'Empty'}
              </div>

              <div class="ps-p-actions">
                <button data-preset="save"
                  data-slot="${slot}">
                  ${item?'Overwrite':'Save Current'}
                </button>

                ${item?`
                  <button data-preset="load"
                    data-slot="${slot}">Apply</button>
                  <button data-preset="delete"
                    data-slot="${slot}">Delete</button>
                `:''}
              </div>
            </div>`;
          }).join('')}

          <p class="ps-p-note" data-preset-status></p>
        </div>`;
    }

    async function reload(){
      const result=await API.get(
        '/api/personalization/presets'
      );

      items=result.items||[];
      render();
    }

    root.onclick=async e=>{
      if(busy || isBusy())return;

      const extra=e.target.closest('[data-extra]');

      if(extra?.dataset.extra==='photo'){
        return photo(state,kind);
      }

      if(extra?.dataset.extra==='presets'){
        panel.hidden=!panel.hidden;

        if(panel.hidden)return;

        busy=true;
        panel.textContent='Loading presets...';

        try{
          await reload();
        }catch(err){
          panel.textContent=err.message||'Load gagal.';
        }finally{
          busy=false;
        }
        return;
      }

      const b=e.target.closest('[data-preset]');
      if(!b)return;

      const slot=Number(b.dataset.slot);
      const action=b.dataset.preset;
      const item=items.find(
        i=>i.kind===kind && i.slot===slot
      );

      if(action==='load' && item){
        if(confirm('Terapkan preset ini ke editor?')){
          apply(JSON.parse(JSON.stringify(item.config)));
        }
        return;
      }

      if(action==='delete' &&
         !confirm('Hapus preset ini?'))return;

      const payload={action,kind,slot};

      if(action==='save'){
        if(item && !confirm('Timpa preset lama?'))return;

        const name=prompt(
          'Nama preset',item?.name||'Preset '+slot
        );

        if(!name?.trim())return;

        payload.name=name.trim();
        payload.config=state[kind];
      }

      busy=true;
      status('Processing...');

      try{
        await API.post('/api/personalization/presets',payload);
        await reload();
        status('Done');
      }catch(err){
        status(err.message||'Request gagal.');
      }finally{
        busy=false;
      }
    };
  };
})();
