(function(){
  'use strict';

  const WIDTH=720;
  const HEIGHT=880;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function bounds(position,zoom){
    const z=clamp(Number(zoom)||1,1,2.5);
    const w=WIDTH/z;
    const h=HEIGHT/z;

    const px=Number.isFinite(position.x)
      ?position.x:WIDTH/2;

    const py=Number.isFinite(position.y)
      ?position.y:HEIGHT/2;

    return {
      x:clamp(px-w/2,0,WIDTH-w),
      y:clamp(py-h/2,0,HEIGHT-h),
      w,h
    };
  }

  function mount(svg,actor,root){
    let zoom=1;
    let following=false;
    let frame=0;
    let dead=false;
    let previous='';

    function draw(){
      if(dead)return;

      const center=following
        ?actor.position()
        :{x:WIDTH/2,y:HEIGHT/2};

      const b=bounds(center,zoom);
      const value=[b.x,b.y,b.w,b.h]
        .map(n=>n.toFixed(2)).join(' ');

      if(value!==previous){
        svg.setAttribute('viewBox',value);
        previous=value;
      }
    }

    function tick(){
      frame=0;
      if(dead||!root.isConnected)return;

      draw();

      if(following&&!document.hidden){
        frame=requestAnimationFrame(tick);
      }
    }

    function update(){
      cancelAnimationFrame(frame);
      frame=0;

      draw();

      if(following&&!document.hidden){
        frame=requestAnimationFrame(tick);
      }

      root.querySelectorAll('[data-district-zoom]')
        .forEach(button=>{
          const key=button.dataset.districtZoom;

          if(key==='fit'||key==='follow'){
            button.setAttribute('aria-pressed',
              String(key==='fit'?zoom===1:following));
          }

          if(key==='in')button.disabled=zoom>=2.5;
          if(key==='out')button.disabled=zoom<=1;
        });
    }

    function control(action){
      if(dead)return;

      if(action==='fit'){
        zoom=1;
        following=false;
      }else if(action==='follow'){
        zoom=2;
        following=true;
      }else if(action==='in'){
        zoom=clamp(zoom+.5,1,2.5);
        following=true;
      }else if(action==='out'){
        zoom=clamp(zoom-.5,1,2.5);
        following=zoom>1;
      }

      update();
    }

    function visibility(){
      cancelAnimationFrame(frame);
      frame=0;
      if(!document.hidden)update();
    }

    document.addEventListener(
      'visibilitychange',visibility
    );

    update();

    return {
      control,
      destroy(){
        dead=true;
        cancelAnimationFrame(frame);
        document.removeEventListener(
          'visibilitychange',visibility
        );
      }
    };
  }

  window.PunkDistrictCamera={mount,bounds};
})();
