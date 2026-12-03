(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const S=C.S;

  if(window.__communityActivityBound)return;
  window.__communityActivityBound=true;

  const cache={
    owner:'',
    data:null,
    loading:false,
    claiming:false,
    error:'',
    request:0,
    updated:0
  };

  const identity=()=>String(S.user?.id||'');

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  function sync(){
    if(cache.owner===identity())return;

    Object.assign(cache,{
      owner:identity(),
      data:null,
      loading:false,
      claiming:false,
      error:'',
      updated:0,
      request:cache.request+1
    });
  }

  function refresh(){
    if(S.curApp==='markas')C.refresh();
  }

  async function load(force=false){
    sync();

    if(!identity() || cache.loading)return;

    if(!force && Date.now()-cache.updated<60000)return;

    const token=++cache.request;
    const owner=identity();

    cache.loading=true;

    try{
      const data=await API.get('/api/community/activity');

      if(token!==cache.request || owner!==identity())return;

      cache.data=data;
      cache.error='';

    }catch(e){
      if(token===cache.request){
        cache.error='Activity Center belum tersedia.';
      }

    }finally{
      if(token===cache.request && owner===identity()){
        cache.loading=false;
        cache.updated=Date.now();
        refresh();
      }
    }
  }

  function bar(value,max){
    const percent=Math.min(100,Math.max(
      0,Number(value)/Math.max(1,Number(max))*100
    ));

    return `<div style="
      height:6px;background:#8883;
      border-radius:10px;overflow:hidden">
      <div style="height:100%;width:${percent}%;
        background:#83a95c;border-radius:10px">
      </div>
    </div>`;
  }

  function button(text,attr,value,disabled=false){
    return `<button type="button"
      ${attr}="${esc(value)}"
      ${disabled?'disabled':''}
      style="border:0;border-radius:9px;
      padding:8px 12px;font-size:11px;
      font-weight:700;background:#bdd96a;
      color:#20251b;opacity:${disabled?.5:1}">
      ${esc(text)}
    </button>`;
  }

  function quest(q){
    return `<div style="
      background:#8881;padding:12px;
      margin-top:8px;border-radius:12px">

      <div style="display:flex;gap:10px;
        align-items:center;justify-content:space-between">

        <div>
          <strong style="font-size:13px">
            ${esc(q.name)}
          </strong>
          <div style="font-size:10px;opacity:.65;
            margin-top:3px">${esc(q.desc)}</div>
        </div>

        <strong style="font-size:12px;white-space:nowrap">
          +${Number(q.reward)} PSC
        </strong>
      </div>

      <div style="margin:10px 0">
        ${bar(q.progress,q.target)}
      </div>

      <div style="display:flex;align-items:center;
        justify-content:space-between">

        <small style="opacity:.7">
          ${Number(q.progress)}/${Number(q.target)}
        </small>

        ${button(
          q.claimed?'Claimed':
          q.completed?'Claim Reward':'In Progress',
          'data-community-claim',q.id,
          q.claimed||!q.completed||cache.claiming
        )}
      </div>
    </div>`;
  }

  function render(){
    sync();

    if(!cache.loading && !cache.claiming){
      load();
    }

    const d=cache.data;

    return `<section class="grp" style="
      margin:12px 0;padding:14px;border-radius:18px">

      <div style="display:flex;align-items:center;
        justify-content:space-between">

        <div>
          <small style="opacity:.65;letter-spacing:1px">
            COMMUNITY LIFE
          </small>
          <h3 style="margin:4px 0">Activity Center</h3>
        </div>

        ${button('Refresh','data-community-refresh','1')}
      </div>

      ${cache.error?
        `<p style="font-size:11px">
          ${esc(cache.error)}
        </p>`:''}

      ${!d?'<p>Loading activity...</p>':`

        <div style="display:grid;
          grid-template-columns:1fr 1fr;gap:8px;margin:12px 0">

          <div style="padding:12px;border-radius:12px;
            background:#8881">
            <small>Active Members</small>
            <h2 style="margin:5px 0">
              ${Number(d.community.members)}
            </h2>
          </div>

          <div style="padding:12px;border-radius:12px;
            background:#8881">
            <small>Today's Activities</small>
            <h2 style="margin:5px 0">
              ${Number(d.community.activities)}
            </h2>
          </div>
        </div>

        <div style="padding:12px;
          background:#8881;border-radius:12px">

          <strong>Community Goal</strong>

          <p style="font-size:11px;opacity:.7">
            ${Number(d.community.members)}/
            ${Number(d.community.target)} active members
          </p>

          ${bar(d.community.members,d.community.target)}
        </div>

        <h4>Daily Missions</h4>

        ${d.quests.filter(q=>q.kind==='daily')
          .map(quest).join('')}

        <h4>Weekly Missions</h4>

        ${d.quests.filter(q=>q.kind==='weekly')
          .map(quest).join('')}

        <p style="font-size:10px;opacity:.6">
          Aktivitas natural, bukan spam.
          Semua progres mengikuti waktu WIB.
        </p>
      `}
    </section>`;
  }

  const previous=C.Views.markas;

  if(typeof previous==='function'){
    C.Views.markas=function(){
      return previous.apply(this,arguments)+render();
    };
  }

  document.addEventListener('click',async e=>{
    sync();

    if(e.target.closest('[data-community-refresh]')){
      return load(true);
    }

    const t=e.target.closest('[data-community-claim]');

    if(!t || cache.claiming)return;

    const token=cache.request;
    const owner=identity();

    cache.claiming=true;
    t.disabled=true;

    try{
      const data=await API.post(
        '/api/community/quest/claim',
        {questId:t.dataset.communityClaim}
      );

      if(token!==cache.request || owner!==identity())return;

      cache.data=data;
      cache.updated=Date.now();
      cache.error='';

      alert('Reward diterima: +'+data.reward+' PSC');

    }catch(err){
      if(owner===identity()){
        cache.error=err.message||'Klaim reward gagal.';
      }

    }finally{
      if(owner===identity()){
        cache.claiming=false;
        refresh();
      }
    }
  });
})();
