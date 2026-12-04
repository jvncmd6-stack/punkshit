(function(){
  const home=document.getElementById('home');
  const dock=document.getElementById('dock');
  const launcher=document.getElementById('launcher');
  const grid=document.getElementById('grid');

  if(!home||!dock||!launcher||!grid)return;
  if(home.querySelector('.lh-scroll'))return;

  const scroll=document.createElement('div');

  scroll.className='lh-scroll';
  scroll.setAttribute('aria-label','Konten beranda');

  // Preserve existing elements, IDs and event bindings.
  const children=[...home.children];

  home.insertBefore(scroll,dock);

  children.forEach(node=>{
    if(node!==dock)scroll.appendChild(node);
  });

  home.classList.add('lh-contained');

  let timer;
  let frame=0;
  let observer=null;

  function resizeLauncher(){
    cancelAnimationFrame(frame);

    frame=requestAnimationFrame(()=>{
      const pages=[...grid.querySelectorAll(
        '.launcher-page'
      )];

      if(!pages.length)return;

      const width=launcher.clientWidth;
      if(!width)return;

      const index=Math.max(0,Math.min(
        pages.length-1,
        Math.round(launcher.scrollLeft/width)
      ));

      const active=pages[index];

      const height=Math.max(
        90,Math.ceil(active.scrollHeight)
      );

      const value=height+'px';

      if(launcher.style.height!==value){
        launcher.style.height=value;
      }
    });
  }

  function observePages(){
    if(observer)observer.disconnect();

    if(typeof ResizeObserver!=='undefined'){
      observer=new ResizeObserver(resizeLauncher);

      grid.querySelectorAll('.launcher-page')
        .forEach(page=>observer.observe(page));
    }

    resizeLauncher();
  }

  launcher.addEventListener('scroll',()=>{
    clearTimeout(timer);

    timer=setTimeout(resizeLauncher,130);
  },{passive:true});

  new MutationObserver(observePages).observe(grid,{
    childList:true,
    subtree:true
  });

  window.addEventListener('resize',resizeLauncher);

  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)resizeLauncher();
  });

  observePages();

  if(document.fonts?.ready){
    document.fonts.ready.then(resizeLauncher);
  }
})();
