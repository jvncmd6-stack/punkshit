(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const P=window.PunkPersonalization;
  const THEMES={
    signature:{
      name:'Signature Collection',
      bg:'#eee8db',
      accent:'#354b3d',
      text:'#314239'
    },
    editorial:{
      name:'Editorial Film',
      bg:'#e4d7c3',
      accent:'#bca88e',
      text:'#3a332b'
    },
    original:{
      name:'Punkshit Original',
      bg:'#172e70',
      accent:'#e7d851',
      text:'#fff6de'
    },
    street:{
      name:'Street Culture',
      bg:'#343943',
      accent:'#d6dd88',
      text:'#f5f0e5'
    },
    vintage:{
      name:'Vintage Film',
      bg:'#aa9177',
      accent:'#f3e2c5',
      text:'#302920'
    },
    midnight:{
      name:'Midnight Club',
      bg:'#181e36',
      accent:'#939fd8',
      text:'#f5f5ff'
    },
    aero:{
      name:'Frutiger Aero',
      bg:'#a1d3e4',
      accent:'#e1f7b9',
      text:'#213b48'
    },
    soft:{
      name:'Soft Memories',
      bg:'#d9bac9',
      accent:'#f5e0c7',
      text:'#593d50'
    },
    monochrome:{
      name:'Monochrome',
      bg:'#292929',
      accent:'#dddddd',
      text:'#ffffff'
    }
  };
  const FORMATS={
    square:[1080,1080],
    portrait:[1080,1350],
    story:[1080,1920],
    strip:[600,1800]
  };
  let overlay=null;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  })[c]);
  function avatarImage(config){
    return new Promise((resolve,reject)=>{
      const svg=P.renderAvatar(config);
      const blob=new Blob([svg],{
        type:'image/svg+xml;charset=utf-8'
      });
      const url=URL.createObjectURL(blob);
      const img=new Image();
      img.onload=()=>{
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror=()=>{
        URL.revokeObjectURL(url);
        reject(new Error('Avatar rendering failed.'));
      };
      img.src=url;
    });
  }
  function drawAvatar(ctx,img,x,y,w,h){
    const ratio=Math.min(
      w/img.width,h/img.height
    );
    const width=Math.round(img.width*ratio);
    const height=Math.round(img.height*ratio);
    ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality="high";
    ctx.drawImage(
      img,
      Math.round(x+(w-width)/2),
      Math.round(y+h-height),
      width,height
    );
  }
  function drawText(ctx,value,x,y,size,color,align='center'){
    ctx.fillStyle=color;

    ctx.font=`500 ${size}px Georgia,serif`;

    ctx.textAlign=align;
    ctx.fillText(value,x,y);
  }
  async function open(sessionId=''){
    if(overlay)return;
    const owner=String(C.S.user?.id||'');
    const root=document.createElement('div');
    overlay=root;
    root.style.cssText=`
      position:fixed;inset:0;z-index:100000;
      background:#191b21;color:#f5f2ea;
      overflow:auto;color-scheme:dark`;
    root.innerHTML=`
      <style>
        .pc-wrap{
          max-width:650px;margin:auto;
          padding:18px 16px 60px
        }
        .pc-panel{
          background:#272b34;
          border-radius:14px;
          padding:14px;margin:12px 0
        }
        .pc-grid{
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:10px
        }
        .pc-wrap label{
          font-size:11px;opacity:.8
        }
        .pc-wrap input,.pc-wrap select{
          width:100%;box-sizing:border-box;
          background:#343944;color:white;
          border:0;border-radius:9px;
          padding:12px;margin:6px 0 10px
        }
        .pc-wrap button{
          border:0;border-radius:10px;
          background:#bdd96a;color:#20251b;
          padding:11px;font-weight:800
        }
        .pc-wrap canvas{
          display:block;width:100%;height:auto;
          max-height:520px;object-fit:contain;
          image-rendering:auto
        }
      </style>
      <div class="pc-wrap">
        <div style="display:flex;align-items:center;
          justify-content:space-between">
          <div>
            <small>PUNKSHIT CREATIVE LAB</small>
            <h2 style="margin:5px 0">Photobooth</h2>
          </div>
          <button data-pc-close>Close</button>
        </div>
        <div class="pc-panel">
          <canvas data-pc-canvas></canvas>
        </div>
        <div class="pc-panel">
          <div class="pc-grid">
            <div>
              <label>Photo Mode</label>
              <select data-pc-mode>
                <option value="solo">Solo</option>
                <option value="duo">Duo</option>
              </select>
            </div>
            <div>
              <label>Format</label>
              <select data-pc-format>
                <option value="square">Square</option>
                <option value="portrait">Portrait 4:5</option>
                <option value="story">Story 9:16</option>
                <option value="strip">Photostrip</option>
              </select>
            </div>
          </div>
          <label>Theme</label>
          <select data-pc-theme>
            ${Object.entries(THEMES).map(([k,v])=>
              `<option value="${k}">${esc(v.name)}</option>`
            ).join('')}
          </select>
          <label>Caption</label>
          <input data-pc-caption maxlength="32"
            value="PUNKSHIT CREW">
          <label>
            <input type="checkbox" data-pc-brand
              checked style="width:auto">
            Show Punkshit branding
          </label>
        </div>
        <div class="pc-panel" data-pc-duo hidden>
          <h3 style="margin-top:0">Second Character</h3>
          <p style="font-size:11px">
            ${sessionId
              ?'Avatar member asli dengan persetujuan sesi.'
              :'Karakter kedua adalah avatar custom, bukan data member lain.'}
          </p>
          <div data-pc-options></div>
          <button data-pc-random>
            Random Outfit
          </button>
        </div>
        <button data-pc-save style="width:100%" disabled>
          Export HD PNG
        </button>
        <p data-pc-status style="font-size:12px"></p>
      </div>`;
    document.body.appendChild(root);
    const $=s=>root.querySelector(s);
    const canvas=$('[data-pc-canvas]');
    const ctx=canvas.getContext('2d');
    let avatar=null;
    let second=null;
    let catalog=null;
    let revision=0;
    let ready=false;
    function active(){
      return overlay===root &&
        owner===String(C.S.user?.id||'');
    }
    function status(v){
      $('[data-pc-status]').textContent=v;
    }
    function options(){
      const keys=[
        'base','hair','top','bottom',
        'shoes','accessory','expression'
      ];
      $('[data-pc-options]').innerHTML=keys.map(k=>`
        <label>${esc(k.toUpperCase())}</label>
        <select data-pc-option="${k}">
          ${(catalog.options[k]||[]).filter(v=>
            !P.canUse || P.canUse(catalog,k,v)
          ).map(v=>`
            <option value="${esc(v)}"
              ${second[k]===v?'selected':''}>
              ${esc(v.replace(/_/g,' '))}
            </option>`).join('')}
        </select>
      `).join('');
    }
    async function render(){
      if(!avatar || !active())return;
      const token=++revision;
      ready=false;
      $('[data-pc-save]').disabled=true;
      const theme=THEMES[$('[data-pc-theme]').value];
      const format=$('[data-pc-format]').value;
      const duo=$('[data-pc-mode]').value==='duo';
      $('[data-pc-duo]').hidden=!duo;
      try{
        const images=await Promise.all([
          avatarImage(avatar),
          duo?avatarImage(second):Promise.resolve(null)
        ]);
        if(token!==revision || !active())return;
        const [W,H]=FORMATS[format];
        canvas.width=W;
        canvas.height=H;
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality="high";
        ctx.fillStyle=theme.bg;
        ctx.fillRect(0,0,W,H);
        const margin=W*.06;
        const gap=W*.025;
        const count=format==='strip'?3:1;
        const top=H*.13;
        const bottom=H*.12;
        const sceneH=(H-top-bottom-gap*(count-1))/count;
        for(let i=0;i<count;i++){
          const y=top+i*(sceneH+gap);
          const sceneW=W-margin*2;
          const light=ctx.createRadialGradient(
            margin+sceneW*.44,y+sceneH*.25,5,
            margin+sceneW*.5,y+sceneH*.5,sceneW*.75
          );

          light.addColorStop(0,theme.accent);
          light.addColorStop(1,theme.bg);

          ctx.fillStyle=light;
          ctx.fillRect(margin,y,sceneW,sceneH);

          ctx.fillStyle='#00000013';

          ctx.beginPath();
          ctx.ellipse(
            W/2,y+sceneH*.88,
            sceneW*.30,sceneH*.023,
            0,0,Math.PI*2
          );
          ctx.fill();

          if(duo){
            drawAvatar(
              ctx,images[0],
              margin+sceneW*.04,
              y+sceneH*.07,
              sceneW*.48,
              sceneH*.82
            );
            drawAvatar(
              ctx,images[1],
              margin+sceneW*.48,
              y+sceneH*.07,
              sceneW*.48,
              sceneH*.82
            );
          }else{
            drawAvatar(
              ctx,images[0],
              margin+sceneW*.15,
              y+sceneH*.04,
              sceneW*.7,
              sceneH*.85
            );
          }
        }
        drawText(
          ctx,
          $('[data-pc-caption]').value.slice(0,32),
          W/2,H*.075,
          Math.floor(W*.037),
          theme.text
        );
        if($('[data-pc-brand]').checked){
          drawText(
            ctx,'PUNKSHIT.OS / PHOTO LAB',
            W/2,H*.96,
            Math.floor(W*.024),theme.text
          );
        }
        ready=true;
        $('[data-pc-save]').disabled=false;
        status('Photo ready.');
      }catch(err){
        if(active() && token===revision){
          status(err.message);
        }
      }
    }
    root.addEventListener('change',e=>{
      if(!avatar)return;
      if(e.target.dataset.pcOption && !sessionId){
        second[e.target.dataset.pcOption]=e.target.value;
      }
      render();
    });
    $('[data-pc-caption]').addEventListener('input',render);
    root.onclick=async e=>{
      if(e.target.closest('[data-pc-close]')){
        revision++;
        root.remove();
        overlay=null;
        return;
      }
      if(e.target.closest('[data-pc-random]') && second && !sessionId){
        for(const [k,values] of Object.entries(catalog.options)){
          if(k==='base')continue;
          const choices=values.filter(v=>
            !P.canUse || P.canUse(catalog,k,v)
          );
          if(choices.length){
            second[k]=choices[
              Math.floor(Math.random()*choices.length)
            ];
          }
        }
        options();
        render();
      }
      if(e.target.closest('[data-pc-save]') && ready){
        if(sessionId){
          try{
            await API.get(
              '/api/personalization/social/session/'+
              encodeURIComponent(sessionId)
            );
          }catch(err){
            ready=false;
            $('[data-pc-save]').disabled=true;
            status('Sesi telah dibatalkan atau kedaluwarsa.');
            return;
          }
        }

        if(!active()||!ready)return;

        const exportRevision=revision;

        canvas.toBlob(blob=>{
          if(!blob || !active() || revision!==exportRevision)return;
          const url=URL.createObjectURL(blob);
          const a=document.createElement('a');
          a.href=url;
          a.download='punkshit-photo-'+Date.now()+'.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(()=>URL.revokeObjectURL(url),30000);
        },'image/png');
      }
    };
    try{
      status('Loading wardrobe...');
      const [me,cat]=await Promise.all([
        API.get('/api/personalization/me'),
        API.get('/api/personalization/catalog')
      ]);
      if(!active())return;
      avatar=me.avatar;
      catalog=cat;
      second={
        ...avatar,
        base:avatar.base==='female'?'male':'female',
        hair:avatar.base==='female'?'messy':'long'
      };
      if(sessionId){
        const session=await API.get(
          '/api/personalization/social/session/'+
          encodeURIComponent(sessionId)
        );

        if(!active())return;

        if(session.kind!=='photo'){
          throw new Error('Sesi foto tidak tersedia.');
        }

        avatar=session.avatar;
        second=session.peerAvatar;

        $('[data-pc-mode]').value='duo';
        $('[data-pc-mode]').disabled=true;

        $('[data-pc-options]').textContent=
          'Partner: '+session.peer.name;

        $('[data-pc-random]').hidden=true;

      }else{
        options();
      }

      await render();
    }catch(e){
      if(active())status(e.message||'Studio unavailable.');
    }
  }
  P.openCreativeStudio=open;
  const previous=C.Views.markas;
  if(typeof previous==='function'){
    C.Views.markas=function(){
      return previous.apply(this,arguments)+`
        <button type="button" class="cr-markas-entry"
          data-open-creative-hub>
          <span>
            <strong>Creative Studio</strong>
            <small>Photo, profile & personal collection</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>`;
    };
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-creative-studio]')){
      open();
    }
  });
})();
