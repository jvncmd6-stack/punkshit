(() => {
  const C = window.PunkCore, S = C.S;
  const $ = id => document.getElementById(id);
  const stamp = value => {
    if (!value) return NaN;
    const n = Number(value);
    return Number.isFinite(n) ? (n < 1e11 ? n * 1000 : n) : Date.parse(value);
  };
  function agenda(events, now) {
    if (!Array.isArray(events)) return null;
    return events.filter(e => e?.title && !e.cancelled &&
      !/cancel|draft|closed|ended|archived/i.test(e.status || '') &&
      Number.isFinite(stamp(e.startsAt)) &&
      stamp(e.endsAt || e.startsAt) > now)
      .sort((a,b) => stamp(a.startsAt) - stamp(b.startsAt))[0];
  }
  let account='',activeEvents=[],refreshAt=0,generation=0;
  function syncAgenda(){
    const id=String(S.user?.id||'');
    if(account!==id){activeEvents=[];account=id;refreshAt=0;generation++}
    if(!id||Date.now()<refreshAt||!window.PunkAPI?.get)return;
    refreshAt=Date.now()+120000;const request=++generation;
    window.PunkAPI.get('/api/community/events').then(res=>{
      if(account!==id||request!==generation||!Array.isArray(res.events))return;
      activeEvents=res.events.filter(e=>['upcoming','live','active'].includes(e.phase));
      window.renderCompact();
    }).catch(()=>{});
  }
  window.renderCompact = () => {
    window.check36?.();
    syncAgenda();
    window.syncCompactNews?.();
    const now = Date.now(), u = S.user, e = u && agenda([...(S.events||[]),...activeEvents], now);
    const start = stamp(e?.startsAt);
    const duo=!!u&&Number(window.duoCount4)>0;
    $('priority').dataset.act='app';
    $('priority').removeAttribute?.('data-rooms36');
    $('priority').removeAttribute?.('data-resume69');
    $('priority').removeAttribute?.('data-open-first-letter69');
    $('priority').dataset.id = e ? 'event' : 'gue';
    $('eyebrow').textContent = e ? (start <= now ? 'BERLANGSUNG' : 'AGENDA TERDEKAT') : 'PUNK ID';
    $('headline').textContent = e ? e.title : u?.name || 'PunkID';
    $('subtitle').textContent = e ? new Date(start).toLocaleString('id-ID', {
      timeZone:'Asia/Jakarta', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'
    }) + ' WIB  →' : 'Buka identitas dan pajangan →';
    const first=!!u&&window.PunkWelcome69?.pending?.();
    const resume=!!u&&(!e||start>now)&&window.resumeNotice69?.();
    if(first){
      delete $('priority').dataset.act;
      $('priority').dataset.openFirstLetter69='';
      $('eyebrow').textContent='BUAT LU';
      $('headline').textContent='Surat Pertama';
      $('subtitle').textContent='Buka sambutan Markas →';
    }else if(duo){
      delete $('priority').dataset.act;
      $('priority').dataset.rooms36='';
      $('eyebrow').textContent='ARENA · DUO';
      $('headline').textContent=window.duoCount4+' sesi perlu dicek';
      $('subtitle').textContent='Buka undangan dan sesi →';
    }else if(resume){
      delete $('priority').dataset.act;
      $('priority').dataset.resume69='';
      $('eyebrow').textContent='SAMBUNG LAGI';
      $('headline').textContent=resume.title;
      $('subtitle').textContent=resume.action+' →';
    }
    $('headline').parentElement.title = $('headline').textContent;
  };
  window.renderCompact();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) window.renderCompact();
  });
  setInterval(() => { if (!document.hidden) window.renderCompact(); }, 60000);
})();
