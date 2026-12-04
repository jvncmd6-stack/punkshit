(function(){
  const P=window.PunkPersonalization;
  const API=window.PunkAPI;

  const previous=P.mountExtras;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  async function explore(state){
    if(document.querySelector('[data-room-explorer]'))return;

    const overlay=document.createElement('div');

    overlay.className='ps-p-shell';
    overlay.dataset.roomExplorer='1';
    overlay.style.zIndex='100001';

    overlay.innerHTML=`
      <div class="ps-p-content">
        <div class="ps-p-header">
          <div>
            <small style="color:#bdd96a">
              NEIGHBORHOOD
            </small>
            <h2>Explore Rooms</h2>
          </div>
          <button data-explore-close>Close</button>
        </div>

        <p class="ps-p-note">
          Kunjungi ruang pribadi member yang
          membuka akses publik.
        </p>

        <div data-explore-content>
          Loading rooms...
        </div>
      </div>`;

    document.body.appendChild(overlay);

    const body=overlay.querySelector(
      '[data-explore-content]'
    );

    let request=0;

    async function list(){
      const token=++request;
      body.textContent='Loading rooms...';

      try{
        const data=await API.get(
          '/api/personalization/rooms'
        );

        if(token!==request || !overlay.isConnected)return;

        if(!data.items?.length){
          body.innerHTML=`
            <div class="ps-p-panel">
              Belum ada kamar publik.
            </div>`;
          return;
        }

        body.innerHTML=data.items.map(u=>`
          <div class="ps-p-panel"
            style="display:flex;align-items:center;gap:12px">

            <div style="flex:1;min-width:0">
              <strong>${esc(u.name)}</strong>
              <p class="ps-p-note">Personal Room</p>
            </div>

            <button data-visit="${esc(u.id)}">
              Visit Room
            </button>

            <button data-open-social-studio
              data-peer="${esc(u.id)}">
              Undang
            </button>
          </div>`
        ).join('');

      }catch(e){
        if(token===request){
          body.textContent=e.message||'Gagal memuat kamar.';
        }
      }
    }

    async function visit(id){
      const token=++request;
      body.textContent='Entering room...';

      try{
        const data=await API.get(
          '/api/personalization/rooms/'+
          encodeURIComponent(id)
        );

        if(token!==request || !overlay.isConnected)return;

        body.innerHTML=`
          <div class="ps-p-actions">
            <button data-explore-back>Back</button>
            <button data-visit="${esc(id)}">Refresh</button>
          </div>

          <h3>${esc(data.owner.name)}'s Room</h3>

          <div style="pointer-events:none">
            ${P.roomScene(
              data.room,state.catalog,data.avatar,''
            )}
          </div>

          <div class="ps-p-panel"
            style="display:flex;align-items:center;gap:14px">
            <div style="height:100px;width:70px">
              ${P.renderAvatar(data.avatar)}
            </div>

            <div>
              <strong>${esc(data.owner.name)}</strong>
              <p class="ps-p-note">
                Room Owner · Visitor Mode
              </p>
            </div>
          </div>`;

      }catch(e){
        if(token===request){
          body.innerHTML=`
            <button data-explore-back>Back</button>
            <p>${esc(e.message||'Kamar tidak tersedia.')}</p>`;
        }
      }
    }

    overlay.onclick=e=>{
      if(e.target.closest('[data-explore-close]')){
        request++;
        return overlay.remove();
      }

      if(e.target.closest('[data-explore-back]')){
        return list();
      }

      const target=e.target.closest('[data-visit]');

      if(target)return visit(target.dataset.visit);
    };

    await list();
  }

  P.mountExtras=function(root,state,kind,apply,isBusy){
    previous(root,state,kind,apply,isBusy);

    if(kind!=='room')return;

    const social=document.createElement('div');

    social.className='ps-p-panel';

    social.innerHTML=`
      <strong>Room Access</strong>

      <p class="ps-p-note" data-privacy-status>
        Loading privacy...
      </p>

      <div class="ps-p-actions">
        <button data-privacy="private" disabled>
          Private
        </button>

        <button data-privacy="public" disabled>
          Public
        </button>

        <button data-room-explore>
          Explore Rooms
        </button>
      </div>`;

    root.appendChild(social);

    const status=social.querySelector(
      '[data-privacy-status]'
    );

    let busy=false;

    function paint(visibility){
      status.textContent=visibility==='public'
        ?'Member lain dapat melihat kamar lu.'
        :'Kamar hanya dapat dilihat oleh lu.';

      social.querySelectorAll('[data-privacy]')
        .forEach(b=>{
          b.disabled=false;
          b.dataset.active=
            b.dataset.privacy===visibility?'1':'0';
        });
    }

    async function load(){
      try{
        const result=await API.get(
          '/api/personalization/privacy'
        );

        paint(result.visibility);
      }catch(e){
        status.textContent=e.message||'Privacy unavailable';
      }
    }

    social.onclick=async e=>{
      if(busy || isBusy())return;

      if(e.target.closest('[data-room-explore]')){
        return explore(state);
      }

      const button=e.target.closest('[data-privacy]');
      if(!button)return;

      const visibility=button.dataset.privacy;

      if(visibility==='public' && !confirm(
        'Izinkan member lain melihat kamar dan avatar tersimpan lu?'
      ))return;

      busy=true;
      status.textContent='Updating privacy...';

      try{
        const result=await API.post(
          '/api/personalization/privacy',
          {visibility}
        );

        paint(result.visibility);

      }catch(err){
        status.textContent=err.message||'Update gagal.';
      }finally{
        busy=false;
      }
    };

    load();
  };
})();
