(function(){
  const P=window.PunkPersonalization;
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;

  const endpoint='/api/personalization/social';

  let overlay=null;

  const labels={
    pending:'Menunggu persetujuan',
    accepted:'Siap digunakan',
    declined:'Ditolak',
    cancelled:'Dibatalkan',
    expired:'Kedaluwarsa'
  };

  async function open(initialPeer=''){
    if(overlay)return;

    const owner=String(C.S.user?.id||'');

    if(!owner)return;

    const root=document.createElement('div');

    root.className='ps-p-shell social-studio';
    root.style.zIndex='100050';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Social Studio');

    overlay=root;

    root.innerHTML=`
      <div class="ps-p-content ss-wrap">
        <header class="ss-header">
          <h2>Social Studio</h2>
          <button data-ss-close aria-label="Tutup">✕</button>
        </header>
        <div data-ss-view></div>
        <p data-ss-status role="status"></p>
      </div>`;

    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const body=$('[data-ss-view]');

    let members=[];
    let busy=false;
    let token=0;
    let selected=String(initialPeer||'');

    const active=()=>overlay===root &&
      root.isConnected &&
      owner===String(C.S.user?.id||'');

    function status(message){
      if(active()){
        $('[data-ss-status]').textContent=message;
      }
    }

    function close(){
      token++;
      root.remove();
      if(overlay===root)overlay=null;
    }

    function paint(data){
      const blocks=new Set(data.blocks||[]);

      const available=members.filter(u=>
        String(u.id)!==owner &&
        !blocks.has(String(u.id))
      );

      body.innerHTML=`
        <section class="ss-compose">
          <h3>Buat sesi bersama</h3>
          <label for="ss-peer">Member</label>
          <select id="ss-peer" data-ss-peer>
            <option value="">Pilih member</option>
            ${available.map(u=>`
              <option value="${esc(u.id)}"
                ${String(u.id)===selected?'selected':''}>
                ${esc(u.name)}
              </option>`).join('')}
          </select>

          <div class="ss-actions">
            <button data-ss-invite="photo">
              Foto bersama
            </button>
            <button data-ss-invite="visit">
              Kunjungan kamar
            </button>
          </div>
          <p class="ss-note">
            Sesi memerlukan persetujuan kedua member.
            Undangan berlaku 24 jam.
          </p>
        </section>

        <div class="ss-section-header">
          <h3>Undangan & sesi</h3>
          <button data-ss-refresh>Muat ulang</button>
        </div>

        <div class="ss-list">
          ${(data.items||[]).map(item=>`
            <article class="ss-item">
              <div class="ss-item-title">
                <strong>${esc(item.peer.name)}</strong>
                <small>
                  ${item.kind==='photo'?'Photobooth':'Room Visit'}
                </small>
              </div>

              <p class="ss-note">
                ${item.direction==='incoming'
                  ?'Undangan masuk':'Undangan keluar'}
                · ${labels[item.status]||esc(item.status)}
              </p>

              <div class="ss-actions">
                ${item.status==='pending' &&
                  item.direction==='incoming'?`
                  <button data-ss-decision="accept"
                    data-id="${esc(item.id)}">Terima</button>
                  <button data-ss-decision="decline"
                    data-id="${esc(item.id)}">Tolak</button>
                `:''}

                ${item.status==='accepted'?`
                  <button data-ss-session="${esc(item.id)}">
                    Buka sesi
                  </button>
                `:''}

                ${['pending','accepted'].includes(item.status)?`
                  <button data-ss-decision="cancel"
                    data-id="${esc(item.id)}">Batalkan</button>
                `:''}
              </div>
            </article>
          `).join('')||`
            <p class="ss-note">Belum ada sesi bersama.</p>
          `}
        </div>

        <details class="ss-privacy">
          <summary>Privasi & blokir member</summary>
          <select aria-label="Pilih member untuk diblokir"
            data-ss-block-peer>
            <option value="">Pilih member</option>
            ${available.map(u=>`
              <option value="${esc(u.id)}">
                ${esc(u.name)}
              </option>
            `).join('')}
          </select>
          <button data-ss-block>Blokir undangan</button>

          ${(data.blocks||[]).map(id=>`
            <div class="ss-blocked">
              <span>${esc(
                members.find(u=>String(u.id)===String(id))?.name
                  ||'Member'
              )}</span>
              <button data-ss-unblock="${esc(id)}">
                Buka blokir
              </button>
            </div>`).join('')}
        </details>`;
    }

    async function load(){
      const current=++token;

      body.textContent='Memuat sesi...';

      const [directory,data]=await Promise.all([
        API.get('/api/members/directory'),
        API.get(endpoint)
      ]);

      if(!active()||current!==token)return;

      members=directory.items||[];
      paint(data);
    }

    async function roomSession(id){
      const [data,catalog]=await Promise.all([
        API.get(endpoint+'/session/'+encodeURIComponent(id)),
        API.get('/api/personalization/catalog')
      ]);

      if(!active())return;

      if(data.kind==='photo'){
        close();
        P.openCreativeStudio(id);
        return;
      }

      body.innerHTML=`
        <div class="ss-room-header">
          <button data-ss-refresh>Kembali</button>
          <h3>${esc(data.host.name)}'s Room</h3>
        </div>

        <div data-ss-room></div>

        <p class="ss-note">
          ${esc(data.host.name)} & ${esc(data.visitor.name)}
          · Simulasi kunjungan
        </p>

        <div class="ss-actions">
          <button data-ss-greet>Sapa bersama</button>
          <button data-ss-session="${esc(id)}">Muat ulang</button>
        </div>

        <p class="ss-note">
          Adegan ini tampil lokal dan tidak mengubah kamar host.
        </p>`;

      const ok=P.socialRoom.render(
        $('[data-ss-room]'),data,catalog
      );

      if(!ok){
        status('Ruang terlalu penuh untuk avatar pengunjung.');
        $('[data-ss-greet]').disabled=true;
      }
    }

    root.addEventListener('change',e=>{
      if(e.target.matches('[data-ss-peer]')){
        selected=e.target.value;
      }
    });

    root.onclick=async e=>{
      if(e.target.closest('[data-ss-close]')){
        close();
        return;
      }

      if(!active()||busy)return;

      const b=e.target.closest('button');

      if(!b)return;

      busy=true;
      status('');

      try{
        if(b.hasAttribute('data-ss-refresh')){
          await load();

        }else if(b.dataset.ssInvite){
          if(!selected)throw new Error('Pilih member dulu.');

          await API.post(endpoint+'/invite',{
            peerId:selected,
            kind:b.dataset.ssInvite
          });

          await load();

          status('Undangan tersedia di Social Studio penerima.');

        }else if(b.dataset.ssDecision){
          await API.post(endpoint+'/decision',{
            id:b.dataset.id,
            action:b.dataset.ssDecision
          });

          await load();

        }else if(b.dataset.ssSession){
          await roomSession(b.dataset.ssSession);

        }else if(b.hasAttribute('data-ss-greet')){
          P.socialRoom.greet($('[data-ss-room]'));

        }else if(b.hasAttribute('data-ss-block')){
          const id=$('[data-ss-block-peer]').value;

          if(!id)throw new Error('Pilih member dulu.');

          if(confirm('Blokir undangan dan batalkan sesi dengan member ini?')){
            await API.post(endpoint+'/block',{
              peerId:id,action:'block'
            });

            await load();
          }

        }else if(b.dataset.ssUnblock){
          await API.post(endpoint+'/block',{
            peerId:b.dataset.ssUnblock,
            action:'unblock'
          });

          await load();
        }
      }catch(err){
        status(err.message||'Permintaan gagal.');
      }finally{
        busy=false;
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      await load();
    }catch(err){
      status(err.message||'Social Studio belum tersedia.');
    }
  }

  P.openSocialStudio=open;

  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open-social-studio]');

    if(b){
      open(b.dataset.peer||'');
    }
  });
})();
