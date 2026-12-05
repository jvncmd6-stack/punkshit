(function(){
  const P=window.PunkPersonalization;
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const S=C.S;

  if(P.integrationBound)return;
  P.integrationBound=true;

  const cache={
    owner:'',profile:null,catalog:null,
    loading:false,error:'',request:0
  };

  const identity=()=>String(S.user?.id||'');

  function sync(){
    if(cache.owner!==identity()){
      Object.assign(cache,{
        owner:identity(),profile:null,catalog:null,
        loading:false,error:'',
        request:cache.request+1
      });
    }
  }

  function refresh(){
    if(['markas','gue'].includes(S.curApp)){
      C.refresh();
    }
  }

  async function load(force=false){
    sync();

    if(!identity() || cache.loading)return;
    if(cache.profile && !force)return;

    const token=++cache.request;
    const owner=identity();

    cache.loading=true;
    cache.error='';

    try{
      const [profile,catalog]=await Promise.all([
        API.get('/api/personalization/me'),
        API.get('/api/personalization/catalog')
      ]);

      if(token!==cache.request || owner!==identity())return;

      cache.profile=profile;
      cache.catalog=catalog;

    }catch(err){
      if(token===cache.request && owner===identity()){
        cache.error='Studio belum tersedia.';
      }
    }finally{
      if(token===cache.request && owner===identity()){
        cache.loading=false;
        refresh();
      }
    }
  }

  function button(label,tab){
    return `<button type="button"
      data-personal-studio="${tab}"
      style="background:#bdd96a;color:#20251b;
      font-weight:800;border:0;border-radius:12px;
      padding:10px 14px;font-size:12px;
      cursor:pointer;width:100%">
      ${label}
    </button>`;
  }

  function roomCard(){
    sync();

    if(!cache.profile && !cache.loading && !cache.error){
      load();
    }

    return `<section class="grp" style="
      margin:12px 0;padding:12px;border-radius:18px">

      <div style="display:flex;align-items:center;
        justify-content:space-between;margin-bottom:12px">
        <div>
          <small style="opacity:.65;letter-spacing:1px">
            PERSONAL SPACE
          </small>
          <h3 style="margin:4px 0">My Room</h3>
        </div>
        <small style="opacity:.65">PRIVATE</small>
      </div>

      ${cache.profile && cache.catalog?
        `<div style="pointer-events:none">
          ${P.roomScene(
            cache.profile.room,
            cache.catalog,
            cache.profile.avatar,
            ''
          )}
        </div>`:
        `<p style="opacity:.65;font-size:12px">
          ${cache.error||'Loading your room...'}
        </p>`}

      <p style="font-size:11px;opacity:.65">
        A little space of your own.
      </p>

      ${button('Decorate Room','room')}
    </section>`;
  }

  function avatarCard(){
    sync();

    if(!cache.profile&&!cache.loading&&!cache.error){
      load();
    }

    return `<section class="lp-corner">

      <div class="lp-corner-head">
        <div>
          <h3>Personal Corner</h3>
          <small>Ruang pribadi lu</small>
        </div>
        <button type="button"
          data-personal-studio="avatar">Atur avatar</button>
      </div>

      <div class="lp-corner-scene">
        ${cache.profile&&cache.catalog?
          P.roomScene(
            cache.profile.room,
            cache.catalog,
            cache.profile.avatar,
            ''
          ):
          `<p class="lp-corner-status">
            ${cache.error||'Memuat ruang pribadi...'}
          </p>`}
      </div>

      <div class="lp-corner-companion"
        data-lp-companion hidden></div>

      <div class="lp-corner-footer">
        <button data-lp-companion-settings>
          Atur companion
        </button>
        <button type="button"
          data-personal-studio="room">Atur ruangan</button>
      </div>

    </section>`;
  }

  const markas=C.Views.markas;
  const profile=C.Views.gue;

  if(typeof markas==='function'){
    C.Views.markas=function(){
      return markas.apply(this,arguments)+roomCard();
    };
  }

  if(typeof profile==='function'){
    C.Views.gue=function(){
      return profile.apply(this,arguments)+avatarCard();
    };
  }

  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-personal-studio]');
    if(!t)return;

    P.openStudio(t.dataset.personalStudio);
  });

  document.addEventListener(
    'punk-personalization-saved',()=>{
      cache.request++;
      cache.profile=null;
      cache.loading=false;
      cache.error='';
      load(true);
    }
  );
})();
