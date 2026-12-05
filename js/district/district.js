(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const W=window.PunkDistrictWorld;
  const N=window.PunkDistrictNavigation;
  const S=window.PunkDistrictScenery;
  const D=window.PunkDistrictDestinations;

  const esc=C.esc;

  let overlay=null;

  async function open(){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell district-shell';
    root.style.zIndex='100140';

    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Punkshit District');

    root.innerHTML=`
      <div class="district-wrap">
        <header class="district-header">
          <div>
            <small>YOUR NEIGHBORHOOD</small>
            <h2>District</h2>
          </div>

          <button data-district-close
            aria-label="Tutup District">✕</button>
        </header>

        <div class="district-meta">
          <span data-district-time></span>
          <span>Living world</span>
        </div>

        <div class="district-camera-controls">
          <button data-district-zoom="out"
            aria-label="Perkecil peta">−</button>
          <button data-district-zoom="fit">Peta</button>
          <button data-district-zoom="follow">Karakter</button>
          <button data-district-zoom="in"
            aria-label="Perbesar peta">+</button>
        </div>
        <div class="district-map-wrap">
          ${S.art()}

          <div class="district-map-loading">
            Memuat avatar...
          </div>
        </div>

        <div class="district-info"
          data-district-info>

          <strong>Welcome to the neighborhood.</strong>

          <p>Tap bangunan untuk berjalan ke sana.</p>
        </div>

        <details class="district-location-menu">
          <summary>Jelajahi lokasi</summary>
          <div class="district-location-list">
          ${W.locations.map(b=>`
            <button data-district-go="${b.id}">
              <span>${esc(b.name)}</span>
              <small>›</small>
            </button>
          `).join('')}
          </div>
        </details>
        <button class="district-back"
          data-district-home>
          Kembali ke tengah District
        </button>

        <p class="district-note"
          data-district-status role="status"></p>
      </div>`;

    overlay=root;
    document.body.appendChild(root);

    const $=s=>root.querySelector(s);

    const svg=$('[data-district-map]');
    const info=$('[data-district-info]');

    let actor=null;
    let multiplayer=null;
    let environment=null;
    let arrived='';
    let target='';
    let camera=null;

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function status(value){
      if(alive()){
        $('[data-district-status]').textContent=value;
      }
    }

    function updateTime(){
      if(!alive()){
        close();
        return;
      }

      const t=W.time();

      $('[data-district-time]').textContent=
        t.label+' · '+t.clock+' WIB';

      S.atmosphere(svg,t.phase);
    }

    const timer=setInterval(updateTime,15000);

    function close(){
      clearInterval(timer);
      document.removeEventListener(
        'visibilitychange',visibility
      );

      multiplayer?.destroy();
      environment?.destroy();
      camera?.destroy();
      actor?.destroy();
      root.remove();

      if(overlay===root)overlay=null;
    }

    function visibility(){
      if(!alive())return close();

      if(document.hidden){
        actor?.stop();
        target='';
        arrived='';
        mark('');

        info.innerHTML=`
          <strong>Exploration paused.</strong>
          <p>Tap lokasi untuk melanjutkan.</p>`;
      }else{
        updateTime();
      }
    }

    document.addEventListener(
      'visibilitychange',visibility
    );

    function mark(id){
      root.querySelectorAll(
        '[data-district-go]'
      ).forEach(el=>{
        el.dataset.active=String(
          el.dataset.districtGo===id
        );
      });
    }

    function destination(place){
      if(!alive()||!actor||actor.moving()){
        return;
      }

      const b=W.get(place);

      if(!b)return;

      arrived=place;

      const buttons=D.list(place);

      info.innerHTML=`
        <h3>${esc(b.name)}</h3>
        <p>${esc(b.subtitle)}</p>

        <div class="district-actions">
          ${buttons.map(([id,name])=>`
            <button data-district-enter="${id}">
              ${esc(name)}
            </button>
          `).join('')||
            '<small>Fasilitas belum tersedia.</small>'}
        </div>`;

      mark(place);
    }

    function go(place){
      if(!alive()||!actor)return;

      const b=W.get(place);

      if(!b)return;

      arrived='';
      target=place;
      mark(place);

      info.innerHTML=`
        <strong>Menuju ${esc(b.name)}</strong>
        <p>On the way...</p>`;

      if(!actor.move(b.door,()=>{
        if(alive()&&target===place){
          destination(place);
        }
      })){
        status('Jalur belum tersedia.');
        target='';
        mark('');
      }else{
        status('');
      }
    }

    function freeWalk(p){
      if(!actor||!alive())return;

      const point=N.snap(p);

      if(!point){
        status('Pilih jalan atau area terbuka.');
        return;
      }

      const moved=actor.move(point,()=>{
        if(!alive())return;

        info.innerHTML=`
          <strong>Take your time.</strong>
          <p>Pilih lokasi yang ingin lu kunjungi.</p>`;
      });

      if(moved){
        arrived='';
        target='';
        mark('');
        status('');

        if(actor.moving()){
          info.innerHTML='<strong>Exploring...</strong>';
        }
      }else{
        status('Jalur terhalang.');
      }
    }

    svg.addEventListener('click',e=>{
      if(!actor||!alive())return;

      const character=e.target.closest(
        '[data-district-actor]'
      );

      if(character){
        if(character.dataset.districtActor==='peer'){
          multiplayer?.inspect(character.dataset.peerId);
        }else if(character.dataset.districtActor==='self'){
          actor.greet();
        }
        return;
      }

      const building=e.target.closest(
        '[data-district-location]'
      );

      if(building){
        go(building.dataset.districtLocation);
        return;
      }

      const matrix=svg.getScreenCTM();

      if(!matrix)return;

      const point=svg.createSVGPoint();

      point.x=e.clientX;
      point.y=e.clientY;

      const p=point.matrixTransform(
        matrix.inverse()
      );

      freeWalk(p);
    });

    svg.addEventListener('keydown',e=>{
      const building=e.target.closest(
        '[data-district-location]'
      );

      if(building&&['Enter',' '].includes(e.key)){
        e.preventDefault();
        go(building.dataset.districtLocation);
      }
    });

    root.onclick=e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-district-close')){
        return close();
      }

      if(!alive()||!actor)return;

      if(b.dataset.districtZoom){
        return camera?.control(b.dataset.districtZoom);
      }

      if(b.dataset.districtGo){
        const menu=b.closest('details');
        if(menu)menu.open=false;
        return go(b.dataset.districtGo);
      }

      if(b.hasAttribute('data-district-home')){
        return freeWalk(W.spawn);
      }

      if(b.dataset.districtEnter&&arrived&&
         !actor.moving()){

        const door=W.get(arrived)?.door;
        const p=actor.position();

        if(!door||Math.hypot(
          p.x-door.x,p.y-door.y
        )>8){
          arrived='';
          status('Berjalan ke pintu masuk terlebih dahulu.');
          return;
        }

        const id=b.dataset.districtEnter;
        const place=arrived;

        const available=D.list(place).some(
          a=>a[0]===id
        );

        if(!available){
          status('Fasilitas belum tersedia.');
          return;
        }

        close();

        window.PunkNavigation.navigate(
          ()=>D.enter(place,id),
          ()=>open()
        );
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    updateTime();

    try{
      const me=await API.get(
        '/api/personalization/me'
      );

      if(!alive())return close();

      actor=window.PunkDistrictActor.mount(
        svg,me.avatar,W.spawn
      );

      camera=window.PunkDistrictCamera.mount(
        svg,actor,root
      );

      multiplayer=window.PunkDistrictMultiplayer.mount({
        root,svg,actor,uid,
        closeDistrict:close
      });

      environment=window.PunkDistrictEnvironment.mount(
        svg,alive,()=>{
          close();

          window.PunkNavigation.navigate(
            ()=>window.PunkRakaLiving.open(),
            ()=>open()
          );
        }
      );

      $('.district-map-loading')?.remove();

    }catch(err){
      if(alive()){
        $('.district-map-loading').textContent=
          'Avatar belum tersedia. Buka ulang District.';

        status(err.message||'Gagal memuat avatar.');
      }
    }
  }

  window.PunkDistrict={open};
})();
