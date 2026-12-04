(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  function mount({root,svg,actor,uid,closeDistrict}){
    let token='';
    let enabled=false;
    let closed=false;
    let busy=false;
    let generation=0;
    let lastSuccess=0;
    let timer=0;

    const seen=new Set();

    const remote=window.PunkDistrictRemote.mount(svg);

    const alive=()=>!closed&&root.isConnected&&
      uid===String(C.S.user?.id||'');

    function leaveSession(value){
      if(!value||
         uid!==String(C.S.user?.id||''))return;

      API.post('/api/district/leave',{
        token:value
      }).catch(()=>{});
    }

    function clear(){
      generation++;
      enabled=false;

      const old=token;
      token='';

      clearTimeout(timer);

      remote.clear();
      seen.clear();

      panel.enabled(false);
      panel.status('Eksplorasi sendiri');

      leaveSession(old);
    }

    function apply(data){
      if(!alive()||!enabled)return;

      const peers=Array.isArray(data.peers)
        ?data.peers:[];

      remote.refresh(peers);
      panel.refresh(peers);

      if(data.corrected&&data.self){
        actor.reposition(data.self);
      }

      for(const g of data.greetings||[]){
        if(seen.has(g.id))continue;

        seen.add(g.id);

        panel.greeting(
          g.name+' menyapa lu.'
        );

        actor.greet();
      }

      while(seen.size>100){
        seen.delete(seen.values().next().value);
      }

      lastSuccess=Date.now();
      panel.status('Terhubung ke District');
    }

    function schedule(){
      clearTimeout(timer);

      if(alive()&&enabled&&!document.hidden){
        timer=setTimeout(tick,2000);
      }
    }

    async function tick(){
      if(!alive()||!enabled||document.hidden)return;

      if(busy){
        schedule();
        return;
      }

      const current=generation;
      busy=true;

      try{
        const data=await API.post(
          '/api/district/heartbeat',{
            token,
            position:actor.position(),
            moving:actor.moving()
          }
        );

        if(current===generation&&alive()){
          apply(data);
        }

      }catch(err){
        if(current!==generation)return;

        remote.clear();
        panel.refresh([]);

        panel.status('Koneksi terganggu');

        if(Date.now()-lastSuccess>12000){
          clear();
          panel.status(
            'Sesi terputus. Aktifkan kembali Social mode.'
          );
        }

      }finally{
        busy=false;
        schedule();
      }
    }

    async function toggle(value){
      if(!alive())return;

      if(!value){
        clear();
        return;
      }

      if(enabled||busy||document.hidden){
        panel.enabled(false);
        return;
      }

      const current=++generation;

      busy=true;
      panel.busy(true);

      try{
        const data=await API.post(
          '/api/district/join',{}
        );

        if(!alive()||current!==generation||
           document.hidden){

          leaveSession(data.token);
          return;
        }

        token=data.token;
        enabled=true;

        // All new shared sessions start
        // from the authoritative entrance.
        actor.reposition(data.self);

        root.querySelector('[data-district-info]').innerHTML=
          '<strong>Social mode aktif.</strong>'+
          '<p>Tap avatar lain untuk berinteraksi.</p>';

        root.querySelectorAll('[data-district-go]')
          .forEach(el=>el.dataset.active='false');

        panel.enabled(true);
        apply(data);

      }catch(err){
        panel.enabled(false);
        panel.status(err.message);

      }finally{
        busy=false;
        panel.busy(false);
        schedule();
      }
    }

    async function greet(peerId,kind){
      if(!alive()||!enabled||!token)return;

      try{
        await API.post('/api/district/greet',{
          token,peerId,kind
        });

        if(alive()){
          actor.greet();
          panel.greeting('Sapaan terkirim.');
        }

      }catch(err){
        panel.greeting(err.message);
      }
    }

    function action(peer,kind){
      if(!alive()||!enabled)return;

      const calls={
        connections:()=>window.PunkConnections.open(peer),
        letter:()=>window.PunkPostOffice.open(peer),
        gift:()=>window.PunkGiftStudio.open(peer),
        photo:()=>window.PunkPersonalization.openSocialStudio(peer)
      };

      if(!calls[kind])return;

      closeDistrict();

      window.PunkNavigation.navigate(
        calls[kind],
        ()=>window.PunkDistrict.open()
      );
    }

    const panel=window.PunkDistrictSocialPanel.mount(
      root,{toggle,greet,action}
    );

    function visibility(){
      if(document.hidden){
        clear();
      }
    }

    function accountCheck(){
      if(!alive()){
        destroy();
      }
    }

    const checker=setInterval(accountCheck,1000);

    document.addEventListener(
      'visibilitychange',visibility
    );

    function destroy(){
      if(closed)return;

      clear();

      closed=true;

      clearInterval(checker);

      document.removeEventListener(
        'visibilitychange',visibility
      );
    }

    return {
      destroy,
      inspect:id=>panel.inspect(id)
    };
  }

  window.PunkDistrictMultiplayer={mount};
})();
