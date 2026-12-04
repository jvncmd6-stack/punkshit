(function(){
  const P=window.PunkPersonalization;
  const N=window.PunkDistrictNavigation;

  function mount(svg,avatar,start){
    const NS='http://www.w3.org/2000/svg';

    const actor=document.createElementNS(NS,'g');

    actor.dataset.districtActor='self';

    actor.innerHTML=`
      <ellipse cy="-2" rx="20" ry="6"
        fill="#20382c" opacity=".2"/>

      <g data-district-character></g>

      <rect x="-22" y="-117"
        width="44" height="19" rx="9.5"
        fill="#f0ede2"/>

      <text y="-104" font-size="12"
        text-anchor="middle"
        font-weight="700" fill="#3c5143">YOU</text>
    `;

    const art=new DOMParser().parseFromString(
      P.renderAvatar(avatar),'image/svg+xml'
    );

    if(art.querySelector('parsererror')){
      throw new Error('Avatar tidak valid.');
    }

    const nested=document.importNode(
      art.documentElement,true
    );

    nested.removeAttribute('style');
    nested.setAttribute('x','-38');
    nested.setAttribute('y','-101');
    nested.setAttribute('width','76');
    nested.setAttribute('height','101');

    actor.querySelector(
      '[data-district-character]'
    ).appendChild(nested);

    svg.querySelector(
      '[data-district-actors]'
    ).appendChild(actor);

    let position={...start};
    let frame=0;
    let moving=false;
    let generation=0;

    function paint(p){
      position={...p};

      actor.setAttribute(
        'transform',`translate(${p.x} ${p.y})`
      );
    }

    function stop(){
      generation++;

      cancelAnimationFrame(frame);
      frame=0;
      moving=false;

      P.motion?.reset(actor);
    }

    function move(target,onArrival){
      const path=N.route(position,target);

      if(!path)return false;

      stop();

      const token=generation;

      if(matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches){
        paint(target);
        onArrival?.();
        return true;
      }

      moving=true;

      let index=0;
      let from={...position};
      let started=null;
      let travelled=0;

      function step(now){
        if(!actor.isConnected||token!==generation){
          stop();
          return;
        }

        if(started===null)started=now;

        const end=path[index];

        const dx=end.x-from.x;
        const dy=end.y-from.y;

        const length=Math.hypot(dx,dy);
        const duration=Math.max(80,length*6.5);

        const t=Math.min(1,(now-started)/duration);

        paint({
          x:from.x+dx*t,
          y:from.y+dy*t
        });

        P.motion?.walk(
          actor,travelled+length*t,
          dx,dy,Math.min(1,t*8)
        );

        if(t>=1){
          travelled+=length;
          index++;

          if(index>=path.length){
            stop();
            onArrival?.();
            return;
          }

          from={...end};
          started=null;
        }

        frame=requestAnimationFrame(step);
      }

      frame=requestAnimationFrame(step);

      return true;
    }

    paint(start);

    return {
      element:actor,
      position:()=>({...position}),
      moving:()=>moving,
      move,stop,
      reposition(p){
        if(!N.clear(p.x,p.y))return false;
        stop();
        paint(p);
        return true;
      },
      greet:()=>P.motion?.greet(actor),
      destroy(){
        stop();
        actor.remove();
      }
    };
  }

  window.PunkDistrictActor={mount};
})();
