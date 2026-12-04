(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  if(window.__livePresenceBound)return;
  window.__livePresenceBound=true;

  const S=C.S;

  let owner='';
  let lastSuccess=0;
  let lastAttempt=0;
  let busy=false;
  let overlay=null;
  let users=[];
  let generation=0;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  function photo(u){
    if(!u.photoUrl)return '';

    try{
      const url=new URL(
        API.assetUrl(u.photoUrl),
        location.href
      );

      return ['https:','http:'].includes(url.protocol)
        ?url.href:'';
    }catch{
      return '';
    }
  }

  function valid(){
    return lastSuccess>0 &&
      Date.now()-lastSuccess<45000;
  }

  function render(){
    const list=valid()?users:[];

    S.liveOnlineUsers=list;

    const count=document.getElementById('wc');
    const faces=document.getElementById('wf');

    if(count){
      count.textContent=!valid()
        ?'Menyambungkan...'
        :list.length+' member online di OS';
    }

    if(faces){
      faces.innerHTML=list.slice(0,5).map(u=>{
        const url=photo(u);

        return url
          ?`<img src="${esc(url)}" alt="">`
          :`<i style="background:#638875">
            ${esc((u.name||'?')[0])}
          </i>`;
      }).join('');
    }

    if(overlay){
      const body=overlay.querySelector('[data-lp-body]');

      body.innerHTML=!valid()
        ?'<p>Status belum tersedia.</p>'
        :list.map(u=>`
          <div style="display:flex;align-items:center;
            gap:12px;padding:12px;
            background:#ffffff09;border-radius:12px;
            margin-bottom:8px">

            <div style="width:42px;height:42px;
              border-radius:50%;background:#536d62;
              overflow:hidden;display:grid;place-items:center">

              ${photo(u)
                ?`<img src="${esc(photo(u))}"
                  style="width:100%;height:100%;
                  object-fit:cover">`
                :esc((u.name||'?')[0])}
            </div>

            <div style="flex:1">
              <strong>${esc(u.name)}</strong>

              ${u.id===owner?' <small>(Lu)</small>':''}

              <div style="font-size:11px;color:#9bd8ad">
                ● Online OS
              </div>
            </div>

            <small style="opacity:.8">
              ${u.absenToday?'Sudah absen':'Belum absen'}
            </small>
          </div>`).join('')||
          '<p>Tidak ada member online.</p>';
    }
  }

  function resetIdentity(){
    const id=String(S.user?.id||'');

    if(id===owner)return;

    owner=id;
    generation++;
    users=[];
    lastSuccess=0;
    lastAttempt=0;
    busy=false;

    if(overlay){
      overlay.remove();
      overlay=null;
    }

    render();
  }

  async function heartbeat(){
    resetIdentity();

    if(!owner || document.hidden || busy)return;

    const token=generation;
    busy=true;
    lastAttempt=Date.now();

    try{
      const data=await API.post(
        '/api/os/presence/heartbeat',{}
      );

      if(token!==generation ||
         owner!==String(S.user?.id||''))return;

      users=Array.isArray(data.users)?data.users:[];
      lastSuccess=Date.now();

    }catch{
      // Jangan pertahankan status lama tanpa batas.
      if(!valid())users=[];

    }finally{
      if(token===generation){
        busy=false;
        render();
      }
    }
  }

  function open(){
    if(overlay || !owner)return;

    const root=document.createElement('div');

    root.style.cssText=`
      position:fixed;inset:0;z-index:100001;
      background:#101c22ef;color:#f5f7f7;
      overflow:auto`;

    root.innerHTML=`
      <div style="max-width:520px;margin:auto;
        padding:20px 14px 60px">

        <div style="display:flex;
          justify-content:space-between;align-items:center">

          <div>
            <small style="color:#a0d6ba">LIVE PRESENCE</small>
            <h2 style="margin:5px 0">Who's Online?</h2>
          </div>

          <button data-lp-close
            style="padding:10px;border:0;
            border-radius:10px">Close</button>
        </div>

        <p style="font-size:12px;opacity:.7">
          Member yang sedang membuka Punkshit OS.
          Status absensi ditampilkan secara terpisah.
        </p>

        <div data-lp-body></div>
      </div>`;

    overlay=root;

    root.onclick=e=>{
      if(e.target.closest('[data-lp-close]')){
        root.remove();
        overlay=null;
      }
    };


    root.classList.add('ps-p-shell','lp-dialog');
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Live Presence');

    document.body.appendChild(root);

    render();
    heartbeat();
  }

  function tick(){
    resetIdentity();

    if(!valid() && users.length){
      users=[];
      render();
    }

    if(owner && !document.hidden &&
       Date.now()-lastAttempt>=15000){
      heartbeat();
    }
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('#wc,#wf')){
      open();
    }
  });

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)heartbeat();
  });

  setInterval(tick,1000);
  tick();

  window.PunkLivePresence={render,open};
})();
