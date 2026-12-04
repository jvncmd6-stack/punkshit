(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  let overlay=null;

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  function open(){
    if(overlay)return;

    const root=document.createElement('div');
    overlay=root;

    root.style.cssText=`
      position:fixed;inset:0;z-index:99999;
      background:#191c23;color:#f6f3eb;
      overflow:auto`;

    root.innerHTML=`
      <div style="max-width:600px;margin:auto;
        padding:20px 16px 50px">
        <small>SPARK BUDDIES</small>
        <h2>Evolution Journal</h2>

        <div style="display:flex;gap:8px">
          <button data-sa-refresh>Refresh</button>
          <button data-sa-close>Close</button>
        </div>

        <div data-sa-body style="margin-top:15px"></div>
      </div>`;

    document.body.appendChild(root);

    const body=root.querySelector('[data-sa-body]');
    let request=0;

    async function load(){
      const token=++request;
      const owner=String(C.S.user?.id||'');

      body.textContent='Loading...';

      try{
        const data=await API.get('/api/spark/duo-activity');

        if(token!==request || root!==overlay ||
           owner!==String(C.S.user?.id||''))return;

        body.innerHTML=data.items.map(p=>`
          <article style="background:#282d38;
            padding:16px;margin-bottom:14px;
            border-radius:16px">

            <div style="font-size:38px">
              ${esc(p.evolution.icon)}
            </div>

            <small>@${esc(p.partnerUsername)}</small>
            <h2 style="margin:5px 0">${esc(p.petName)}</h2>
            <strong>${esc(p.evolution.name)}</strong>

            <p>${Number(p.streak)} Days Together</p>

            <p style="font-size:12px;opacity:.7">
              ${p.next
                ?'Next evolution: '+esc(p.next.name)+
                 ' · '+Number(p.next.min)+' days'
                :'Maximum evolution reached'}
            </p>

            <h4>Activity Mission</h4>

            ${p.quests.map(q=>`
              <div style="background:#ffffff08;
                border-radius:10px;padding:12px">

                <strong>${esc(q.name)}</strong>
                <p style="font-size:12px">
                  ${esc(q.desc)}
                </p>
                <small>${q.completed
                  ?'Completed'
                  :Number(q.progress)+'/'+Number(q.target)}
                </small>
              </div>`).join('')}

            <h4>Evolution Collection</h4>

            <div style="display:grid;
              grid-template-columns:repeat(2,1fr);gap:8px">

              ${p.milestones.map(m=>`
                <div style="padding:10px;
                  border-radius:10px;background:#ffffff08;
                  opacity:${m.reached?1:.45}">
                  <span style="font-size:24px">
                    ${esc(m.icon)}
                  </span>
                  <div style="font-size:12px">
                    ${esc(m.name)}
                  </div>
                  <small>${Number(m.min)} days</small>
                </div>`).join('')}
            </div>
          </article>`).join('')||
          '<p>Belum ada partner Spark aktif.</p>';

      }catch(e){
        if(token===request){
          body.textContent=e.message||'Spark unavailable.';
        }
      }
    }

    root.onclick=e=>{
      if(e.target.closest('[data-sa-close]')){
        request++;
        root.remove();
        overlay=null;
      }

      if(e.target.closest('[data-sa-refresh]'))load();
    };

    load();
  }

  const previous=C.Views.markas;

  if(typeof previous==='function'){
    C.Views.markas=function(){
      return previous.apply(this,arguments)+`
        <section class="grp" style="
          margin:12px 0;padding:14px;border-radius:16px">

          <small>SPARK EVOLUTION</small>
          <h3>Beyond the Streak</h3>
          <p style="font-size:12px">
            Lihat evolusi, milestone dan misi Spark lu.
          </p>

          <button data-open-spark-activity
            style="width:100%;padding:12px;
            background:#bdd96a;color:#20251b;
            border:0;border-radius:10px;font-weight:800">
            Open Evolution Journal
          </button>
        </section>`;
    };
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-spark-activity]')){
      open();
    }
  });
})();
