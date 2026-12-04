(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  if(!C?.Views?.markas || !API)return;

  let loading=false;
  let updated=0;
  let goals=[];
  let error='';

  const esc=v=>String(v??'').replace(
    /[&<>"']/g,c=>({
      '&':'&amp;',
      '<':'&lt;',
      '>':'&gt;',
      '"':'&quot;',
      "'":'&#39;'
    })[c]
  );

  function content(){
    if(error){
      return `<small>${esc(error)}</small>`;
    }

    if(!goals.length){
      return '<small>Loading community goals...</small>';
    }

    return goals.map(g=>{
      const progress=Math.max(0,Number(g.progress)||0);
      const target=Math.max(1,Number(g.target)||1);
      const pct=Math.min(100,progress/target*100);

      return `<div style="margin-top:14px">
        <div style="display:flex;
          align-items:center;justify-content:space-between">
          <strong>${esc(g.title)}</strong>
          <small>${progress}/${target}</small>
        </div>

        <div style="height:7px;margin:8px 0;
          background:#ffffff12;border-radius:8px;
          overflow:hidden">

          <div style="height:100%;width:${pct}%;
            background:#bdd96a;border-radius:8px">
          </div>
        </div>

        <small style="opacity:.65">
          ${g.completed?'Completed':
            g.period==='daily'?'Daily Goal':'Weekly Goal'}
        </small>
      </div>`;
    }).join('');
  }

  async function load(force=false){
    if(loading)return;
    if(!force && Date.now()-updated<60000)return;

    loading=true;

    try{
      const result=await API.get(
        '/api/community/goals'
      );

      goals=result.goals||[];
      error='';

    }catch(e){
      error=e.message||'Gagal memuat goals.';

    }finally{
      updated=Date.now();
      loading=false;

      document.querySelectorAll(
        '[data-community-goals]'
      ).forEach(el=>{
        el.innerHTML=content();
      });
    }
  }

  const old=C.Views.markas;

  C.Views.markas=function(){
    load();

    return old.apply(this,arguments)+`
      <div class="grp"
        style="padding:16px;margin:12px 0">

        <small style="color:#bdd96a">
          COMMUNITY PROGRESS
        </small>

        <h3>Community Goals</h3>

        <p style="font-size:12px;opacity:.7">
          Satu tongkrongan, satu target.
        </p>

        <div data-community-goals>
          ${content()}
        </div>

        <button class="btn b2"
          style="margin-top:14px"
          data-refresh-goals>
          Refresh
        </button>
      </div>`;
  };

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-refresh-goals]')){
      load(true);
    }
  });
})();
