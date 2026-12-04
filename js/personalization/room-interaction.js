(function(){
  const P=window.PunkPersonalization;
  const active=new WeakMap();

  const names={
    bed:'Single Bed',
    desk:'Study Desk',
    chair:'Studio Chair',
    shelf:'Bookshelf',
    plant:'Indoor Plant',
    lamp:'Floor Lamp',
    rug:'Woven Rug',
    sofa:'Lounge Sofa',
    premium_sofa:'Premium Sofa',
    studio_desk:'Studio Desk',
    poster:'Wall Poster',
    window:'City Window'
  };

  function status(stage,message){
    let el=stage.parentElement.querySelector(
      '[data-room-interaction-status]'
    );

    if(!el){
      el=document.createElement('div');
      el.dataset.roomInteractionStatus='1';
      el.style.cssText=
        'padding:8px 2px;font-size:11px;opacity:.75';

      el.setAttribute('role','status');

      stage.after(el);
    }

    el.textContent=message;
  }

  function point(svg,e){
    const matrix=svg.getScreenCTM();

    if(!matrix)return null;

    const p=svg.createSVGPoint();

    p.x=e.clientX;
    p.y=e.clientY;

    return p.matrixTransform(matrix.inverse());
  }

  function obstacles(svg){
    return [...svg.querySelectorAll(
      '[data-room-block]'
    )].map(el=>
      el.dataset.roomBlock.split(',').map(Number)
    );
  }

  function clear(x,y,blocks){
    if(x<24 || x>456 || y<158 || y>310){
      return false;
    }

    return !blocks.some(([bx,by,w,d])=>
      Math.abs(x-bx)<w/2+11 &&
      Math.abs(y-by)<d/2+7
    );
  }

  function segment(a,b,blocks){
    const n=Math.max(1,Math.ceil(
      Math.hypot(b.x-a.x,b.y-a.y)/5
    ));

    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n;
      const y=a.y+(b.y-a.y)*i/n;

      if(!clear(x,y,blocks))return false;
    }

    return true;
  }

  function route(a,b,blocks){
    if(segment(a,b,blocks))return [b];

    // Try simple unobstructed detours.
    for(const y of [300,280,260,240,220,200,180]){
      const m={x:a.x,y};
      const n={x:b.x,y};

      if(segment(a,m,blocks) &&
         segment(m,n,blocks) &&
         segment(n,b,blocks)){
        return [m,n,b];
      }
    }

    for(const x of [40,120,200,280,360,440]){
      const m={x,y:a.y};
      const n={x,y:b.y};

      if(segment(a,m,blocks) &&
         segment(m,n,blocks) &&
         segment(n,b,blocks)){
        return [m,n,b];
      }
    }

    return null;
  }

  function move(stage,svg,target){
    const actor=svg.querySelector('[data-room-actor]');

    if(!actor)return;

    const origin={
      x:Number(actor.dataset.originX),
      y:Number(actor.dataset.originY)
    };

    const old=active.get(actor);



    const current=old?.position||origin;
    const blocks=obstacles(svg);

    const path=route(current,target,blocks);

    if(!path){
      status(stage,'Jalur terhalang furnitur.');
      return;
    }


    if(old)cancelAnimationFrame(old.frame);

    P.motion?.reset(actor);

    const motion={
      position:{...current},
      frame:0,
      travelled:0
    };

    active.set(actor,motion);

    function paint(p){
      motion.position={...p};

      const depth=Math.round(p.y)+10;

      const furniture=[
        ...svg.querySelectorAll(
          ':scope > [data-room-depth]'
        )
      ];

      const next=furniture.find(
        el=>Number(el.dataset.roomDepth)>depth
      );

      if(next){
        if(actor.nextElementSibling!==next){
          svg.insertBefore(actor,next);
        }
      }else if(furniture.length){
        const last=furniture[furniture.length-1];

        if(last.nextElementSibling!==actor){
          last.after(actor);
        }
      }


      actor.setAttribute(
        'transform',
        `translate(${p.x-origin.x} ${p.y-origin.y})`
      );
    }

    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      paint(target);
      return;
    }

    let index=0;
    let from={...current};
    let started=null;
    let completedDistance=0;

    function step(time){
      if(!actor.isConnected){
        P.motion?.reset(actor);
        return;
      }

      if(active.get(actor)!==motion)return;

      if(started===null)started=time;

      const end=path[index];
      const dx=end.x-from.x;
      const dy=end.y-from.y;
      const distance=Math.hypot(dx,dy);

      // Relaxed walking pace.
      const duration=Math.max(120,distance*10);

      const t=Math.min(1,(time-started)/duration);

      // Ease into and out of each segment.
      const progress=t*t*(3-2*t);

      paint({
        x:from.x+dx*progress,
        y:from.y+dy*progress
      });

      const travelled=completedDistance+
        distance*progress;

      const strength=Math.min(
        1,t*5,(1-t)*5
      );

      P.motion?.walk(
        actor,travelled,dx,dy,strength
      );

      if(t===1){
        completedDistance+=distance;
        index++;

        if(index>=path.length){
          P.motion?.reset(actor);
          return;
        }

        from={...end};
        started=null;
      }

      motion.frame=requestAnimationFrame(step);
    }

    motion.frame=requestAnimationFrame(step);
  }

  document.addEventListener('click',e=>{
    const stage=e.target.closest(
      '.ps-p-shell [data-room-preview] [data-room-stage]'
    );

    if(!stage)return;

    const svg=stage.querySelector(
      ':scope > svg[data-interactive-room]'
    );

    if(!svg)return;

    // Tapping the character acknowledges the user.
    if(e.target.closest('[data-living-avatar]'))return;

    const furniture=e.target.closest(
      '[data-room-object]'
    );

    if(furniture){
      const type=furniture.dataset.roomObject;

      status(
        stage,
        names[type]||type
      );

      return;
    }

    const p=point(svg,e);

    if(!p || p.y<158)return;

    const target={
      x:Math.round(p.x/5)*5,
      y:Math.round(p.y/5)*5
    };

    if(!clear(target.x,target.y,obstacles(svg))){
      status(stage,'Pilih bagian lantai yang kosong.');
      return;
    }

    move(stage,svg,target);
  });

})();
