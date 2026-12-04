(function(){
  'use strict';

  const C=window.PunkCore;
  const M=window.PunkIDMod;

  if(!C||!M)return;

  const cache=new Map();
  const pending=new Map();
  const hydrated=new WeakSet();
  let active=null;
  let scheduled=false;

  function parse(value){
    try{
      const url=new URL(String(value||'').trim());

      if(url.protocol!=='https:'||
         url.hostname!=='open.spotify.com'||
         url.port||url.username||url.password)return null;

      const match=url.pathname
        .replace(/^\/intl-[a-z-]+\//i,'/')
        .match(/^\/(track|album|playlist|artist)\/([a-zA-Z0-9]{22})\/?$/);

      if(!match)return null;

      const [,kind,id]=match;

      return {
        kind,id,
        url:`https://open.spotify.com/${kind}/${id}`
      };
    }catch{
      return null;
    }
  }

  function normalize(value){
    return parse(value)?.url||'';
  }

  function visible(node){
    if(!node?.isConnected||document.hidden)return false;

    const sheet=node.closest('#sh');
    const app=node.closest('#av');

    if(sheet&&!sheet.classList.contains('open'))return false;
    if(app&&!app.classList.contains('open'))return false;

    if(app&&!sheet&&document.querySelector('#sh.open')){
      return false;
    }

    if(node.closest('[inert],[hidden]'))return false;

    return node.getClientRects().length>0;
  }

  function stop(){
    if(!active)return;

    active.frame.remove();

    if(active.button.isConnected){
      active.button.setAttribute('aria-expanded','false');
      active.button.setAttribute('aria-label','Putar Spotify');
      active.button.innerHTML=playIcon();
    }

    active=null;
  }

  function playIcon(){
    return `<svg viewBox="0 0 24 24"
      width="21" height="21" fill="currentColor"
      aria-hidden="true">
      <path d="M8 5v14l11-7z"/>
    </svg>`;
  }

  function closeIcon(){
    return `<svg viewBox="0 0 24 24"
      width="21" height="21" fill="currentColor"
      aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2"/>
    </svg>`;
  }

  function card(value){
    const track=parse(value);

    if(!track)return '';

    return `
      <section class="lp-soundtrack"
        data-lp-track="${track.id}"
        data-lp-kind="${track.kind}">

        <div class="lp-track-row">

          <div class="lp-track-cover">
            <svg width="24" height="24"
              viewBox="0 0 24 24" fill="none"
              stroke="currentColor" stroke-width="1.6">
              <path d="M9 18V5l12-2v13"/>
              <ellipse cx="6" cy="18" rx="3" ry="2"/>
              <ellipse cx="18" cy="16" rx="3" ry="2"/>
            </svg>
            <img data-lp-cover hidden alt="">
          </div>

          <div class="lp-track-copy">
            <small>PROFILE SOUNDTRACK</small>
            <strong data-lp-title>Spotify</strong>
            <span data-lp-sub>Lagu profil</span>
          </div>

          <button type="button" data-lp-play
            class="lp-play"
            aria-label="Putar Spotify"
            aria-expanded="false">
            ${playIcon()}
          </button>

        </div>

        <div data-lp-player></div>

        <a class="lp-external"
          href="${track.url}"
          target="_blank"
          rel="noopener noreferrer">
          Buka di Spotify
        </a>
      </section>`;
  }

  async function metadata(track){
    if(cache.has(track.url)){
      return cache.get(track.url);
    }

    if(pending.has(track.url)){
      return pending.get(track.url);
    }

    const task=(async()=>{
      const controller=new AbortController();

      const timer=setTimeout(
        ()=>controller.abort(),8000
      );

      try{
        const response=await fetch(
          'https://open.spotify.com/oembed?url='+
          encodeURIComponent(track.url),
          {
            signal:controller.signal,
            credentials:'omit'
          }
        );

        if(!response.ok)throw Error('Metadata unavailable');

        const data=await response.json();

        const result={
          title:String(data.title||'Spotify').slice(0,180),
          artist:String(data.author_name||'Spotify').slice(0,100),
          cover:''
        };

        try{
          const image=new URL(data.thumbnail_url);

          if(image.protocol==='https:'&&
            (
              image.hostname==='i.scdn.co'||
              image.hostname.endsWith('.scdn.co')||
              image.hostname.endsWith('.spotifycdn.com')
            )
          ){
            result.cover=image.href;
          }
        }catch{}

        if(cache.size>=100){
          cache.delete(cache.keys().next().value);
        }

        cache.set(track.url,result);
        return result;

      }finally{
        clearTimeout(timer);
      }
    })();

    pending.set(track.url,task);

    try{
      return await task;
    }finally{
      pending.delete(track.url);
    }
  }

  async function hydrate(root){
    if(hydrated.has(root)||!visible(root))return;

    const track=parse(
      'https://open.spotify.com/'+
      root.dataset.lpKind+'/'+root.dataset.lpTrack
    );

    if(!track)return;

    hydrated.add(root);

    try{
      const data=await metadata(track);

      if(!root.isConnected)return;

      root.querySelector('[data-lp-title]')
        .textContent=data.title;

      root.querySelector('[data-lp-sub]')
        .textContent=data.artist;

      if(data.cover){
        const image=root.querySelector('[data-lp-cover]');

        image.onerror=()=>{image.hidden=true};
        image.src=data.cover;
        image.hidden=false;
      }

    }catch{
      if(root.isConnected){
        root.querySelector('[data-lp-sub]')
          .textContent='Buka player untuk melihat lagu';
      }
    }
  }

  function play(button){
    if(active?.button===button){
      stop();
      return;
    }

    stop();

    const root=button.closest('[data-lp-track]');

    if(!visible(root))return;

    const track=parse(
      'https://open.spotify.com/'+
      root.dataset.lpKind+'/'+root.dataset.lpTrack
    );

    if(!track)return;

    const frame=document.createElement('iframe');

    frame.src=
      'https://open.spotify.com/embed/'+
      track.kind+'/'+track.id;

    frame.title='Spotify player';
    frame.width='100%';
    frame.height=track.kind==='track'?'152':'352';

    frame.allow=
      'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';

    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.style.border='0';

    root.querySelector('[data-lp-player]')
      .replaceChildren(frame);

    button.innerHTML=closeIcon();

    button.setAttribute('aria-expanded','true');
    button.setAttribute('aria-label','Tutup player');

    active={
      frame,button,root,
      owner:String(C.S.user?.id||'')
    };
  }

  function refresh(){
    scheduled=false;

    if(active&&(
      !visible(active.root)||
      active.owner!==String(C.S.user?.id||'')
    )){
      stop();
    }

    document.querySelectorAll('[data-lp-track]')
      .forEach(hydrate);
  }

  function schedule(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(refresh);
  }

  M.normalizeSpotifyUrl=normalize;
  M.renderSpotifyCard=card;

  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-lp-play]');

    if(!button)return;

    event.preventDefault();
    play(button);
  });

  new MutationObserver(schedule).observe(document.body,{
    childList:true,
    subtree:true,
    attributes:true,
    attributeFilter:['class','inert','hidden']
  });

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();
    else schedule();
  });

  window.addEventListener('pagehide',stop);

  window.PunkProfileSoundtrack={parse,normalize,stop};
})();
