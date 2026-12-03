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
      return `<p style="padding:14px">
        ${esc(error||'Memuat direktori member...')}
      </p>`;
    }

    return filtered().map(u=>{
      const me=u.id===owner;
      const active=online.has(u.id);

      return `<div class="md-card">

        <div data-act="wg-view"
          data-uid="${esc(u.id)}"
          class="md-profile">

          <div class="md-avatar">
            ${C.renderAvatar(u,'mini')}
            <i style="background:${active
              ?'#56cc89':'#82858d'}"></i>
          </div>

          <div class="md-info">
            <strong>${esc(u.name)}
              ${me?' <small>(Lu)</small>':''}
            </strong>

            <small>${u.username
              ?'@'+esc(u.username)
              :esc(u.memberNo)}</small>

            <small style="color:${active
              ?'#73d79b':'var(--mut)'}">
              ${active?'Online OS':'Offline OS'}
            </small>
          </div>
        </div>

        <div class="md-meta">
          <span>${u.absenToday?'✓ Sudah absen':'Belum absen'}</span>
          <span>🔥 ${u.streak} hari</span>
        </div>

        ${u.presence?`
          <div class="md-mood">
            Mood: ${esc(u.presence)}
          </div>`:''}

        ${!me?`
          <div class="md-actions">
            <button class="pill" data-act="wg-view"
              data-uid="${esc(u.id)}">Profil</button>

            <button class="pill" data-act="wg-sapa"
              data-uid="${esc(u.id)}"
              data-name="${esc(u.name)}">Sapa</button>

            ${u.username?`
              <button class="pill"
                data-act="wg-spark-invite"
                data-usn="${esc(u.username)}">🔥 Spark</button>
            `:''}
          </div>`:''}

      </div>`;
    }).join('')||'<p style="padding:14px">Member tidak ditemukan.</p>';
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

      <style>
        .md-stats{
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:7px;margin:12px 0;
        }
        .md-stats>div{
          background:#8881;
          padding:12px 7px;border-radius:12px;
          text-align:center;
        }
        .md-stats b{display:block;font-size:23px}
        .md-stats small{font-size:10px}
        .md-filters{
          display:flex;gap:6px;
          overflow:auto;margin:10px 0;
        }
        .md-filters button{
          flex-shrink:0;white-space:nowrap;
        }
        .md-card{
          padding:13px;margin:8px 0;
          background:#8881;border-radius:14px;
        }
        .md-profile{
          display:flex;gap:12px;
          align-items:center;cursor:pointer;
        }
        .md-avatar{position:relative;flex-shrink:0}
        .md-avatar i{
          position:absolute;right:0;bottom:0;
          width:10px;height:10px;border-radius:50%;
          border:2px solid #23272e;
        }
        .md-info{min-width:0}
        .md-info strong,.md-info small{
          display:block;overflow:hidden;
          text-overflow:ellipsis;
        }
        .md-meta,.md-actions{
          display:flex;gap:8px;flex-wrap:wrap;
          margin-top:10px;font-size:11px;
        }
        .md-mood{
          margin-top:7px;font-size:12px;
          opacity:.75;
        }
      </style>

      <div style="display:flex;align-items:center;
        justify-content:space-between">

        <h3>Member Directory</h3>
        <button class="pill" data-md-refresh>Refresh</button>
      </div>

      <div class="md-stats">
        <div>
          <b data-md-total>${D.loaded?D.items.length:'—'}</b>
          <small>Total Member</small>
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

      <input data-md-search
        placeholder="Cari nama atau username..."
        value="${esc(query)}">

      <div class="chips md-filters">
        ${Object.entries(filters).map(([key,label])=>`
          <button class="chip ${filter===key?'on':''}"
            data-md-filter="${key}">${label}</button>
        `).join('')}
      </div>

      <select data-md-sort>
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
    load();
    if(S.curApp!=='warga')return;

    const next=JSON.stringify([...live()].sort());

    if(next!==fingerprint){
      fingerprint=next;
      redraw();
    }

    load();
  },2000);
})();
