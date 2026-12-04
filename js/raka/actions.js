(function(){
  const C=window.PunkCore;

  const allowed=new Set([
    'missions','post-office','gift-studio',
    'markas','warga','social','memory-box'
  ]);

  function navigate(id){
    if(!allowed.has(id))return false;

    const apps={
      'post-office':()=>window.PunkPostOffice?.open(),
      'gift-studio':()=>window.PunkGiftStudio?.open(),
      'social':()=>window.PunkPersonalization?.openSocialStudio(),
      'memory-box':()=>window.PunkMemoryBox?.open()
    };

    if(apps[id]){
      apps[id]();
      return true;
    }

    // Existing registered OS screens only.
    const target=id==='missions'?'markas':id;

    if(typeof C.openApp==='function'){
      C.openApp(target);
      return true;
    }

    return false;
  }

  function button(action){
    if(!action||!allowed.has(action.id))return null;

    const b=document.createElement('button');

    b.type='button';
    b.className='rk-action';
    b.dataset.rkAction=action.id;
    b.textContent=String(action.label||'Buka fitur');

    return b;
  }

  window.PunkRakaActions={navigate,button};
})();
