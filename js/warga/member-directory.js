(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const S=C.S;

  const D=window.PunkMemberDirectory={
    items:[],
    loaded:false
  };

  let owner='';
  let loading=false;
  let updated=0;
  let error='';
  let filter='all';
  let sorting='online';
  let query='';
  let generation=0;

  const esc=C.esc;

  const filters={
    all:'Semua',
    online:'Online',
    offline:'Offline',
    attended:'Sudah Absen',
    absent:'Belum Absen'
  };

  function identity(){
    const uid=String(S.user?.id||'');

    if(uid===owner)return;

    owner=uid;
    generation++;
    D.items=[];
    D.loaded=false;
    loading=false;
    updated=0;
    error='';
    query='';
    filter='all';
  }

  function live(){
    return new Set(
      (S.liveOnlineUsers||[]).map(u=>String(u.id))
    );
  }

  function filtered(){
    const online=live();
    const q=query.trim().toLowerCase().replace(/^@/,'');

    const rows=D.items.filter(u=>{
      if(q && ![
        u.name,u.username,u.memberNo
      ].some(v=>String(v||'').toLowerCase().includes(q))){
        return false;
      }

      if(filter==='online')return online.has(u.id);
      if(filter==='offline')return !online.has(u.id);
      if(filter==='attended')return u.absenToday;
      if(filter==='absent')return !u.absenToday;

      return true;
    });

    return rows.sort((a,b)=>{
      if(sorting==='streak'){
        return b.streak-a.streak ||
          a.name.localeCompare(b.name);
      }

      if(sorting==='online'){
        return Number(online.has(b.id))-
          Number(online.has(a.id))||
          a.name.localeCompare(b.name);
      }

      return a.name.localeCompare(b.name);
    });
  }

  function cards(){
    const online=live();

    if(!D.loaded){
      return `<div class="md-empty" role="status">
        ${error?esc(error):'Memuat member...'}
      </div>`;
    }

    return filtered().map(u=>{
      const me=u.id===owner;
      const active=online.has(u.id);
      const attended=Boolean(u.absenToday);

      const profile=me
        ? {...u,...S.user}
        : u;

      return `<article class="md-card">
        <button type="button"
          class="md-profile"
          data-act="wg-view"
          data-uid="${esc(u.id)}">

          <div class="md-avatar">
            ${C.renderAvatar(profile,'mini')}
            <i class="${active?'online':''}"></i>
          </div>

          <div class="md-info">
            <strong>${esc(u.name)}
              ${me?'<em>You</em>':''}
            </strong>

            <small>${u.username
              ?'@'+esc(u.username)
              :esc(u.memberNo)}</small>

            <span class="md-status ${active?'active':''}">
              ${active?'Online':'Offline'}
            </span>
          </div>

          <span class="md-streak">
            <svg viewBox="0 0 24 24" width="15" height="15"
              fill="none" stroke="currentColor"
              stroke-width="1.7" stroke-linejoin="round">
              <path d="M12 2c2 5 7 8 7 13a7 7 0 0 1-14 0c0-3 2-5 4-7 0 3 2 4 3 4 2-4 0-7 0-10Z"/>
            </svg>
            ${Math.max(0,Number(u.streak)||0)}
          </span>

          <span class="md-chevron">›</span>
        </button>

        <div class="md-details">
          <span class="md-attendance ${attended?'done':''}">
            ${attended?'Sudah absen':'Belum absen'}
          </span>
          ${u.presence?`
            <span class="md-mood">
              ${esc(u.presence)}
            </span>`:''}
        </div>

        ${!me?`
          <div class="md-actions">
            <button type="button"
              data-act="wg-sapa"
              data-uid="${esc(u.id)}"
              data-name="${esc(u.name)}">Sapa</button>

            <button type="button"
              data-open-social-studio
              data-peer="${esc(u.id)}">
              Interaksi
            </button>

            ${u.username?`
              <button type="button"
                data-act="wg-spark-invite"
                data-usn="${esc(u.username)}">Spark</button>
            `:''}
          </div>`:''}
      </article>`;
    }).join('')||`
      <div class="md-empty">
        <strong>Member tidak ditemukan</strong>
        <p>Coba kata kunci atau filter lain.</p>
      </div>`;
  }

  function redraw(){
    const root=document.querySelector('[data-member-directory]');

    if(!root || S.curApp!=='warga')return;

    root.querySelector('[data-md-list]').innerHTML=cards();

    const online=live();

    root.querySelector('[data-md-total]').textContent=
      D.loaded?D.items.length:'—';

    root.querySelector('[data-md-online]').textContent=
      D.loaded?D.items.filter(u=>online.has(u.id)).length:'—';

    root.querySelector('[data-md-absen]').textContent=
      D.loaded?D.items.filter(u=>u.absenToday).length:'—';

    root.querySelectorAll('[data-md-filter]').forEach(b=>{
      b.classList.toggle('on',b.dataset.mdFilter===filter);
    });
  }

  async function load(force=false){
    identity();

    if(!owner || loading)return;

    if(!force && Date.now()-updated<30000)return;

    const token=generation;
    loading=true;

    try{
      const data=await API.get('/api/members/directory');

      if(token!==generation ||
         owner!==String(S.user?.id||''))return;

      D.items=Array.isArray(data.items)?data.items:[];
      D.loaded=true;
      error='';

    }catch(e){
      if(token===generation){
        error=e.message||'Direktori belum tersedia.';
      }
    }finally{
      if(token===generation){
        loading=false;
        updated=Date.now();
        redraw();
      }
    }
  }

  D.render=function(){
    identity();
    load();

    return `<section data-member-directory>



      <header class="md-header">
        <div>
          <h3>Direktori member</h3>
        </div>

        <button type="button"
          class="md-refresh"
          data-md-refresh
          aria-label="Refresh direktori">
          <svg width="19" height="19"
            viewBox="0 0 24 24"
            fill="none" stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M20 7v5h-5M4 17v-5h5"/>
            <path d="M6 8a7 7 0 0 1 12-2l2 6M4 12l2 6a7 7 0 0 0 12-2"/>
          </svg>
        </button>
      </header>


      <button type="button"
        class="md-connections-entry"
        data-open-connections>
        <span>
          <strong>Connections</strong>
          <small>Friends, bestie & shared moments</small>
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="m9 18 6-6-6-6"/>
        </svg>
      </button>


      <button type="button"
        class="md-connections-entry"
        data-open-discovery>
        <span>
          <strong>Discover</strong>
          <small>Kenalan berdasarkan minat yang sama</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>

      <div class="md-stats">
        <div>
          <b data-md-total>${D.loaded?D.items.length:'—'}</b>
          <small>Member</small>
        </div>
        <div>
          <b data-md-online>${D.loaded
            ?D.items.filter(u=>live().has(u.id)).length:'—'}</b>
          <small>Online OS</small>
        </div>
        <div>
          <b data-md-absen>${D.loaded
            ?D.items.filter(u=>u.absenToday).length:'—'}</b>
          <small>Sudah Absen</small>
        </div>
      </div>

      <input type="search" aria-label="Cari member" data-md-search
        placeholder="Cari nama atau username..."
        value="${esc(query)}">

      <div class="chips md-filters">
        ${Object.entries(filters).map(([key,label])=>`
          <button class="chip ${filter===key?'on':''}"
            data-md-filter="${key}">${label}</button>
        `).join('')}
      </div>

      <select aria-label="Urutan member" data-md-sort>
        <option value="online"
          ${sorting==='online'?'selected':''}>Online dahulu</option>

        <option value="name"
          ${sorting==='name'?'selected':''}>Nama A–Z</option>

        <option value="streak"
          ${sorting==='streak'?'selected':''}>Streak tertinggi</option>
      </select>

      <div data-md-list>${cards()}</div>

      <p style="font-size:11px;opacity:.6">
        Online OS berbeda dengan status online Telegram.
        Absensi mengikuti waktu WIB.
      </p>
    </section>`;
  };

  document.addEventListener('input',e=>{
    if(e.target.matches('[data-md-search]')){
      query=e.target.value;
      redraw();
    }
  });

  document.addEventListener('change',e=>{
    if(e.target.matches('[data-md-sort]')){
      sorting=e.target.value;
      redraw();
    }
  });

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-md-filter]');

    if(b){
      filter=b.dataset.mdFilter;
      redraw();
    }

    if(e.target.closest('[data-md-refresh]')){
      load(true);
    }
  });

  let fingerprint='';

  setInterval(()=>{
    identity();

    if(!owner || document.hidden)return;
    if(S.curApp!=='warga')return;

    const next=JSON.stringify([...live()].sort());

    if(next!==fingerprint){
      fingerprint=next;
      redraw();
    }

    load();
  },2000);
})();
