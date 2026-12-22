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
  let generation=0,limit=24;
  const expanded=new Set();

  const esc=C.esc;

  const filters={
    all:'Semua',
    online:'Online',
    offline:'Offline',
  };

  function identity(){
    const uid=String(S.user?.id||'');

    if(uid===owner)return;

    owner=uid;
    generation++;limit=24;expanded.clear();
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

      return true;
    });

    return rows.sort((a,b)=>{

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
        ${error?esc(error):'Memuat warga…'}
      </div>`;
    }

    const matches=filtered();
    return matches.slice(0,limit).map(u=>{
      const me=u.id===owner;
      const active=online.has(u.id);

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
              ${me?'<em>Lu</em>':''}
            </strong>

            <small>${u.username
              ?'@'+esc(u.username)
              :esc(u.memberNo)}</small>

            <span class="md-status ${active?'active':''}">
              ${active?'Online':'Offline'}
            </span>
          </div>

          <span class="md-chevron">›</span>
        </button>

        <div class="md-details">
          ${u.presence?`
            <span class="md-mood">
              ${esc(u.presence)}
            </span>`:''}
        </div>

        ${!me?`
          <details class="actions44" data-key="${esc(u.id)}" ${expanded.has(u.id)?"open":""}><summary aria-label="Aksi untuk ${esc(u.name)}">Aksi</summary><div class="md-actions" role="group" aria-label="Pilihan interaksi">
            <button type="button"
              data-act="wg-sapa"
              data-uid="${esc(u.id)}"
              data-name="${esc(u.name)}">Sapa</button>

            <button type="button"
              data-open-social-studio
              data-peer="${esc(u.id)}">
              Interaksi lain
            </button>
            <button type="button" data-open-post-office data-peer="${esc(u.id)}">Kirim surat</button>
            ${u.username?'<button type="button" data-duo55="'+esc(u.username)+'">Ajak main</button>':''}

            ${u.username?`
              <button type="button"
                data-act="wg-spark-invite"
                data-usn="${esc(u.username)}">Ajak Spark</button>
            `:''}
          </div></details>`:''}
      </article>`;
    }).join('')+(matches.length>limit?'<button data-more44>Lihat warga lainnya · '+(matches.length-limit)+'</button>':'')||`
      <div class="md-empty">
        <strong>Warga tidak ditemukan</strong>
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


    root.querySelectorAll('[data-md-filter]').forEach(b=>{
      const pressed=b.dataset.mdFilter===filter;
      b.classList.toggle('on',pressed);
      b.setAttribute('aria-pressed',String(pressed));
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



      <header class="md-header"><div class="md-stats">
        <div>
          <b data-md-total>${D.loaded?D.items.length:'—'}</b>
          <small>Warga</small>
        </div>
        <div>
          <b data-md-online>${D.loaded
            ?D.items.filter(u=>live().has(u.id)).length:'—'}</b>
          <small>Aktif</small>
        </div>
      </div>

        <button type="button"
          class="md-refresh"
          data-md-refresh
          aria-label="Muat ulang direktori">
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


      <input type="search" aria-label="Cari warga" data-md-search
        placeholder="Nama, @username, atau PunkID"
        value="${esc(query)}">

      <div class="sort44"><div class="chips md-filters">
        ${Object.entries(filters).map(([key,label])=>`
          <button type="button" class="chip ${filter===key?'on':''}"
            aria-pressed="${filter===key}" data-md-filter="${key}">${label}</button>
        `).join('')}
      </div>

      <select aria-label="Urutkan warga" data-md-sort>
        <option value="online"
          ${sorting==='online'?'selected':''}>Aktif dahulu</option>

        <option value="name"
          ${sorting==='name'?'selected':''}>Nama A–Z</option>

      </select></div>

      <div data-md-list>${cards()}</div>

      <details class="md-tools62"><summary>Teman, minat &amp; ajakan main</summary>      <div class="md35"><button type="button"
        class="md-connections-entry"
        data-open-connections>
        <span>
          <strong>Pertemanan</strong>
          <small>Teman dan momen</small>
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
          <strong>Teman seminat</strong>
          <small>Lewat minat serupa</small>
        </span>
        <span aria-hidden="true">›</span>
      </button>

      <button type="button" class="md-connections-entry" data-act="app" data-id="wanted"><span><strong>Cari teman main</strong><small>Ajakan terbuka ke grup</small></span><span aria-hidden="true">›</span></button>
      </div></details>
      <p style="font-size:11px;opacity:.6">
        Status ini hanya untuk aktivitas di PUNKSHIT.OS.
      </p>
    </section>`;
  };

  document.addEventListener('input',e=>{
    if(e.target.matches('[data-md-search]')){
      limit=24;query=e.target.value;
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
    if(e.target.closest('[data-more44]')){limit+=24;redraw();return}
    const b=e.target.closest('[data-md-filter]');

    if(b){
      limit=24;filter=b.dataset.mdFilter;
      redraw();
    }

    if(e.target.closest('[data-md-refresh]')){
      load(true);
    }
  });

  document.addEventListener('toggle',e=>{
    if(!e.target.matches?.('.actions44')||!e.target.isConnected)return;
    const key=e.target.dataset.key;
    if(e.target.open)expanded.add(key);else expanded.delete(key);
  },true);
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
