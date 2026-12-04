(function(){
  const API=window.PunkAPI;

  function mount(root,alive){
    let running=0;
    let closed=false;

    const queue=[];
    const seen=new WeakSet();

    async function next(){
      if(closed||!alive())return;

      while(running<2&&queue.length){
        const el=queue.shift();

        if(!el.isConnected)continue;

        running++;

        API.get(
          '/api/showcase/image/'+
          encodeURIComponent(el.dataset.swImage)
        ).then(result=>{
          if(closed||!alive()||!el.isConnected)return;

          if(result.mime!=='image/webp'||
             typeof result.data!=='string'||
             result.data.length>850000){
            throw new Error('Invalid image');
          }

          el.src='data:image/webp;base64,'+result.data;

        }).catch(()=>{
          if(el.isConnected)el.alt='Gambar tidak tersedia';
        }).finally(()=>{
          running--;
          next();
        });
      }
    }

    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;

        observer.unobserve(entry.target);
        queue.push(entry.target);
      }

      next();
    },{root,rootMargin:'150px'});

    function refresh(){
      for(const el of root.querySelectorAll('[data-sw-image]')){
        if(seen.has(el))continue;

        seen.add(el);
        observer.observe(el);
      }
    }

    function close(){
      closed=true;
      observer.disconnect();
      queue.length=0;

      root.querySelectorAll('[data-sw-image]')
        .forEach(el=>el.removeAttribute('src'));
    }

    return {refresh,close};
  }

  window.PunkShowcaseImages={mount};
})();
