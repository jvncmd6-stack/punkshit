(function(){
  const P=window.PunkPersonalization;

  const LABELS={
    hair:'Hair',
    top:'Tops',
    bottom:'Bottoms',
    shoes:'Shoes',
    accessory:'Accessories',
    expression:'Face'
  };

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

  P.mountWardrobe=function(root,state,changed){
    const c=state.catalog;
    let tab='hair';
    let masterPreview=false;

    const undo=[];
    const redo=[];

    function snapshot(){
      return JSON.parse(JSON.stringify(state.avatar));
    }

    function commit(fn){
      undo.push(snapshot());

      if(undo.length>30)undo.shift();

      redo.length=0;

      fn();
      masterPreview=false;

      changed();
      render();
    }

    function allowed(key,value){
      return P.canUse(c,key,value);
    }

    function swatches(key){
      return `<div class="ps-p-colors">
        ${(c.palette[key]||[]).filter(v=>allowed(key,v))
          .map(v=>`
          <button type="button"
            aria-label="${esc(key+' '+v)}"
            data-wd-color="${esc(key)}"
            data-value="${esc(v)}"
            style="background:${esc(v)};
            outline:${state.avatar[key]===v
              ?'2px solid white':'none'};
            outline-offset:2px">
          </button>`).join('')}
      </div>`;
    }

    function render(){
      const a=state.avatar;

      root.innerHTML=`
        <style>
          .wd-tabs{
            display:flex;gap:6px;
            overflow-x:auto;padding:8px 0;
          }
          .wd-tabs button{
            flex:0 0 auto;
            white-space:nowrap;
          }
          .wd-grid{
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:8px;margin-top:10px;
          }
          .wd-grid button{
            min-width:0;
            padding:6px!important;
            overflow:hidden;
          }
          .wd-thumb{
            height:100px;
            background:#161a22;
            border-radius:8px;
            margin-bottom:6px;
            overflow:hidden;
          }
          .wd-thumb svg{
            display:block;width:100%;height:100%;
          }
          .wd-grid small{
            display:block;
            overflow-wrap:anywhere;
            font-size:10px;
          }
          .wd-stage{
            position:relative;
            display:grid;place-items:center;
            height:300px;
            background:radial-gradient(
              ellipse at center,#424c50,#242831);
            border-radius:16px;
            overflow:hidden;
          }
          .wd-stage svg{
            max-width:210px;
            max-height:280px;
            position:relative;
            z-index:1;
          }
          .wd-platform{
            position:absolute;
            bottom:8px;left:25%;right:25%;
            height:24px;background:#10151b66;
            border-radius:50%;
          }
        </style>


        <div class="wd-version">
          <button type="button" data-wd-version="outfit"
            data-active="${!masterPreview?1:0}">
            My Outfit
          </button>

          <button type="button" data-wd-version="master"
            data-active="${masterPreview?1:0}">
            Master V4
          </button>
        </div>

        <div class="wd-stage">
          <div class="wd-platform"></div>
          ${masterPreview?P.renderMasterPreview(a.base):P.renderAvatar(a)}
        </div>


        ${masterPreview?`
          <p class="wd-master-note">
            Master V4 — preview desain dasar.
            Outfit tersimpan tidak berubah.
          </p>`:''}

        <div class="ps-p-actions"
          style="justify-content:space-between">

          <div class="ps-p-actions" style="margin:0">
            <button data-wd-base="male"
              data-active="${a.base==='male'?1:0}">
              Male
            </button>

            <button data-wd-base="female"
              data-active="${a.base==='female'?1:0}">
              Female
            </button>
          </div>

          <div class="ps-p-actions" style="margin:0">
            <button data-wd-history="undo"
              ${undo.length?'':'disabled'}>↶</button>

            <button data-wd-history="redo"
              ${redo.length?'':'disabled'}>↷</button>

            <button data-wd-random>Shuffle</button>
          </div>
        </div>

        <div class="ps-p-panel">
          <small>SKIN TONE</small>
          ${swatches('skin')}
        </div>

        <div class="wd-tabs">
          ${Object.entries(LABELS).map(([key,label])=>`
            <button data-wd-tab="${key}"
              data-active="${tab===key?1:0}">
              ${label}
            </button>`).join('')}
        </div>

        <div class="wd-grid">
          ${(c.options[tab]||[]).filter(v=>allowed(tab,v))
            .map(v=>`
            <button data-wd-option="${esc(v)}"
              data-active="${a[tab]===v?1:0}">

              <div class="wd-thumb">
                ${P.renderWardrobeThumbnail({...a,[tab]:v},tab)}
              </div>

              <small>${esc(v.replace(/_/g,' '))}</small>
            </button>`).join('')}
        </div>

        ${COLORS[tab]?`
          <div class="ps-p-panel">
            <small>COLOR PALETTE</small>
            ${swatches(COLORS[tab])}
          </div>`:''}
      `;
    }

    root.onclick=e=>{
      const t=e.target;

      const version=t.closest('[data-wd-version]');

      if(version){
        masterPreview=version.dataset.wdVersion==='master';
        return render();
      }


      const category=t.closest('[data-wd-tab]');

      if(category){
        tab=category.dataset.wdTab;
        return render();
      }

      const base=t.closest('[data-wd-base]');

      if(base){
        return commit(()=>{
          state.avatar.base=base.dataset.wdBase;
        });
      }

      const option=t.closest('[data-wd-option]');

      if(option){
        const value=option.dataset.wdOption;

        if(c.options[tab]?.includes(value) &&
           allowed(tab,value)){
          return commit(()=>{
            state.avatar[tab]=value;
          });
        }
      }

      const color=t.closest('[data-wd-color]');

      if(color){
        const key=color.dataset.wdColor;
        const value=color.dataset.value;

        if(c.palette[key]?.includes(value) &&
           allowed(key,value)){
          return commit(()=>{
            state.avatar[key]=value;
          });
        }
      }

      const history=t.closest('[data-wd-history]');

      if(history){
        const isUndo=history.dataset.wdHistory==='undo';

        const from=isUndo?undo:redo;
        const to=isUndo?redo:undo;

        if(!from.length)return;

        to.push(snapshot());
        state.avatar=from.pop();

        changed();
        return render();
      }

      if(t.closest('[data-wd-random]')){
        return commit(()=>{
          for(const [key,list] of Object.entries({
            ...c.options,...c.palette
          })){
            if(key==='base')continue;

            const values=list.filter(v=>allowed(key,v));

            if(values.length){
              state.avatar[key]=values[
                Math.floor(Math.random()*values.length)
              ];
            }
          }
        });
      }
    };

    render();
  };
})();
