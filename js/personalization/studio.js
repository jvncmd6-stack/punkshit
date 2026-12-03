(function(){
  const P=window.PunkPersonalization;
  const API=window.PunkAPI;

  const labels={
    base:'Character Base',
    skin:'Skin Tone',
    hairColor:'Hair Color',
    hair:'Hairstyle',
    top:'Top',
    topColor:'Top Color',
    bottom:'Bottom',
    bottomColor:'Bottom Color',
    shoes:'Shoes',
    shoesColor:'Shoes Color',
    accessory:'Accessories',
    expression:'Expression'
  };

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  let workspace=null;

  function installStyle(){
    if(document.getElementById('ps-personalization-css'))return;

    const style=document.createElement('style');
    style.id='ps-personalization-css';

    style.textContent=`
      .ps-p-shell{
        position:fixed;inset:0;z-index:99999;
        background:#17191f;color:#f4f4f1;
        overflow:auto;overscroll-behavior:contain;
        font:inherit;color-scheme:dark;
      }
      .ps-p-content{
        width:min(100%,620px);margin:auto;
        padding:16px 16px 110px;
        box-sizing:border-box;
      }
      .ps-p-header{
        display:flex;align-items:center;
        justify-content:space-between;gap:12px;
      }
      .ps-p-shell button,.ps-p-shell select{
        background:#292d37;color:inherit;
        border:1px solid #ffffff16;
        border-radius:10px;padding:10px;
        font:inherit;font-size:12px;
      }
      .ps-p-shell button{
        cursor:pointer;font-weight:600;
      }
      .ps-p-shell button:disabled{opacity:.4}
      .ps-p-shell select{width:100%}
      .ps-p-shell button[data-active="1"]{
        background:#bdd96a;color:#20251b;
      }
      .ps-p-actions{
        display:flex;flex-wrap:wrap;
        gap:6px;margin:10px 0;
      }
      .ps-p-grid{
        display:grid;grid-template-columns:1fr 1fr;
        gap:10px;
      }
      .ps-p-grid label{
        display:grid;gap:5px;font-size:11px;
        color:#bdc0c9;
      }
      .ps-p-panel{
        padding:12px;border-radius:14px;
        background:#22252e;margin:12px 0;
      }
      .ps-p-note{
        font-size:11px;color:#a9aebc;
        line-height:1.5;
      }
      .ps-p-furniture{
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:8px;
      }
      .ps-p-furniture button{
        display:flex;align-items:center;
        flex-direction:column;gap:6px;min-width:0;
      }
      .ps-p-furniture button div{
        width:100%;height:75px;
      }
      .ps-p-furniture button span{
        color:#bdd96a;font-size:10px;
      }
      .ps-p-preview{
        height:270px;border-radius:18px;
        display:grid;place-items:center;
        background:radial-gradient(
          ellipse at center,#424c50,#262c33);
      }
      .ps-p-preview svg{max-width:180px}
      .ps-p-colors{
        display:flex;gap:8px;
        flex-wrap:wrap;padding:6px 0;
      }
      .ps-p-colors button{
        width:32px;height:32px;padding:0;
      }
      .ps-p-footer{
        position:fixed;bottom:0;left:0;right:0;
        padding:12px 16px calc(12px + env(safe-area-inset-bottom));
        background:#20232bee;
        display:flex;gap:8px;
        align-items:center;z-index:50;
      }
      .ps-p-footer span{
        flex:1;font-size:11px;color:#b7bdca;
      }
      .ps-p-footer button:last-child{
        background:#bdd96a;color:#20251b;
      }
      .ps-p-header h2{margin:4px 0}
    `;

    document.head.appendChild(style);
  }

  function avatarEditor(root,state,changed){
    const catalog=state.catalog;
    const avatar=state.avatar;

    function render(){
      root.innerHTML=`
        <div class="ps-p-preview">
          ${P.renderAvatar(avatar)}
        </div>

        <div class="ps-p-panel">
          <small>CHARACTER BASE</small>
          <div class="ps-p-actions">
            <button data-character-base="male"
              data-active="${avatar.base!=='female'?1:0}">
              Male
            </button>
            <button data-character-base="female"
              data-active="${avatar.base==='female'?1:0}">
              Female
            </button>
          </div>
        </div>

        <h4>Wardrobe</h4>
        <div class="ps-p-grid">
          ${Object.entries(catalog.options).filter(([key])=>key!=='base').map(([key,opts])=>`
            <label>${esc(labels[key]||key)}
              <select data-avatar-field="${key}">
                ${opts.filter(v=>P.canUse(catalog,key,v)).map(v=>`
                  <option value="${esc(v)}"
                    ${avatar[key]===v?'selected':''}>
                    ${esc(v)}
                  </option>`).join('')}
              </select>
            </label>`).join('')}
        </div>

        <h4>Color Palette</h4>
        ${Object.entries(catalog.palette).map(([key,colors])=>`
          <div class="ps-p-panel">
            <small>${esc(labels[key]||key)}</small>
            <div class="ps-p-colors">
              ${colors.filter(c=>P.canUse(catalog,key,c)).map(c=>`
                <button type="button"
                  aria-label="${esc(labels[key]||key)} ${esc(c)}"
                  data-avatar-color="${key}"
                  data-color="${c}"
                  style="background:${c};
                    outline:${avatar[key]===c?
                      '2px solid #fff':'none'};
                    outline-offset:2px">
                </button>`).join('')}
            </div>
          </div>`).join('')}

        <button type="button" data-avatar-random>
          Random Outfit
        </button>`;
    }

    root.onchange=e=>{
      const key=e.target.dataset.avatarField;
      if(!catalog.options[key])return;
      if(!catalog.options[key].includes(e.target.value))return;

      avatar[key]=e.target.value;
      changed();
      render();
    };

    root.onclick=e=>{
      const base=e.target.closest('[data-character-base]');

      if(base){
        avatar.base=base.dataset.characterBase;
        changed();
        render();
        return;
      }

      const color=e.target.closest('[data-avatar-color]');

      if(color){
        const key=color.dataset.avatarColor;
        const value=color.dataset.color;

        if(!catalog.palette[key]?.includes(value))return;

        avatar[key]=value;
        changed();
        render();
        return;
      }

      if(e.target.closest('[data-avatar-random]')){
        const opts={...catalog.options,...catalog.palette};

        Object.entries(opts).forEach(([key,values])=>{
          if(key==='base')return;
          values=values.filter(v=>P.canUse(catalog,key,v));
          avatar[key]=values[
            Math.floor(Math.random()*values.length)
          ];
        });

        changed();
        render();
      }
    };

    render();
  }

  P.openStudio=async function(initialTab='avatar'){
    if(workspace)return;

    installStyle();

    const shell=document.createElement('div');
    shell.className='ps-p-shell';
    workspace=shell;

    const oldOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';

    document.body.appendChild(shell);

    let dirty=false;
    let busy=false;
    let state=null;
    let original=null;
    let tab=initialTab==='room'?'room':'avatar';

    function close(force=false){
      if(busy && !force)return;

      if(dirty && !force &&
         !confirm('Tutup editor tanpa menyimpan perubahan?')){
        return;
      }

      shell.remove();
      workspace=null;
      document.body.style.overflow=oldOverflow;
    }

    shell.innerHTML=`
      <div class="ps-p-content">
        <div class="ps-p-header">
          <h2>Personal Studio</h2>
          <button type="button" data-studio-close>Close</button>
        </div>
        <p data-studio-status>Loading studio...</p>
      </div>`;

    shell.onclick=e=>{
      if(e.target.closest('[data-studio-close]'))close();
    };

    try{
      const [catalog,profile]=await Promise.all([
        API.get('/api/personalization/catalog'),
        API.get('/api/personalization/me')
      ]);

      if(workspace!==shell)return;

      original=JSON.parse(JSON.stringify(profile));

      state={
        ...JSON.parse(JSON.stringify(profile)),
        catalog
      };
    }catch(e){
      if(workspace===shell){
        shell.querySelector('[data-studio-status]')
          .textContent=e.message||'Studio tidak tersedia.';
      }
      return;
    }

    function status(text){
      const el=shell.querySelector('[data-save-status]');
      if(el)el.textContent=text;
    }

    function changed(){
      dirty=true;
      status('Unsaved changes');
    }

    function render(){
      shell.innerHTML=`
        <div class="ps-p-content">
          <div class="ps-p-header">
            <div>
              <small style="color:#bdd96a">
                PUNKSHIT.OS
              </small>
              <h2>Personal Studio</h2>
            </div>
            <button type="button" data-studio-close>Close</button>
          </div>

          <div class="ps-p-actions">
            <button type="button" data-studio-tab="avatar"
              data-active="${tab==='avatar'?1:0}">
              Avatar Studio
            </button>
            <button type="button" data-studio-tab="room"
              data-active="${tab==='room'?1:0}">
              My Room
            </button>
          </div>

          <div data-studio-extras></div>
<div data-studio-body></div>

          <div class="ps-p-footer">
            <span data-save-status>
              ${dirty?'Unsaved changes':'Ready'}
            </span>
            <button type="button" data-studio-reset>Reset</button>
            <button type="button" data-studio-save>Save</button>
          </div>
        </div>`;

      const body=shell.querySelector('[data-studio-body]');
      P.mountExtras(
        shell.querySelector('[data-studio-extras]'),
        state,tab,config=>{
          state[tab]=config;
          changed();
          render();
        },
        ()=>busy
      );


      if(tab==='avatar'){
        avatarEditor(body,state,changed);
      }else{
        P.mountRoom(body,state,changed);
      }
    }

    shell.onclick=async e=>{
      const t=e.target;

      if(t.closest('[data-studio-close]'))return close();
      if(busy)return;

      const switcher=t.closest('[data-studio-tab]');

      if(switcher){
        tab=switcher.dataset.studioTab;
        return render();
      }

      if(t.closest('[data-studio-reset]')){
        if(!confirm('Batalkan semua perubahan belum tersimpan?')){
          return;
        }

        state={
          ...JSON.parse(JSON.stringify(original)),
          catalog:state.catalog
        };

        dirty=false;
        return render();
      }

      if(t.closest('[data-studio-save]')){
        if(!dirty)return status('Already saved');

        busy=true;

        const button=shell.querySelector('[data-studio-save]');
        const body=shell.querySelector('[data-studio-body]');

        button.disabled=true;
        body.inert=true;
        status('Saving...');

        try{
          const result=await API.post(
            '/api/personalization/save',{
              avatar:state.avatar,
              room:state.room,
              revision:state.revision
            }
          );

          original=JSON.parse(JSON.stringify(result));

          state={
            ...JSON.parse(JSON.stringify(result)),
            catalog:state.catalog
          };

          dirty=false;
          render();
          status('Saved successfully');

          document.dispatchEvent(new CustomEvent(
            'punk-personalization-saved'
          ));
        }catch(err){
          status(err.message||'Save gagal.');
        }finally{
          busy=false;
          button.disabled=false;
          body.inert=false;
        }
      }
    };

    render();
  };
})();
