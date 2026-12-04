(function(){
  const P=window.PunkPersonalization;
  const A=window.PunkDistrictActor;
  const N=window.PunkDistrictNavigation;

  function mount(svg){
    const actors=new Map();

    function add(peer){
      if(!peer.avatar||
         !N.clear(peer.position.x,peer.position.y)){
        return null;
      }

      const a=A.mount(
        svg,peer.avatar,peer.position
      );

      const el=a.element;

      el.dataset.districtActor='peer';
      el.dataset.peerId=String(peer.id);

      const label=el.querySelector(':scope > text');

      if(label){
        label.textContent=String(peer.name).slice(0,12);

        const bg=el.querySelector(':scope > rect');

        if(bg){
          bg.setAttribute('width','86');
          bg.setAttribute('x','-43');
        }
      }

      return {
        actor:a,
        target:{...peer.position},
        signature:JSON.stringify(peer.avatar),
        gesture:''
      };
    }

    function refresh(peers){
      const ids=new Set(
        peers.map(p=>String(p.id))
      );

      for(const [id,p] of actors){
        if(!ids.has(id)){
          p.actor.destroy();
          actors.delete(id);
        }
      }

      for(const peer of peers){
        const id=String(peer.id);

        let entry=actors.get(id);

        if(entry&&
           entry.signature!==JSON.stringify(peer.avatar)){
          entry.actor.destroy();
          actors.delete(id);
          entry=null;
        }

        if(!entry){
          entry=add(peer);
          if(!entry)continue;

          actors.set(id,entry);
        }

        const target=peer.position;

        if(!N.clear(target.x,target.y))continue;

        const d=Math.hypot(
          target.x-entry.target.x,
          target.y-entry.target.y
        );

        if(d>1){
          entry.target={...target};

          if(!entry.actor.move(target)){
            entry.actor.destroy();
            actors.delete(id);

            const replacement=add(peer);

            if(replacement){
              actors.set(id,replacement);
            }
          }
        }

        const active=actors.get(id);

        if(active&&peer.gesture?.id&&
           active.gesture!==peer.gesture.id&&
           Date.now()-peer.gesture.at<5000){

          active.gesture=peer.gesture.id;
          active.actor.greet();
        }
      }
    }

    function clear(){
      for(const entry of actors.values()){
        entry.actor.destroy();
      }

      actors.clear();
    }

    return {refresh,clear};
  }

  window.PunkDistrictRemote={mount};
})();
