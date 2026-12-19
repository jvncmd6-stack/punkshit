(function(){
  const C=window.PunkCore;
  const D=window.PunkDiscoveryData;

  if(!C || !D)return;
  if(window.__punkLivingHome)return;
  window.__punkLivingHome=true;

  const S=C.S;
  const home=document.getElementById('home');

  if(!home)return;

  const esc=C.esc;

  const arrow=`<svg width="18" height="18"
    viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round">
    <path d="m9 18 6-6-6-6"/>
  </svg>`;

  const coffee=`<svg viewBox="0 0 100 100"
    aria-hidden="true">
    <defs>
      <linearGradient id="lh-cup" x2=".8" y2="1">
        <stop stop-color="#f7ebd5"/>
        <stop offset="1" stop-color="#b8aa98"/>
      </linearGradient>
    </defs>
    <ellipse cx="49" cy="83" rx="34" ry="8"
      fill="#000" opacity=".17"/>
    <ellipse cx="49" cy="77" rx="34" ry="8"
      fill="#d8c9b7"/>
    <path d="M73 44Q94 40 91 57Q87 72 72 67"
      fill="none" stroke="#cfbda6" stroke-width="9"/>
    <path d="M21 36L25 65Q30 79 49 79
      Q68 79 73 65L78 36Z" fill="url(#lh-cup)"/>
    <ellipse cx="49.5" cy="36" rx="28.5" ry="9"
      fill="#eadbc6"/>
    <ellipse cx="49.5" cy="36" rx="23" ry="6"
      fill="#79513a"/>
    <g fill="none" stroke="#fff" opacity=".45"
      stroke-width="2.5" stroke-linecap="round">
      <path d="M40 25Q32 16 40 8"/>
      <path d="M54 23Q46 15 54 4"/>
    </g>
  </svg>`;

  const section=document.createElement('section');
  section.className='lh-intro';

  section.innerHTML=`
    <header class="lh-heading">
      <div class="lh-date" data-lh-date></div>
      <h2 data-lh-greeting>Welcome home.</h2>
      <p>Tempat lu kembali, kapan pun.</p>
    </header>

    <div class="lh-raka">
      <div class="lh-raka-copy">
        <small class="lh-kicker">MARKAS</small>
        <h3 data-lh-routine>Ruang utama</h3>
        <p data-lh-dialog>Cek surat, undangan, atau agenda terdekat.</p>
        <button type="button" data-lh-open="kotak">
          Buka Kotak ${arrow}
        </button>
      </div>
      <div class="lh-art">${coffee}</div>
    </div>`;

  home.prepend(section);

  const actions=document.createElement('section');

  actions.className='lh-discovery';

  actions.innerHTML=`
    <button type="button" class="lh-news"
      data-lh-open="updates">
      <span class="lh-news-mark">
        <svg viewBox="0 0 24 24" width="22" height="22"
          fill="none" stroke="currentColor"
          stroke-width="1.6" stroke-linejoin="round">
          <path d="M12 2l2.5 6.5L21 11l-6.5 2.5L12 20
            l-2.5-6.5L3 11l6.5-2.5Z"/>
          <path d="M20 2v5M17.5 4.5h5"/>
        </svg>
      </span>

      <span class="lh-news-copy">
        <small data-lh-new>WHAT'S NEW</small>
        <strong>A place to belong.</strong>
        <span>Kenali update terbaru.</span>
      </span>

      ${arrow}
    </button>

    <div class="lh-app-heading">
      <strong>Applications</strong>
      <button type="button" data-lh-open="explore">
        Explore all ${arrow}
      </button>
    </div>`;

  document.getElementById('launcher').before(actions);

  function readSeen(){
    if(!S.user?.id)return false;

    try{
      return localStorage.getItem(
        'punk_release_seen_'+S.user.id
      )===D.version;
    }catch(_){return false;}
  }

  function seen(){
    if(!S.user?.id)return;

    try{
      localStorage.setItem(
        'punk_release_seen_'+S.user.id,D.version
      );
    }catch(_){}

    update();
  }

  function time(){
    const d=new Date();

    const hour=Number(new Intl.DateTimeFormat(
      'en-GB',{
        timeZone:'Asia/Jakarta',
        hour:'2-digit',hourCycle:'h23'
      }
    ).format(d));

    return {
      hour,
      date:new Intl.DateTimeFormat('id-ID',{
        timeZone:'Asia/Jakarta',
        weekday:'long',day:'numeric',month:'long'
      }).format(d)
    };
  }

  function routine(h){
    const remote=window.PunkRakaState?.current();

    if(remote){
      return remote.enabled?remote.routine:'Sedang offline';
    }

    if(h>=5 && h<10)return 'Kopi pagi';
    if(h>=10 && h<16)return 'Lagi santai';
    if(h>=16 && h<23)return 'Ruang utama';
    return 'Jam tenang';
  }

  function dialog(h){
    const remote=window.PunkRakaState?.current();

    if(remote){
      return remote.enabled
        ?remote.dialogue
        :'Mas Raka lagi nggak aktif.';
    }

    if(!S.user)return 'Masuk dulu, cuy.';

    if(!S.user.absenToday){
      return 'Udah absen belum? Jangan lupa mampir ke Kas.';
    }

    if(h>=5 && h<10){
      return 'Pagi cuy. Kopi dulu sebelum mulai ribut.';
    }

    if(h>=10 && h<16){
      return 'Lagi gabut? Coba mampir ke Arena.';
    }

    if(h>=16 && h<23){
      return 'Cek surat, undangan, atau agenda terdekat.';
    }

    return 'Udah malem. Jangan lupa istirahat juga.';
  }

  function update(){
    const t=time();
    const name=String(
      S.user?.name||''
    ).trim().split(/\s+/)[0].slice(0,20);

    const greeting=t.hour<10 && t.hour>=5
      ?'Selamat pagi'
      :t.hour>=10 && t.hour<16
      ?'Selamat siang'
      :t.hour>=16 && t.hour<19
      ?'Selamat sore':'Selamat malam';

    section.querySelector('[data-lh-date]')
      .textContent=t.date;

    section.querySelector('[data-lh-greeting]')
      .textContent=name?greeting+', '+name+'.':'Welcome home.';

    section.querySelector('[data-lh-routine]')
      .textContent=routine(t.hour);

    section.querySelector('[data-lh-dialog]')
      .textContent=dialog(t.hour);

    actions.querySelector('[data-lh-new]').textContent=
      readSeen()?'RELEASE NOTES':'NEW UPDATE';

    const island=document.getElementById('isl-txt');
    if(island && !S.curApp){
      island.textContent=S.user
        ?S.user.absenToday?'PUNKSHIT.OS':'Daily check-in'
        :'PUNKSHIT.OS';
    }
  }


  document.addEventListener('punk-raka-state',update);

  function available(f){
    return typeof C.Views[f.id]==='function'
      || Boolean(window.PUNK_CONFIG?.ICONS?.[f.id]);
  }

  function shortcut(f){
    return `<button type="button"
      class="lh-feature"
      data-lh-guide="${esc(f.id)}">
      ${C.ico(f.id)}
      <span>
        <strong>${esc(f.name)}</strong>
        <small>${esc(f.text)}</small>
      </span>
      ${arrow}
    </button>`;
  }

  function explore(){
    C.sheet(`
      <div class="lh-sheet">
        <small class="lh-kicker">DISCOVERY CENTER</small>
        <h2>Explore your world.</h2>
        <p>Kenali fitur dan cara menggunakannya.</p>

        <input type="search" data-lh-search
          placeholder="Cari aplikasi..."
          aria-label="Cari aplikasi">

        <div data-lh-feature-list>
          ${D.features.filter(available).map(shortcut).join('')}
        </div>
      </div>
    `);
  }

  function guide(id){
    const f=D.features.find(x=>x.id===id);
    if(!f || !available(f))return;

    C.sheet(`
      <div class="lh-sheet">
        <small class="lh-kicker">${esc(f.group)}</small>
        <h2>${esc(f.name)}</h2>
        <p>${esc(f.text)}</p>

        <ol class="lh-steps">
          ${f.steps.map(s=>`<li>${esc(s)}</li>`).join('')}
        </ol>

        <button class="btn" data-lh-launch="${esc(id)}">
          Buka ${esc(f.name)}
        </button>
        <button class="btn b2" data-lh-tour="${esc(id)}">
          Panduan langkah demi langkah
        </button>
        <button class="btn b2" data-lh-open="explore">
          Kembali ke Discovery
        </button>
      </div>
    `);
  }

  function updates(){
    C.sheet(`
      <div class="lh-sheet">
        <small class="lh-kicker">WHAT'S NEW</small>
        <div class="lh-release-hero">
          <span>${esc(D.version)}</span>
          <h2>A place to belong.</h2>
          <p>Lebih personal. Lebih dekat.</p>
        </div>

        ${D.releases.map(r=>`
          <section class="lh-release">
            <small>${esc(r.version)} · ${esc(r.date)}</small>
            <h3>${esc(r.title)}</h3>
            <p>${esc(r.summary)}</p>

            ${r.changes.map(([title,desc])=>`
              <div class="lh-change">
                <strong>${esc(title)}</strong>
                <p>${esc(desc)}</p>
              </div>
            `).join('')}
          </section>
        `).join('')}

        <button class="btn" data-lh-open="explore">
          Explore the update
        </button>
      </div>
    `);

    seen();
  }

  function raka(){
    if(window.PunkRakaLiving){
      window.PunkRakaLiving.open();
      return;
    }

    const t=time();

    C.sheet(`
      <div class="lh-sheet">
        <small class="lh-kicker">MARKAS</small>
        <div class="lh-raka-preview">${coffee.replace(
          /lh-cup/g,'lh-cup-preview'
        )}</div>

        <h2>${esc(routine(t.hour))}</h2>
        <p>${esc(dialog(t.hour))}</p>

        <button class="btn" data-lh-launch="kas">
          Cek absen gua
        </button>

        <button class="btn b2" data-lh-launch="warga">
          Cari teman nongkrong
        </button>

        <button class="btn b2" data-lh-launch="arena">
          Main dulu
        </button>


        <button class="btn b2" data-open-memory-box>
          Buka Memory Box
        </button>

        <button class="btn b2" data-open-post-office>
          Tulis surat
        </button>

        <button class="btn b2" data-lh-open="updates">
          Ada update apa?
        </button>
      </div>
    `);
  }

  document.addEventListener('click',e=>{
    const open=e.target.closest('[data-lh-open]');

    if(open){
      const id=open.dataset.lhOpen;
      if(id==='raka')raka();
      if(id==='explore')explore();
      if(id==='updates')updates();
      return;
    }

    const help=e.target.closest('[data-lh-guide]');
    if(help)return guide(help.dataset.lhGuide);

    const launch=e.target.closest(
      '[data-lh-launch],[data-lh-tour]'
    );

    if(launch){
      const id=launch.dataset.lhLaunch
        || launch.dataset.lhTour;

      C.shut();
      C.openApp(id);

      if(launch.dataset.lhTour){
        setTimeout(()=>{
          if(S.curApp===id){
            window.PunkTour?.start(id,true);
          }
        },400);
      }
    }
  });

  document.addEventListener('input',e=>{
    if(!e.target.matches('[data-lh-search]'))return;

    const q=e.target.value.trim().toLowerCase();

    const list=document.querySelector(
      '[data-lh-feature-list]'
    );

    if(list){
      list.innerHTML=D.features.filter(f=>
        available(f) &&
        (f.name+' '+f.text+' '+f.group)
          .toLowerCase().includes(q)
      ).map(shortcut).join('')||
      '<p>Fitur tidak ditemukan.</p>';
    }
  });

  // Use existing state changes instead of network polling.
  const wallet=document.getElementById('wp');

  if(wallet){
    new MutationObserver(update).observe(wallet,{
      childList:true,
      characterData:true,
      subtree:true
    });
  }

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)update();
  });

  setInterval(()=>{
    if(!document.hidden)update();
  },60000);

  update();
})();
