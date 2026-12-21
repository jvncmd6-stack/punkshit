(function () {
  'use strict';

  const C=window.PunkCore;
  const M=window.PunkIDMod=window.PunkIDMod||{};
  const requests=new Map();
  const titles={track:'Lagu profil',album:'Album profil',playlist:'Playlist profil',artist:'Artis profil'};

  function normalizeSpotifyUrl(raw) {
    try {
      const url=new URL(String(raw||'').trim());
      if(url.origin!=='https://open.spotify.com'||url.username||url.password)return '';
      const path=url.pathname.replace(/^\/intl-[a-z-]+\//i,'/').replace(/\/$/,'');
      return /^\/(track|album|playlist|artist)\/[a-z0-9]{22}$/i.test(path)?url.origin+path:'';
    } catch { return ''; }
  }

  function safeCover(value) {
    try {
      const url=new URL(value);
      return url.protocol==='https:' && /(^|\.)(scdn\.co|spotifycdn\.com)$/.test(url.hostname)?url.href:'';
    } catch { return ''; }
  }

  function metadata(url) {
    if(requests.has(url))return requests.get(url);
    const task=Promise.resolve().then(()=>fetch('https://open.spotify.com/oembed?url='+encodeURIComponent(url),{
      credentials:'omit',signal:AbortSignal.timeout(8000)
    })).then(response=>response.ok?response.json():null)
      .then(data=>data?.title?{title:String(data.title).slice(0,160),artist:String(data.author_name||'Spotify').slice(0,100),cover:safeCover(data.thumbnail_url)}:null)
      .catch(()=>null).then(data=>{
        if(!data&&requests.get(url)===task)requests.delete(url);
        return data;
      });
    if(requests.size>=64)requests.delete(requests.keys().next().value);
    requests.set(url,task);
    return task;
  }

  async function hydrate(url) {
    const data=await metadata(url);
    if(!data)return;
    document.querySelectorAll('[data-pid64-track]').forEach(row=>{
      if(row.dataset.pid64Track!==url)return;
      row.querySelector('[data-pid64-title]').textContent=data.title;
      row.querySelector('[data-pid64-artist]').textContent=data.artist;
      if(data.cover){
        const image=row.querySelector('img');
        if(image.getAttribute('src')===data.cover)return;
        image.onerror=()=>{image.hidden=true};
        image.src=data.cover;
        image.hidden=false;
      }
    });
  }

  function renderSpotifyCard(value) {
    const url=normalizeSpotifyUrl(value);
    if(!url)return '';
    const fallback=titles[url.split('/')[3]]||'Musik profil';
    queueMicrotask(()=>hydrate(url));
    return '<a class="pid64-music" data-pid64-track="'+C.esc(url)+'" href="'+C.esc(url)+'" target="_blank" rel="noopener noreferrer">'+
      '<span class="pid64-music-art"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/></svg><img alt="" hidden></span>'+
      '<span class="pid64-music-copy"><strong data-pid64-title>'+fallback+'</strong><span data-pid64-artist>Spotify</span></span>'+
      '<span class="pid64-music-link">Buka Spotify <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l8-8M6 4h6v6"/></svg></span></a>';
  }

  M.normalizeSpotifyUrl=normalizeSpotifyUrl;
  M.renderSpotifyCard=renderSpotifyCard;
})();
