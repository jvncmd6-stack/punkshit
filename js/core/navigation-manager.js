(function(){
  'use strict';
  const C=window.PunkCore;
  const tg=window.Telegram?.WebApp;
  const selector=[
    '.ps-p-shell',
    '.gx-panel',
    '.ic2-panel',
    '.fb-overlay',
    '[aria-modal="true"]'
  ].join(',');
  const closeSelectors=[
    '[data-auto-close], [data-rs="close"],[data-lc-close],[data-sr-close],[data-rk-close]',
    '[data-com-action="close"]',
    '[data-wm="close"]',
    '[data-district-close]',
    '[data-cn-close]',
    '[data-se-close]',
    '[data-ce-close]',
    '[data-dc-close]',
    '[data-cr-close]',
    '[data-sw-close]',
    '[data-pub-close]',
    '[data-ss-close]',
    '[data-ct-close]',
    '[data-gs-close]',
    '[data-mb-close]',
    '[data-pc-close]',
    '[data-explore-close]',
    '[data-shop-close]',
    '[data-photo-close]',
    '[data-studio-close]',
    '[data-fest-close]',
    '[data-ec-close]',
    '[data-fb-close]',
    '[data-lp-close]',
    '[data-close]',
    '[data-gx="close"]',
    '[data-sa="close"]',
    '[data-ic2="close"]'
  ].join(',');
  const backSelectors=[
    '[data-cn-back]',
    '[data-fest-back]',
    '[data-gs-back]',
    '[data-mb-back]',
    '[data-explore-back]',
    '[data-back]'
  ].join(',');
  let overlays=[];
  let apps=[];
  let restoring=false;
  let queued=false;
  const returns=new Map();
  const registered=new WeakSet();
  const byId=id=>document.getElementById(id);
  function visible(el){
    if(!el||!el.isConnected||el.hidden)return false;
    if(!el.getClientRects().length)return false;
    const style=getComputedStyle(el);
    return style.display!=='none'&&
      style.visibility!=='hidden';
  }
  function activeApp(){
    return byId('av')?.classList.contains('open')
      ?C.S.curApp:'';
  }
  function activeSheet(){
    return byId('sh')?.classList.contains('open');
  }
  function top(){
    return overlays.filter(visible).at(-1)||null;
  }
  function closeButton(root){
    return [...root.querySelectorAll(closeSelectors)]
      .find(b=>visible(b)&&!b.disabled&&
        b.closest(selector)===root);
  }
  function internalBack(root){
    return [...root.querySelectorAll(backSelectors)]
      .find(b=>visible(b)&&!b.disabled&&
        b.closest(selector)===root);
  }
  function viewport(){
    const vv=window.visualViewport;
    const height=vv?.height||window.innerHeight;
    const width=vv?.width||window.innerWidth;
    document.documentElement.style.setProperty(
      '--ps-viewport-height',height+'px'
    );
    document.documentElement.style.setProperty(
      '--ps-viewport-width',width+'px'
    );
    document.documentElement.style.setProperty(
      '--ps-viewport-top',(vv?.offsetTop||0)+'px'
    );
    document.documentElement.style.setProperty(
      '--ps-viewport-left',(vv?.offsetLeft||0)+'px'
    );
  }
  function syncTelegram(){
    try{
      if(top()||activeSheet()||activeApp()){
        tg?.BackButton?.show();
      }else{
        tg?.BackButton?.hide();
      }
    }catch{}
  }
  function icon(){
    return `
      <svg width="21" height="21"
        viewBox="0 0 24 24"
        fill="none" stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true">
        <path d="m15 18-6-6 6-6"/>
      </svg>`;
  }
  function decorate(root){
    if(!closeButton(root))return;
    if([...root.querySelectorAll('[data-global-back]')]
      .some(b=>b.closest(selector)===root)){
      return;
    }
    const button=closeButton(root);
    const header=button.closest(
      'header,.ps-p-head,.ps-p-header'
    );
    if(header&&root.contains(header)){
      header.classList.add('ps-nav-sticky');
      const back=document.createElement('button');
      back.type='button';
      back.className='ps-nav-back';
      back.dataset.globalBack='1';
      back.setAttribute('aria-label','Kembali');
      back.innerHTML=icon();
      header.prepend(back);
    }else{
      const bar=document.createElement('div');
      bar.className='ps-nav-fallback';
      bar.innerHTML=`
        <button type="button"
          class="ps-nav-back"
          data-global-back
          aria-label="Kembali">
          ${icon()}
        </button>`;
      root.prepend(bar);
    }
  }
  let account=String(C.S.user?.id||'');
  function scan(){
    queued=false;
    const uid=String(C.S.user?.id||'');
    if(uid!==account){
      account=uid;
      apps=[];
      returns.clear();
      appReturn=null;
    }
    const old=overlays.slice();
    overlays=overlays.filter(el=>el.isConnected);
    for(const root of document.querySelectorAll(selector)){
      if(!visible(root))continue;
      if(!registered.has(root)){
        registered.add(root);
        overlays.push(root);
      }
    }
    const current=top();
    overlays.forEach((root,index)=>{
      root.classList.add('ps-nav-managed');
      root.style.setProperty(
        '--ps-layer',String(100200+index*10)
      );
      root.classList.toggle(
        'ps-nav-top',root===current
      );
      if(root===current||root.contains(current)){
        root.removeAttribute('inert');
        root.removeAttribute('aria-hidden');
        decorate(root);
      }else{
        root.setAttribute('inert','');
        root.setAttribute('aria-hidden','true');
      }
    });
    if(current){
      document.body.classList.add(
        'ps-overlay-active'
      );
    }else{
      document.body.classList.remove(
        'ps-overlay-active'
      );
    }
    for(const el of old){
      if(el.isConnected)continue;
      const resume=returns.get(el);
      returns.delete(el);
      if(resume){
        queueMicrotask(()=>{
          if(!el.isConnected&&!top()){
            resume();
          }
        });
      }
    }
    syncTelegram();
  }
  function schedule(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(scan);
  }
  function back(){
    scan();
    if(activeSheet()){
      C.shut();
      schedule();
      return true;
    }
    const root=top();
    if(root){
      const button=internalBack(root)||
        closeButton(root);
      if(button)button.click();
      schedule();
      return Boolean(button);
    }
    if(activeSheet()){
      C.shut();
      schedule();
      return true;
    }
    if(activeApp()){
      const previous=apps.pop();
      if(previous){
        restoring=true;
        try{
          C.openApp(previous.id);
          requestAnimationFrame(()=>{
            byId('sc').scrollTop=previous.scroll;
          });
        }finally{
          restoring=false;
        }
      }else{
        byId('av').classList.remove('open');
        byId('home').classList.remove('bk');
        document.documentElement.classList.remove('lg');
        C.S.curApp='';
      }
      schedule();
      return true;
    }
    return false;
  }
  function beforeApp(id){
    const previous=activeApp();
    if(!restoring&&previous&&previous!==id){
      apps.push({
        id:previous,
        scroll:byId('sc')?.scrollTop||0
      });
      if(apps.length>30)apps.shift();
    }
    schedule();
  }
  function closeApp(){
    apps=[];
    schedule();
  }
  function navigate(run,resume){
    if(typeof run!=='function')return false;
    const before=new Set(
      document.querySelectorAll(selector)
    );
    const previous=activeApp();
    const uid=String(C.S.user?.id||'');
    const restore=()=>{
      if(uid!==String(C.S.user?.id||''))return;
      if(typeof resume==='function')resume();
    };
    run();
    // Some applications create their overlay after
    // awaiting authenticated data.
    let attempts=0;
    function attach(){
      if(uid!==String(C.S.user?.id||''))return;
      const next=[...document.querySelectorAll(selector)]
        .filter(el=>!before.has(el)&&visible(el))
        .at(-1);
      if(next){
        if(typeof resume==='function'){
          returns.set(next,restore);
        }
        schedule();
        return;
      }
      if(activeApp()&&activeApp()!==previous){
        appReturn=restore;
        schedule();
        return;
      }
      if(attempts++<30){
        setTimeout(attach,100);
      }
    }
    attach();
    return true;
  }
  let appReturn=null;
  function goBack(){
    if(!top()&&!activeSheet()&&
       activeApp()&&appReturn){
      const resume=appReturn;
      appReturn=null;
      back();
      if(typeof resume==='function')resume();
      return true;
    }
    return back();
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest(
      '[data-global-back],[data-act="close"]'
    );
    if(!button)return;
    if(button.hasAttribute('data-global-back')){
      e.preventDefault();
      e.stopImmediatePropagation();
      goBack();
      return;
    }
    if(button.dataset.act==='close'){
      e.preventDefault();
      e.stopImmediatePropagation();
      goBack();
    }
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||e.isComposing)return;
    if(e.target.closest?.(
      'input,textarea,select,[contenteditable="true"]'
    ))return;
    if(!top()&&!activeApp()&&!activeSheet())return;
    e.preventDefault();
    e.stopImmediatePropagation();
    goBack();
  },true);
  const observer=new MutationObserver(schedule);
  observer.observe(document.body,{
    childList:true,
    subtree:true
  });
  const stateObserver=new MutationObserver(schedule);
  for(const id of ['av','sh','scr']){
    const el=byId(id);
    if(el)stateObserver.observe(el,{
      attributes:true,
      attributeFilter:['class']
    });
  }
  try{
    tg?.BackButton?.onClick(goBack);
    tg?.onEvent?.(
      'viewportChanged',viewport
    );
  }catch{}
  window.addEventListener('resize',viewport);
  window.visualViewport?.addEventListener(
    'resize',viewport
  );
  window.visualViewport?.addEventListener(
    'scroll',viewport
  );
  window.PunkNavigation={
    back:goBack,
    beforeApp,
    closeApp,
    navigate,
    refresh:schedule,
    top
  };
  viewport();
  scan();
})();
