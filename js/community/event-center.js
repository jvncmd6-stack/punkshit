(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const S=C.S;
  const esc=C.esc;

  const base='/api/community/events';

  let root=null;
  let busy=false;
  let history=false;
  let data={events:[],staff:false};
  let owner='';
  let generation=0,focus53=0,preset53=null;

  const labels={
    hangout:'Nongkrong',
    gaming:'Permainan',
    creative:'Kreatif',
    fashion:'Fashion',
    room:'Room Design',
    movie:'Nonton bareng',
    bazaar:'Bazaar'
  };

  const phases={
    upcoming:'Pendaftaran dibuka',
    live:'Sedang berlangsung',
    ended:'Berakhir',
    completed:'Selesai',
    cancelled:'Dibatalkan'
  };

  function date(ts){
    return new Intl.DateTimeFormat('id-ID',{
      timeZone:'Asia/Jakarta',
      day:'numeric',month:'short',
      hour:'2-digit',minute:'2-digit'
    }).format(ts)+' WIB';
  }

  function button(label,action,id){
    return `<button data-ec-action="${action}"
      data-id="${id}">${label}</button>`;
  }

  function card(e){
    const pct=Math.min(100,
      e.joinedCount/e.capacity*100);

    let actions='';

    if(e.phase==='upcoming'){
      actions=e.joined
        ?button('Batalkan RSVP','leave',e.id)
        :button('Ikut acara','join',e.id);
    }

    if(e.phase==='live' && e.joined && !e.checked){
      actions=button('Saya hadir','checkin',e.id);
    }

    if(data.staff){
      if(['upcoming','live'].includes(e.phase)){
        actions+=button('Batalkan acara','cancel',e.id);
      }

      if(e.phase==='ended'){
        actions+=button('Selesaikan acara','complete',e.id);
      }
    }

    return `<article class="ec-card" tabindex="-1" data-event53="${Number(e.id)}">

      <small>${esc(labels[e.category]||e.category)}</small>

      <div class="ec-phase"
        style="color:${e.phase==='live'
          ?'#79e9a2':'#ced4df'}">
        ${esc(phases[e.phase])}
      </div>

      <h3>${esc(e.title)}</h3>

      <p>${esc(e.description)}</p>

      <small>${date(e.startsAt)} – ${date(e.endsAt)}</small>

      <div class="ec-bar">
        <div style="width:${pct}%"></div>
      </div>

      <small>
        ${e.joinedCount}/${e.capacity} peserta
        · ${e.checkedCount} hadir
      </small>

      ${e.checked?'<p>✓ Kehadiran tercatat</p>':e.joined?'<p>✓ RSVP lu tersimpan</p>':''}

      <div class="ec-actions">${actions}</div>
    </article>`;
  }

  function render(){
    if(!root)return;

    root.innerHTML=`
      <style>
        .ec-panel{
          max-width:600px;margin:auto;padding:16px 14px 90px;
        }
        .ec-panel button{
          border:0;border-radius:10px;
          padding:10px 14px;
          background:#303641;color:#f5f5f5;
          cursor:pointer;
        }
        .ec-panel button:disabled{opacity:.5}
        .ec-card{
          background:#20252e;
          padding:16px;border-radius:16px;
          margin:12px 0;
        }
        .ec-card h3{margin:10px 0}
        .ec-card p{
          font-size:13px;line-height:1.5;
          white-space:pre-wrap;
        }
        .ec-card small{opacity:.8;font-size:11px}
        .ec-phase{
          font-size:10px;margin-top:8px;
          font-weight:700;
        }
        .ec-actions{
          display:flex;gap:8px;
          flex-wrap:wrap;margin-top:12px;
        }
        .ec-bar{
          height:6px;background:#ffffff15;
          border-radius:6px;
          margin:15px 0 8px;overflow:hidden;
        }
        .ec-bar div{
          height:100%;background:#b9d76e;
        }
        .ec-form input,.ec-form select,
        .ec-form textarea{
          display:block;width:100%;
          box-sizing:border-box;margin:8px 0;
          padding:10px;border-radius:8px;
          border:1px solid #ffffff20;
          background:#292f38;color:#fff;
        }
      </style>

      <div class="ec-panel">
        <div style="display:flex;
          justify-content:space-between;align-items:center">
          <div>
            <small style="color:#bdd96a">PUNKSHIT COMMUNITY</small>
            <h2 style="margin:5px 0">Acara warga</h2>
          </div>
          <button data-ec-close>Tutup</button>
        </div>

        <div class="ec-actions">
          <button data-ec-tab="all" aria-pressed="${!history}">Jelajah</button>
          <button data-ec-tab="history" aria-pressed="${history}">Acara saya</button>
          <button data-ec-refresh>Muat ulang</button>
          ${data.staff?'<button data-ec-create>+ Event</button>':''}
        </div>

        <div data-ec-editor></div>

        <div data-ec-status role="status"
          style="font-size:12px;margin:10px 0"></div>

        ${data.events.map(card).join('')||
          (history?'<p>Acara yang lu ikuti akan muncul di sini.</p>':'<p>Belum ada acara resmi yang diterbitkan.</p>')}
      </div>`;
  }

  async function load(){
    if(!root)return;

    const version=++generation;
    const target=root;

    try{

      const result=await API.get(
        base+(history?'/history':'')
      );

      if(root!==target||
         version!==generation||
         owner!==String(S.user?.id||''))return;

      data={...data,...result};

      render();
      if(preset53&&data.staff){const preset=preset53;preset53=null;editor();
       const f=root.querySelector('.ec-form');for(const k of ['title','description','start','end'])f.elements[k].value=String(preset[k]||'')
       f.scrollIntoView({block:'start'})
      }else preset53=null
      if(focus53){
        const card=root.querySelector('[data-event53="'+focus53+'"]');
        if(card){card.scrollIntoView({block:'start'});card.focus({preventScroll:true})}
        else message('Acara tidak ada di daftar ini. Pilih Jelajah untuk melihat agenda resmi.');
        focus53=0;
      }

    }catch(e){
      if(root===target&&version===generation){
        message(e.message||'Gagal memuat event.');
      }
    }
  }

  function message(msg){
    const el=root?.querySelector('[data-ec-status]');
    if(el)el.textContent=msg;
  }

  function editor(){
    root.querySelector('[data-ec-editor]').innerHTML=`
      <form class="ec-card ec-form">
        <h3>Buat acara</h3>
        <input name="title" maxlength="80"
          placeholder="Judul event" required>

        <select name="category">
          ${Object.entries(labels).map(([v,l])=>
            `<option value="${v}">${esc(l)}</option>`
          ).join('')}
        </select>

        <textarea name="description"
          maxlength="800" placeholder="Deskripsi"></textarea>

        <label>Kapasitas peserta</label>
        <input type="number" name="capacity"
          min="2" max="100" value="20" required>

        <label>Mulai (WIB)</label>
        <input type="datetime-local"
          name="start" required>

        <label>Berakhir (WIB)</label>
        <input type="datetime-local"
          name="end" required>

        <button type="submit">Terbitkan acara</button>
      </form>`;
  }

  function close(){
    generation++;
    root?.remove();
    root=null;
  }

  function open(focus=0,preset=null){
    if(root || !S.user)return;

    owner=String(S.user.id);
    preset53=preset;focus53=Number.isSafeInteger(focus)?focus:0;
    history=false;
    data={events:[],staff:false};

    root=document.createElement('div');

    root.style.cssText=`
      position:fixed;inset:0;z-index:100002;
      overflow:auto;background:#141920;
      color:#f5f5f5;color-scheme:dark`;


    root.classList.add('ps-p-shell','ec-dialog');
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Event Center');

    document.body.appendChild(root);

    root.onclick=async e=>{
      const t=e.target.closest('button');

      if(!t || busy)return;

      const leaving=
        t.hasAttribute('data-ec-close')||
        t.hasAttribute('data-ec-refresh')||
        Boolean(t.dataset.ecTab)||
        t.hasAttribute('data-ec-create');

      const draft=root.querySelector('.ec-form');

      if(leaving&&draft){
        const values=new FormData(draft);

        const changed=['title','description','start','end']
          .some(key=>String(values.get(key)||'').trim());

        if(changed&&!confirm(
          'Draft event belum disimpan. Tinggalkan?'
        ))return;
      }

      if(t.hasAttribute('data-ec-close')){
        return close();
      }

      if(t.hasAttribute('data-ec-create')){
        return editor();
      }

      if(t.hasAttribute('data-ec-refresh')){
        return load();
      }

      if(t.dataset.ecTab){
        history=t.dataset.ecTab==='history';
        return load();
      }

      const action=t.dataset.ecAction;

      if(!action)return;

      if(['cancel','complete','leave'].includes(action) &&
         !confirm('Lanjutkan aksi ini?'))return;

      busy=true;
      const actionOwner=owner,actionRoot=root,eventId=Number(t.dataset.id);
      t.disabled=true;

      try{
        const manage=['cancel','complete'].includes(action);

        await API.post(
          base+'/'+(manage?'manage':action),
          {eventId,action}
        );

        if(root!==actionRoot||actionOwner!==String(S.user?.id||''))return;
        focus53=eventId;
        await load();
        if(root!==actionRoot||actionOwner!==String(S.user?.id||''))return;
        message(({join:'RSVP tercatat.',leave:'RSVP dibatalkan.',checkin:'Kehadiran tercatat.',cancel:'Acara dibatalkan.',complete:'Acara diselesaikan.'})[action]||'Perubahan disimpan.');
        window.dispatchEvent(new Event("events53"));

      }catch(err){
        if(root===actionRoot&&actionOwner===String(S.user?.id||''))message(err.message);
      }finally{
        busy=false;
        t.disabled=false;
      }
    };

    root.onsubmit=async e=>{
      e.preventDefault();

      if(busy)return;

      busy=true;

      const f=new FormData(e.target);

      try{
        await API.post(base+'/create',{
          title:f.get('title'),
          category:f.get('category'),
          description:f.get('description'),
          capacity:Number(f.get('capacity')),
          startsAt:Date.parse(f.get('start')+':00+07:00'),
          endsAt:Date.parse(f.get('end')+':00+07:00')
        });

        await load();
        window.dispatchEvent(new Event("events53"));

      }catch(err){
        message(err.message);
      }finally{
        busy=false;
      }
    };

    render();
    load();
  }

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-event-center]');
    if(b){
      let preset=null;try{preset=JSON.parse(b.dataset.preset53||'null')}catch{}
      open(Number(b.dataset.focusEvent)||0,preset);
    }
  });

  const old=C.Views.markas;

  C.Views.markas=function(){
    return `<div class="grp" style="padding:15px;
      margin-bottom:12px">

      <small>COMMUNITY EVENTS</small>
      <h3 style="margin:7px 0">Agenda warga</h3>
      <small>Event, kompetisi, dan agenda tongkrongan.</small>

      <button class="btn b2" data-open-event-center>
        Jelajahi acara
      </button>
    </div>`+old.apply(this,arguments);
  };

  setInterval(()=>{
    if(root && owner!==String(S.user?.id||'')){
      close();
    }
  },1000);
})();
