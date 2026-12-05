(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const base='/api/spark-companion';

  const mounted=new WeakMap();
  let scheduled=false;
  let account='';

  const uid=()=>String(C.S.user?.id||'');

  function clear(el){
    el.replaceChildren();
    el.hidden=true;
  }

  function paint(el,item){
    clear(el);

    if(!item||!window.PunkCompanionArt)return;

    const actor=document.createElement('button');
    actor.type='button';
    actor.className='lp-companion-actor';
    actor.setAttribute(
      'aria-label',String(item.petName||'Spark')
    );

    try{
      actor.append(
        window.PunkCompanionArt.render(item)
      );
    }catch{
      return;
    }

    const label=document.createElement('span');
    label.className='lp-companion-name';

    const name=document.createElement('strong');
    name.textContent=item.petName||'Spark';

    const detail=document.createElement('small');
    detail.textContent=
      (Number(item.streak)||0)+' hari streak';

    label.append(name,detail);
    actor.append(label);

    actor.onclick=()=>{
      if(matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches)return;

      actor.animate?.([
        {transform:'translateY(0)'},
        {transform:'translateY(-9px) scale(1.04)'},
        {transform:'translateY(0)'}
      ],{
        duration:420,
        easing:'ease-out'
      });
    };

    el.dataset.position=
      item.position==='left'?'left':'right';

    el.append(actor);
    el.hidden=false;
  }

  function visible(el){
    return el.isConnected&&
      !document.hidden&&
      Boolean(el.parentElement?.getClientRects().length)&&
      !el.parentElement?.closest('[hidden]')&&
      !el.closest('[inert]')&&
      (
        el.closest('#sh')
          ?el.closest('#sh.open')
          :el.closest('#av.open')&&
            !document.querySelector('#sh.open')
      );
  }

  async function load(el,force=false){
    const viewer=uid();
    const owner=el.dataset.companionOwner||viewer;

    if(!viewer||!owner||!visible(el)){
      clear(el);
      return;
    }

    let state=mounted.get(el);

    if(!state||state.viewer!==viewer||
       state.owner!==owner){
      clear(el);

      state={
        viewer,owner,
        pending:false,time:0
      };

      mounted.set(el,state);
    }

    if(state.pending||
       (!force&&Date.now()-state.time<15000)){
      return;
    }

    state.pending=true;

    try{
      const data=await API.get(
        base+'/profile/'+encodeURIComponent(owner)
      );

      if(
        mounted.get(el)!==state||
        viewer!==uid()||
        !visible(el)
      )return;

      paint(el,data.companion||null);

    }catch{
      if(mounted.get(el)===state)clear(el);

    }finally{
      state.pending=false;
      state.time=Date.now();
    }
  }

  function scan(force=false){
    const viewer=uid();

    document.querySelectorAll(
      '[data-lp-companion]'
    ).forEach(el=>{
      if(account!==viewer){
        mounted.delete(el);
        clear(el);
      }

      if(visible(el)){
        void load(el,force);
      }else{
        mounted.delete(el);
        if(!el.hidden||el.childNodes.length)clear(el);
      }
    });

    account=viewer;
  }

  function schedule(){
    if(scheduled)return;

    scheduled=true;

    requestAnimationFrame(()=>{
      scheduled=false;
      scan();
    });
  }

  new MutationObserver(records=>{
    if(records.some(r=>
      [...r.addedNodes,...r.removedNodes].some(
        n=>n.nodeType===1&&
          (
            n.matches?.('[data-lp-companion]')||
            n.querySelector?.('[data-lp-companion]')
          )
      )||
      r.type==='attributes'
    ))schedule();
  }).observe(document.body,{
    subtree:true,
    childList:true,
    attributes:true,
    attributeFilter:['class']
  });

  document.addEventListener(
    'visibilitychange',()=>{
      if(document.hidden){
        document.querySelectorAll(
          '[data-lp-companion]'
        ).forEach(el=>{
          mounted.delete(el);
          clear(el);
        });
      }else scan(true);
    }
  );

  document.addEventListener(
    'punk-companion-art-ready',
    ()=>window.PunkCompanionProfile?.refresh()
  );

  setInterval(()=>scan(),15000);
  setInterval(()=>{
    if(account!==uid())scan(true);
  },1000);

  window.PunkCompanionProfile={
    refresh(){
      document.querySelectorAll(
        '[data-lp-companion]'
      ).forEach(el=>{
        mounted.delete(el);
        clear(el);
      });

      scan(true);
    }
  };

  schedule();
})();
