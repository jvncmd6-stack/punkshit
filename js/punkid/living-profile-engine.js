(function(){
  'use strict';

  const C=window.PunkCore;
  const API=window.PunkAPI;
  const P=window.PunkPersonalization;

  const scenes=new Map();
  const reduced=matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const identity=()=>String(C.S.user?.id||'');

  function visible(host){
    if(!host.isConnected||document.hidden)return false;

    if(host.closest('[inert],[aria-hidden="true"]')){
      return false;
    }

    if(!host.getClientRects().length)return false;

    const sheet=host.closest('#sh');

    if(sheet&&!sheet.classList.contains('open')){
      return false;
    }

    const app=host.closest('#av');

    if(app&&!app.classList.contains('open')){
      return false;
    }

    const r=host.getBoundingClientRect();

    return r.bottom>0&&r.top<innerHeight;
  }

  function stop(scene){
    cancelAnimationFrame(scene.frame);
    scene.frame=0;
    scene.last=0;
    scene.layer?.classList.add('lpe-paused');

    if(scene.avatar){
      P.motion?.reset(scene.avatar);
    }
  }

  function destroy(scene){
    stop(scene);
    scene.token++;
    scene.layer?.remove();
    scenes.delete(scene.host);
  }

  function makeActor(kind){
    const actor=document.createElement('button');

    actor.type='button';
    actor.className='lpe-actor lpe-'+kind;

    actor.setAttribute(
      'aria-label',
      kind==='avatar'?'Sapa avatar':'Sapa Spark'
    );

    actor.onclick=e=>{
      e.preventDefault();
      e.stopPropagation();

      const art=actor.firstElementChild;

      if(!art||reduced.matches)return;

      if(window.PunkProfileCosmeticMotion
        ?.play(actor,art))return;

      art.animate([
        {translate:'0 0'},
        {translate:'0 -12px'},
        {translate:'0 0'}
      ],{
        duration:420,
        easing:'ease-in-out'
      });
    };

    return actor;
  }

  function place(actor,x,bounce=0,face=1){
    if(!actor)return;

    actor.style.left=x+'px';

    actor.style.transform=
      'translateY('+bounce+'px)';

    const art=actor.querySelector('svg');

    if(art){
      art.style.setProperty('--lpe-facing',face);
    }
  }

  function tick(scene,now){
    scene.frame=0;

    if(!visible(scene.host)||!scene.layer)return;

    const width=scene.layer.clientWidth;

    if(width<100)return;

    scene.layer.classList.remove('lpe-paused');

    const dt=scene.last
      ?Math.min(.05,(now-scene.last)/1000)
      :0;

    scene.last=now;

    const left=scene.cosmetics?.left?60:12;
    const right=Math.max(
      left,width-(scene.avatar?64:44)
        -(scene.cosmetics?.right?52:0)
    );

    scene.x=Math.max(left,Math.min(
      right,scene.x??right
    ));

    if(!reduced.matches){
      if(now>scene.restUntil&&
         scene.cosmetics?.motion!=='idle'){
        const speed=21;

        scene.x+=scene.direction*speed*dt;

        if(scene.x<=left||scene.x>=right){
          scene.x=Math.max(left,Math.min(
            right,scene.x
          ));

          scene.direction*=-1;
          scene.restUntil=now+1800;
        }
      }
    }

    const walking=!reduced.matches&&
      now>scene.restUntil&&
      scene.cosmetics?.motion!=='idle';

    const step=walking
      ?Math.abs(Math.sin(now/140))*-3
      :0;

    place(
      scene.avatar,scene.x,step*.45,
      scene.direction
    );

    if(scene.avatar){
      if(walking){
        P.motion?.walk(
          scene.avatar,now/16,
          scene.direction,0,.65
        );
      }else{
        P.motion?.reset(scene.avatar);
      }
    }

    const target=scene.avatar
      ?scene.x-scene.direction*42
      :scene.x;

    scene.petX??=target;

    scene.petX+=(target-scene.petX)*
      Math.min(1,dt*4);

    place(
      scene.pet,
      Math.max(0,Math.min(width-38,scene.petX)),
      reduced.matches?0:Math.sin(now/360)*3,
      1
    );

    if(!reduced.matches){
      scene.frame=requestAnimationFrame(
        t=>tick(scene,t)
      );
    }
  }

  function safeSvg(host,markup){
    const doc=new DOMParser().parseFromString(
      String(markup),'image/svg+xml'
    );

    if(doc.querySelector('parsererror')||
       doc.documentElement.localName!=='svg'){
      return false;
    }

    doc.querySelectorAll(
      'script,foreignObject,iframe,image,a'
    ).forEach(el=>el.remove());

    for(const el of doc.querySelectorAll('*')){
      for(const attr of [...el.attributes]){
        if(/^on/i.test(attr.name)||
           (/href$/i.test(attr.name)&&
            !attr.value.startsWith('#'))){
          el.removeAttribute(attr.name);
        }
      }
    }

    host.replaceChildren(
      document.importNode(doc.documentElement,true)
    );

    return true;
  }

  function render(scene,data){
    stop(scene);
    scene.layer?.remove();

    scene.layer=null;
    scene.avatar=null;
    scene.pet=null;

    if(!data.avatar&&!data.spark)return;

    const banner=scene.host.querySelector('.pb');

    if(!banner)return;

    const layer=document.createElement('div');

    layer.className='lpe-layer';

    scene.layer=layer;
    window.PunkProfileCosmeticMotion
      ?.decorate(scene,layer,data);
    scene.avatar=null;
    scene.pet=null;

    if(data.avatar){
      const actor=makeActor('avatar');

      if(safeSvg(actor,P.renderAvatar(data.avatar))){
        scene.avatar=actor;
        layer.append(actor);
      }
    }

    if(data.spark){
      try{
        const actor=makeActor('spark');

        const art=window.PunkCompanionArt
          ?.render(data.spark);

        if(art instanceof Node){
          actor.append(art);
          scene.pet=actor;
          layer.append(actor);
        }
      }catch{}
    }

    if(!layer.childElementCount)return;

    const anchor=banner.querySelector('.hd');

    if(anchor){
      anchor.after(layer);
    }else{
      banner.append(layer);
    }

    scene.last=0;

    stop(scene);
    tick(scene,performance.now());
  }

  async function load(scene){
    if(scene.loading)return;

    scene.loading=true;

    const token=++scene.token;
    const owner=identity();

    try{
      const uid=scene.host.dataset.livingMember;
      const own=uid===owner;

      const [avatar,spark]=await Promise.all([
        API.get(own
          ?'/api/living-profile/me'
          :'/api/living-profile/member/'+
            encodeURIComponent(uid)
        ),
        API.get('/api/spark-companion/profile/'+
          encodeURIComponent(uid)
        ).catch(()=>null)
      ]);

      if(token!==scene.token||
         !scene.host.isConnected||
         identity()!==owner)return;

      const data={
        avatar:own&&!avatar.showAvatar
          ?null:avatar.avatar,
        spark:spark?.companion||null,
        cosmetics:avatar.cosmetics||{}
      };

      const signature=JSON.stringify(data);

      if(signature!==scene.signature){
        scene.signature=signature;
        render(scene,data);
      }

      scene.loadedAt=Date.now();

    }catch{
      scene.signature='';
      scene.layer?.remove();
      stop(scene);
    }finally{
      scene.loading=false;
    }
  }

  function scan(){
    const owner=identity();

    for(const scene of scenes.values()){
      if(!scene.host.isConnected||
         scene.owner!==owner){
        destroy(scene);
        continue;
      }

      if(!visible(scene.host)){
        stop(scene);
        continue;
      }

      if(scene.layer){
        scene.layer.classList.remove('lpe-paused');
      }

      if(Date.now()-scene.loadedAt>15000){
        load(scene);
      }

      if(!scene.frame&&scene.layer){
        tick(scene,performance.now());
      }
    }

    if(!owner||document.hidden)return;

    document.querySelectorAll(
      '.lp-profile[data-living-member]'
    ).forEach(host=>{
      if(scenes.has(host)||!visible(host))return;

      const scene={
        host,owner,
        direction:-1,
        restUntil:performance.now()+1000,
        frame:0,last:0,token:0,
        loadedAt:0
      };

      scenes.set(host,scene);
      load(scene);
    });
  }

  async function settings(button){
    if(button.disabled)return;

    button.disabled=true;

    const owner=identity();

    try{
      const old=await API.get(
        '/api/living-profile/me'
      );

      if(identity()!==owner)return;

      const enabled=!old.showAvatar;

      if(enabled&&!confirm(
        'Tampilkan avatar lu di profil member?'
      ))return;

      await API.post(
        '/api/living-profile/settings',
        {showAvatar:enabled}
      );

      if(identity()!==owner)return;

      button.textContent=enabled
        ?'Sembunyikan avatar'
        :'Tampilkan avatar';

      for(const scene of scenes.values()){
        scene.loadedAt=0;
      }

      scan();

    }catch(err){
      C.notify(
        'Living Profile','Info',err.message
      );
    }finally{
      button.disabled=false;
    }
  }

  document.addEventListener('click',e=>{
    const b=e.target.closest(
      '[data-living-avatar-toggle]'
    );

    if(b)settings(b);
  });

  document.addEventListener(
    'punk-personalization-saved',()=>{
      for(const scene of scenes.values()){
        scene.loadedAt=0;
      }
      scan();
    }
  );

  document.addEventListener(
    'visibilitychange',scan
  );

  document.addEventListener(
    'punk-profile-cosmetics-saved',()=>{
      for(const scene of scenes.values()){
        scene.loadedAt=0;
      }
      scan();
    }
  );

  setInterval(scan,1000);

  window.PunkLivingProfile={refresh:scan};
})();
