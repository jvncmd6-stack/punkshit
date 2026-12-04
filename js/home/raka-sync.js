(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  let state=null;
  let owner='';
  let last=0;
  let busy=false;

  async function sync(force=false){
    const uid=String(C.S.user?.id||'');

    if(!uid||document.hidden)return;

    if(owner!==uid){
      owner=uid;
      state=null;
      last=0;
    }

    if(busy)return;

    if(!force&&Date.now()-last<60000)return;

    busy=true;

    try{
      const result=await API.get('/api/raka/state');

      if(uid!==String(C.S.user?.id||''))return;

      state=result;
      last=Date.now();

      document.dispatchEvent(
        new CustomEvent('punk-raka-state')
      );
    }catch(_){
      // Existing local home fallback remains available.
    }finally{
      busy=false;
    }
  }

  function current(){
    if(owner!==String(C.S.user?.id||''))return null;
    if(Date.now()-last>180000)return null;

    return state;
  }

  window.PunkRakaState={current,sync};

  setInterval(()=>void sync(),15000);

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)void sync();
  });

  void sync();
})();
