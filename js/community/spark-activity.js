(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const esc=C.esc;

  let overlay=null;
  let sequence=0;

  function flame(streak=0){
    const n=Number(streak)||0;
    const i='sparkEvolution'+(++sequence);

    const colors=n>=100
      ?['#f6e6c4','#c2a36c']
      :n>=60
        ?['#e6d2fb','#8c80ba']
        :n>=30
          ?['#c9e3df','#689c99']
          :n>=14
            ?['#f2c3bb','#be7377']
            :n>=7
              ?['#efcd9e','#d09a64']
              :['#eadfba','#b4a57e'];

    return `<svg viewBox="0 0 180 180"
      class="se-flame" aria-hidden="true">

      <defs>
        <linearGradient id="${i}body" x2="50%" y2="100%">
          <stop stop-color="${colors[0]}"/>
          <stop offset="1" stop-color="${colors[1]}"/>
        </linearGradient>

        <radialGradient id="${i}glow">
          <stop stop-color="${colors[0]}" stop-opacity=".2"/>
          <stop offset="1" stop-color="${colors[0]}" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <circle cx="90" cy="84" r="76"
        fill="url(#${i}glow)"/>

      <ellipse cx="90" cy="151"
        rx="44" ry="7" fill="#000" opacity=".2"/>

      <g class="se-flame-body">
        <path d="M87 18C98 39 74 52 106 70
          C116 55 126 51 129 48
          C127 80 151 91 145 118
          C139 143 119 153 89 151
          C56 153 34 134 35 107
          C34 86 50 66 60 57
          C52 85 69 81 76 65
          C87 46 77 37 87 18Z"
          fill="url(#${i}body)" stroke="${colors[0]}"
          stroke-width="1.2"/>

        <path d="M88 89C104 106 81 109 112 126
          C106 141 94 144 79 139
          C67 134 63 123 71 110Z"
          fill="#fff" opacity=".22"/>

        <ellipse cx="72" cy="108" rx="4.5" ry="6"
          fill="#423b35"/>

        <ellipse cx="105" cy="108" rx="4.5" ry="6"
          fill="#423b35"/>

        <path d="M82 121Q89 127 96 121"
          stroke="#53473d" fill="none"
          stroke-width="2" stroke-linecap="round"/>

        <ellipse cx="59" cy="120" rx="7" ry="3"
          fill="#e5a4a0" opacity=".5"/>

        <ellipse cx="118" cy="120" rx="7" ry="3"
          fill="#e5a4a0" opacity=".5"/>
      </g>

      ${n>=30?`
        <g fill="${colors[0]}" class="se-sparkles">
          <path d="M30 45l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
          <path d="M145 26l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>
        </g>`:''}

      ${n>=100?`
        <path d="M72 35L66 17L83 25L90 9
          L99 25L115 17L109 35Z"
          fill="#e5c78d" stroke="#f1e1b5"/>
      `:''}
    </svg>`;
  }

  function date(t){
    return new Intl.DateTimeFormat('id-ID',{
      dateStyle:'long',
      timeZone:'Asia/Jakarta'
    }).format(new Date(t));
  }

  function pending(item){
    return `<article class="se-pending">
      <span class="se-kicker">LEGACY VERIFICATION</span>
      <h3>${esc(item.partner.name)}</h3>
      <p>Konfirmasi bahwa hubungan Spark lama ini benar-benar
        milik lu dan partner tersebut.</p>

      <div class="se-consent">
        <span>Persetujuan lu</span>
        <strong>${item.myConsent?'Disetujui':'Belum'}</strong>
      </div>

      <div class="se-consent">
        <span>Persetujuan partner</span>
        <strong>${item.partnerConsent?'Disetujui':'Belum'}</strong>
      </div>

      <button class="se-primary"
        data-se-confirm="${Number(item.pairId)}"
        data-allow="${item.myConsent?'0':'1'}">
        ${item.myConsent?'Tarik persetujuan':'Konfirmasi hubungan'}
      </button>

      <small>Jangan konfirmasi jika lu tidak mengenali partner ini.</small>
    </article>`;
  }

  function verified(item){
    const milestones=item.milestones||[];
    const next=item.next;

    const previous=milestones.filter(
      m=>m.reached
    ).at(-1)?.min||0;

    const percent=next
      ?Math.round(Math.max(0,Math.min(1,
        (item.streak-previous)/(next.min-previous)
      ))*100)
      :100;

    return `<article class="se-collection">
      <section class="se-hero">
        <span class="se-kicker">${esc(item.evolution.name)}</span>

        ${flame(item.streak)}

        <h3>${esc(item.petName)}</h3>
        <p>Partner: ${esc(item.partner.name)}</p>

        <div class="se-stats">
          <div><strong>${item.streak}</strong><small>Hari</small></div>
          <div><strong>${item.xp}</strong><small>XP</small></div>
        </div>
      </section>

      <div class="se-progress">
        <div class="se-track">
          <span style="width:${percent}%"></span>
        </div>
        <small>${next
          ?esc(next.name)+' · '+Math.max(0,next.min-item.streak)+' hari lagi'
          :'Seluruh evolusi tercapai'}</small>
      </div>

      ${!item.legacyReady?`
        <p class="se-warning">
          Username partner berubah. Identitas Evolution tetap
          tersimpan, tetapi fitur Spark lama masih perlu disinkronkan.
        </p>`:''}

      <section class="se-section">
        <h4>Milestone Collection</h4>

        <div class="se-milestones">
          ${milestones.map(m=>`
            <div class="se-medal ${m.reached?'reached':''}">
              ${flame(m.min)}
              <strong>${esc(m.name)}</strong>
              <small>${m.min} hari</small>
              <span>${m.reached?'Unlocked':'Locked'}</span>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="se-section">
        <h4>Together Today</h4>

        ${item.quests.map(q=>`
          <div class="se-quest">
            <div>
              <strong>${esc(q.name)}</strong>
              <small>${esc(q.desc)}</small>
            </div>
            <span>${q.progress}/${q.target}</span>
          </div>
        `).join('')}

        <small>Aktivitas ini tidak memberikan reward PSC tambahan.</small>
      </section>

      <section class="se-section">
        <h4>Shared Memories</h4>

        ${item.memories?`
          <div class="se-memory-stats">
            <div><strong>${item.memories.notes}</strong><small>Catatan</small></div>
            <div><strong>${item.memories.capsules}</strong><small>Kapsul</small></div>
            <div><strong>${item.memories.photos}</strong><small>Foto</small></div>
          </div>
        `:`
          <p class="se-note">Journal belum diaktifkan oleh kedua partner.</p>
        `}

        <p class="se-note">Spark dibuat ${esc(date(item.createdAt))}</p>

        ${item.friendshipSince?`
          <p class="se-note">Friends sejak ${esc(date(item.friendshipSince))}</p>
        `:''}

        <button class="se-secondary"
          data-se-connections="${esc(item.partner.id)}">
          Lihat Connections
        </button>

        <button class="se-secondary" data-se-open>
          Buka Spark Studio
        </button>
      </section>
    </article>`;
  }

  async function open(){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell se-shell';
    root.style.zIndex='100085';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Spark Evolution');

    root.innerHTML=`
      <div class="se-wrap">
        <header class="se-header">
          <h2>Evolution</h2>
          <button data-se-close aria-label="Tutup">✕</button>
        </header>

        <main data-se-body></main>
        <p data-se-status role="status"></p>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const body=root.querySelector('[data-se-body]');
    const status=root.querySelector('[data-se-status]');

    let busy=false;

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function close(){
      root.remove();
      if(overlay===root)overlay=null;
    }

    function paint(data){
      if(!alive())return;

      body.innerHTML=data.items.map(item=>
        item.identity==='verified'
          ?verified(item):pending(item)
      ).join('')||
        '<p class="se-note">Belum ada pasangan Spark yang tersedia.</p>';
    }

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-se-close')){
        close();
        return;
      }

      if(busy||!alive())return;

      busy=true;
      status.textContent='';

      try{
        if(b.dataset.seConfirm){
          const allow=b.dataset.allow==='1';

          if(allow&&!confirm(
            'Lu mengenali hubungan Spark lama ini dan menyetujui penguncian identitas akun?'
          ))return;

          const result=await API.post(
            '/api/spark/evolution/confirm',
            {
              pairId:Number(b.dataset.seConfirm),
              allow
            }
          );

          paint(result);

        }else if(b.dataset.seConnections){
          const peer=b.dataset.seConnections;
          close();
          window.PunkConnections?.open(peer);

        }else if(b.hasAttribute('data-se-open')){
          close();
          C.openApp('spark');
        }

      }catch(err){
        if(alive())status.textContent=err.message;
      }finally{
        busy=false;
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      body.textContent='Memuat koleksi...';

      paint(await API.get('/api/spark/evolution'));

    }catch(err){
      if(alive())status.textContent=err.message;
    }
  }

  window.PunkSparkEvolution={open};

  const previous=C.Views.markas;

  if(typeof previous==='function'){
    C.Views.markas=function(){
      return previous.apply(this,arguments)+`
        <button class="se-entry" data-open-spark-activity>
          <span>
            <strong>Spark Evolution</strong>
            <small>Perjalanan dan kenangan bersama partner.</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>`;
    };
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-spark-activity]')){
      open();
    }
  });
})();
