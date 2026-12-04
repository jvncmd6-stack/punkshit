(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;

  const base='/api/connections';

  let overlay=null;

  async function open(initialPeer=''){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell cn-shell';
    root.style.zIndex='100085';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Connections');

    root.innerHTML=`
      <div class="cn-wrap">
        <header class="cn-header">
          <h2>Connections</h2>
          <button data-cn-close aria-label="Tutup">✕</button>
        </header>

        <nav class="cn-tabs">
          <button data-cn-tab="friends">Friends</button>
          <button data-cn-tab="requests">Requests</button>
          <button data-cn-tab="discover">Discover</button>
          <button data-cn-tab="privacy">Privasi</button>
        </nav>

        <main data-cn-main></main>
        <p data-cn-status role="status"></p>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const main=$('[data-cn-main]');

    let data=null,members=[];
    let tab=initialPeer?'discover':'friends';
    let currentPeer='';
    let busy=false;
    let query='';
    let closeOnly=false;

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function close(){
      root.remove();
      if(overlay===root)overlay=null;
    }

    function status(text){
      if(alive()){
        $('[data-cn-status]').textContent=text;
      }
    }

    function member(id){
      return members.find(
        m=>String(m.id)===String(id)
      );
    }

    function options(){
      return members.filter(
        m=>String(m.id)!==uid
      ).map(m=>`
        <option value="${esc(m.id)}">
          ${esc(m.name)}
        </option>`).join('');
    }

    function avatar(u){
      return C.renderAvatar(u,'mini');
    }

    function requestCard(item){
      return `
        <article class="cn-request">
          <div class="cn-person">
            ${avatar(member(item.peer.id)||item.peer)}
            <div>
              <strong>${esc(item.peer.name)}</strong>
              <small>${item.direction==='incoming'
                ?'Permintaan masuk':'Menunggu persetujuan'}</small>
            </div>
          </div>

          <div class="cn-quick">
            ${item.direction==='incoming'?`
              <button data-cn-decision="accept"
                data-peer="${esc(item.peer.id)}">Terima</button>
              <button data-cn-decision="decline"
                data-peer="${esc(item.peer.id)}">Tolak</button>
            `:`
              <button data-cn-decision="cancel"
                data-peer="${esc(item.peer.id)}">Batalkan</button>
            `}
          </div>
        </article>`;
    }

    function friendCard(item){
      return `
        <button class="cn-person cn-friend"
          data-cn-detail="${esc(item.peer.id)}">
          ${avatar(member(item.peer.id)||item.peer)}
          <div>
            <strong>${esc(item.peer.name)}</strong>
            <small>${item.bestie?.status==='accepted'
              ?'Bestie':item.closeFriend?'Close Friend':'Friend'}</small>
          </div>
          <span class="cn-chevron">›</span>
        </button>`;
    }

    function discover(){
      const known=new Set(
        data.items.map(i=>i.peer.id)
      );

      const blocked=new Set(data.blocks);

      const rows=members.filter(m=>
        String(m.id)!==uid&&
        !known.has(String(m.id))&&
        !blocked.has(String(m.id))&&
        (
          String(m.name||'')+' '+String(m.username||'')
        ).toLowerCase().includes(query.toLowerCase())
      );

      rows.sort((a,b)=>
        Number(String(b.id)===String(initialPeer))-
        Number(String(a.id)===String(initialPeer))
      );

      $('[data-cn-discover-list]').innerHTML=
        rows.map(m=>`
          <div class="cn-person cn-discover">
            ${avatar(m)}
            <div>
              <strong>${esc(m.name)}</strong>
              <small>${m.username?'@'+esc(m.username):'Member'}</small>
            </div>
            <button data-cn-request="${esc(m.id)}">
              Tambah
            </button>
          </div>`).join('')||
        '<p class="cn-note">Member tidak ditemukan.</p>';
    }

    function paint(){
      currentPeer='';

      root.querySelectorAll('[data-cn-tab]').forEach(b=>{
        b.dataset.active=String(b.dataset.cnTab===tab);
      });

      if(tab==='privacy'){
        main.innerHTML=`
          <label class="cn-setting">
            <span>
              <strong>Terima permintaan baru</strong>
              <small>Atur siapa yang dapat mengajukan pertemanan.</small>
            </span>
            <input type="checkbox" data-cn-receiving
              ${data.receiving?'checked':''}>
          </label>

          <section class="cn-section">
            <h3>Blokir Connections</h3>
            <select data-cn-block-peer>
              <option value="">Pilih member</option>
              ${options()}
            </select>
            <button class="cn-secondary" data-cn-block-select>
              Blokir
            </button>

            ${data.blocks.map(id=>`
              <div class="cn-person">
                <div>
                  <strong>${esc(member(id)?.name||'Member')}</strong>
                </div>
                <button data-cn-block="0" data-peer="${esc(id)}">
                  Buka blokir
                </button>
              </div>`).join('')}

            <p class="cn-note">
              Blokir Connections menghapus hubungan dan mencegah
              permintaan baru melalui Connections.
              Pengaturan aplikasi lain tetap terpisah.
            </p>
          </section>`;

        return;
      }

      if(tab==='discover'){
        main.innerHTML=`
          <input type="search" data-cn-search
            placeholder="Cari member..."
            aria-label="Cari member"
            value="${esc(query)}">

          <div data-cn-discover-list></div>`;

        discover();
        return;
      }

      if(tab==='requests'){
        const pending=data.items.filter(
          i=>i.status==='pending'
        );

        const besties=data.items.filter(
          i=>i.status==='accepted'&&
             i.bestie?.status==='pending'
        );

        main.innerHTML=`
          ${pending.map(requestCard).join('')}

          ${besties.length?`
            <h3 class="cn-section-title">Bestie requests</h3>
            ${besties.map(i=>`
              <article class="cn-request">
                ${friendCard(i)}
                <p class="cn-note">Permintaan Bestie
                  ${i.bestie.direction==='incoming'
                    ?'masuk':'keluar'}</p>
              </article>`).join('')}
          `:''}

          ${!pending.length&&!besties.length
            ?'<p class="cn-note">Belum ada permintaan baru.</p>'
            :''}`;

        return;
      }

      const friends=data.items.filter(
        i=>i.status==='accepted'
      );

      const best=friends.find(
        i=>i.bestie?.status==='accepted'
      );

      main.innerHTML=`
        <div class="cn-stats">
          <div><b>${data.stats.friends}</b><small>Friends</small></div>
          <div><b>${data.stats.closeFriends}</b><small>Close Friends</small></div>
          <div><b>${data.stats.besties}</b><small>Bestie</small></div>
        </div>

        ${best?`
          <button class="cn-bestie"
            data-cn-detail="${esc(best.peer.id)}">
            <span class="cn-eyebrow">YOUR BESTIE</span>
            <div class="cn-pair">
              ${avatar(C.S.user)}
              <span class="cn-pair-link">· · ·</span>
              ${avatar(member(best.peer.id)||best.peer)}
            </div>
            <strong>${esc(best.peer.name)}</strong>
            <small>Better together.</small>
          </button>
        `:''}

        <div class="cn-list-header">
          <h3>Friends</h3>
          <button data-cn-close-filter
            aria-pressed="${closeOnly}">
            ${closeOnly?'Semua teman':'Close Friends'}
          </button>
        </div>

        ${friends.filter(i=>!closeOnly||i.closeFriend)
          .map(friendCard).join('')||
          '<p class="cn-note">Belum ada teman dalam koleksi ini.</p>'}

        <button class="cn-primary"
          data-cn-tab="discover">Temukan teman</button>`;
    }

    async function load(){
      const result=await Promise.all([
        API.get(base),
        API.get('/api/members/directory')
      ]);

      if(!alive())return;

      data=result[0];
      members=result[1].items||[];

      paint();
    }

    async function detail(peer){
      const result=await API.get(
        base+'/detail/'+encodeURIComponent(peer)
      );

      if(!alive())return;

      currentPeer=peer;

      main.innerHTML=window.PunkConnectionProfile.render(
        result,member(peer)
      );
    }

    root.addEventListener('input',e=>{
      if(e.target.matches('[data-cn-search]')){
        query=e.target.value;
        discover();
      }
    });

    root.addEventListener('change',async e=>{
      if(busy||!alive())return;

      const t=e.target;

      if(!t.matches('[data-cn-close-friend],[data-cn-receiving]')){
        return;
      }

      busy=true;
      const value=t.checked;

      try{
        if(t.matches('[data-cn-close-friend]')){
          await API.post(base+'/close-friend',{
            peerId:t.dataset.peer,value
          });

          if(alive())await detail(t.dataset.peer);
        }else{
          await API.post(base+'/settings',{
            receiving:value
          });
          await load();
        }
      }catch(err){
        t.checked=!value;
        status(err.message);
      }finally{busy=false;}
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b)return;

      if(b.hasAttribute('data-cn-close')){
        close();
        return;
      }

      if(!alive()||busy||!data)return;

      busy=true;
      status('');

      try{
        const peer=b.dataset.peer;

        if(b.dataset.cnTab){
          tab=b.dataset.cnTab;
          await load();

        }else if(b.dataset.cnDetail){
          await detail(b.dataset.cnDetail);

        }else if(b.hasAttribute('data-cn-back')){
          await load();

        }else if(b.hasAttribute('data-cn-close-filter')){
          closeOnly=!closeOnly;
          paint();

        }else if(b.dataset.cnRequest){
          await API.post(base+'/request',{
            peerId:b.dataset.cnRequest
          });

          tab='requests';
          await load();

        }else if(b.dataset.cnDecision){
          const action=b.dataset.cnDecision;

          if(action==='remove'&&
             !confirm('Hapus pertemanan ini?'))return;

          await API.post(base+'/decision',{
            peerId:peer,action
          });

          await load();

        }else if(b.dataset.cnBestie){
          const action=b.dataset.cnBestie;

          if(action==='remove'&&
             !confirm('Akhiri atau batalkan status Bestie?'))return;

          await API.post(base+'/bestie',{
            peerId:peer,action
          });

          await detail(peer);

        }else if(b.dataset.cnBlock!==undefined||
                 b.hasAttribute('data-cn-block-select')){
          const target=peer||$('[data-cn-block-peer]')?.value;
          const value=b.dataset.cnBlock!=='0';

          if(!target)throw new Error('Pilih member dahulu.');

          if(value&&!confirm('Blokir hubungan Connections ini?'))return;

          await API.post(base+'/block',{
            peerId:target,value
          });

          await load();

        }else if(b.dataset.cnOpen){
          const action=b.dataset.cnOpen;

          close();

          if(action==='gift'){
            window.PunkGiftStudio.open(peer);
          }else if(action==='letter'){
            window.PunkPostOffice.open(peer);
          }else if(action==='social'){
            window.PunkPersonalization.openSocialStudio(peer);
          }
        }
      }catch(err){
        status(err.message||'Permintaan gagal.');
      }finally{busy=false;}
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      main.textContent='Memuat connections...';
      await load();

      if(initialPeer&&alive()){
        const existing=data.items.find(
          i=>i.peer.id===String(initialPeer)
        );

        if(existing?.status==='accepted'){
          await detail(initialPeer);

        }else if(existing?.status==='pending'){
          tab='requests';
          paint();
        }
      }

    }catch(err){
      status(err.message);
    }
  }

  window.PunkConnections={open};

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-connections]');

    if(b){
      C.shut();
      open(b.dataset.peer||'');
    }
  });
})();
