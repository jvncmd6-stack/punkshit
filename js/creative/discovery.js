(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;
  const base='/api/discovery';

  let overlay=null;

  async function open(){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell discovery-shell';
    root.style.zIndex='100090';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Discover');

    root.innerHTML=`
      <div class="dc-wrap">
        <header class="dc-header">
          <h2>Discover</h2>
          <button data-dc-close aria-label="Tutup">✕</button>
        </header>

        <nav class="dc-tabs">
          <button data-dc-tab="people">For you</button>
          <button data-dc-tab="settings">Minat & privasi</button>
        </nav>

        <main data-dc-body></main>
        <p data-dc-status role="status"></p>
      </div>`;

    document.body.appendChild(root);
    overlay=root;

    const $=s=>root.querySelector(s);
    const body=$('[data-dc-body]');

    let prefs=null,items=[],members=[],hidden=[];
    let tab='people',busy=false;
    let selected='all';
    let chosen=new Set();

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function close(){
      root.remove();
      if(overlay===root)overlay=null;
    }

    function status(text){
      if(alive())$('[data-dc-status]').textContent=text;
    }

    function tag(id){
      return prefs.catalog.find(
        i=>i.id===id
      )?.name||id;
    }

    function avatar(item){
      const u=members.find(
        m=>String(m.id)===String(item.id)
      );

      return C.renderAvatar(u||item,'mini');
    }

    function paint(){
      root.querySelectorAll('[data-dc-tab]').forEach(b=>{
        b.dataset.active=String(b.dataset.dcTab===tab);
      });

      if(tab==='settings'||!prefs.enabled){
        chosen=new Set(prefs.interests);

        body.innerHTML=`
          <p class="dc-note">
            Temukan teman dengan minat yang sama.
            Profil Discovery hanya ditampilkan jika diaktifkan.
          </p>

          <label class="dc-setting">
            <span>Aktifkan Discovery</span>
            <input type="checkbox" data-dc-enabled
              ${prefs.enabled?'checked':''}>
          </label>

          <h3>Minat lu</h3>
          <small data-dc-count>${chosen.size}/6 dipilih</small>

          <div class="dc-tags">
            ${prefs.catalog.map(i=>`
              <button data-dc-interest="${i.id}"
                aria-pressed="${chosen.has(i.id)}">
                ${esc(i.name)}
              </button>`).join('')}
          </div>

          <label>Perkenalan singkat</label>
          <textarea data-dc-intro maxlength="160"
            rows="4"
            placeholder="Suka musik, gabut, dan ngobrol random...">${esc(prefs.introduction)}</textarea>

          <button class="dc-primary" data-dc-save>
            Simpan pengaturan
          </button>

          ${hidden.length?`
            <h3>Member disembunyikan</h3>
            ${hidden.map(u=>`
              <div class="dc-hidden">
                <span>${esc(u.name)}</span>
                <button data-dc-unhide="${esc(u.id)}">
                  Tampilkan
                </button>
              </div>`).join('')}
          `:''}`;

        return;
      }

      body.innerHTML=`
        <p class="dc-note">
          Rekomendasi berdasarkan minat yang kalian pilih sendiri.
        </p>

        <select data-dc-filter aria-label="Filter minat">
          <option value="all">Semua minat</option>
          ${prefs.catalog.map(i=>`
            <option value="${i.id}"
              ${selected===i.id?'selected':''}>
              ${esc(i.name)}
            </option>`).join('')}
        </select>

        <div class="dc-people">
          ${items.map(item=>`
            <article class="dc-person">
              <div class="dc-person-head">
                ${avatar(item)}
                <div>
                  <strong>${esc(item.name)}</strong>
                  <small>${esc(item.memberNo||'Member')}</small>
                </div>
                <button data-dc-hide="${esc(item.id)}"
                  aria-label="Sembunyikan rekomendasi">
                  ✕
                </button>
              </div>

              ${item.introduction?`
                <p>${esc(item.introduction)}</p>
              `:''}

              <div class="dc-tags">
                ${item.interests.map(id=>`
                  <span class="${item.common.includes(id)
                    ?'common':''}">${esc(tag(id))}</span>
                `).join('')}
              </div>

              <small class="dc-common">
                ${item.common.length
                  ?item.common.length+' minat yang sama'
                  :'Kenali minat baru'}
              </small>

              <button class="dc-primary"
                data-dc-connect="${esc(item.id)}">
                Kenalan
              </button>
            </article>`).join('')||
            '<p class="dc-note">Belum ada rekomendasi baru. Coba ubah filter atau minat lu.</p>'}
        </div>`;
    }

    async function load(){
      const data=await Promise.all([
        API.get(base+'/settings'),
        API.get(base+'?interest='+encodeURIComponent(selected)),
        API.get('/api/members/directory'),
        API.get(base+'/hidden')
      ]);

      if(!alive())return;

      prefs=data[0];
      items=data[1].items;
      members=data[2].items||[];
      hidden=data[3].items;

      paint();
    }

    root.addEventListener('change',async e=>{
      if(!e.target.matches('[data-dc-filter]')||
         busy||!alive())return;

      busy=true;

      try{
        selected=e.target.value;
        await load();
      }catch(err){
        status(err.message);
      }finally{busy=false;}
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-dc-close')){
        close();
        return;
      }

      if(!alive()||busy||!prefs)return;

      busy=true;
      status('');

      try{
        if(b.dataset.dcTab){
          tab=b.dataset.dcTab;
          paint();

        }else if(b.dataset.dcInterest){
          const id=b.dataset.dcInterest;

          if(chosen.has(id))chosen.delete(id);
          else{
            if(chosen.size>=6){
              throw new Error('Maksimal enam minat.');
            }

            chosen.add(id);
          }

          b.setAttribute('aria-pressed',chosen.has(id));
          $('[data-dc-count]').textContent=
            chosen.size+'/6 dipilih';

        }else if(b.hasAttribute('data-dc-save')){
          await API.post(base+'/settings',{
            enabled:$('[data-dc-enabled]').checked,
            interests:[...chosen],
            introduction:$('[data-dc-intro]').value
          });

          tab='people';

          await load();
          status('Pengaturan tersimpan.');

        }else if(b.dataset.dcHide||b.dataset.dcUnhide){
          await API.post(base+'/hide',{
            peerId:b.dataset.dcHide||b.dataset.dcUnhide,
            value:Boolean(b.dataset.dcHide)
          });

          await load();

        }else if(b.dataset.dcConnect){
          const peer=b.dataset.dcConnect;
          close();
          window.PunkConnections?.open(peer);
        }
      }catch(err){
        status(err.message||'Permintaan gagal.');
      }finally{busy=false;}
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      body.textContent='Memuat Discovery...';
      await load();
    }catch(err){
      status(err.message);
    }
  }

  window.PunkDiscovery={open};

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-discovery]')){
      open();
    }
  });
})();
