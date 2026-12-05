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

  const navigation=window.PunkRoomNavigation;
  const clear=navigation.clear;
  const route=navigation.route;

  function move(stage,svg,target,options={}){
    const actor=svg.querySelector('[data-room-actor]');

    if(!actor)return;

    const origin={
      x:Number(actor.dataset.originX),
      y:Number(actor.dataset.originY)
    };

    const old=active.get(actor);



    const current=old?.position||origin;
    const blocks=obstacles(svg);

    const path=options.path||route(current,target,blocks);

    if(!path){
      status(stage,'Jalur terhalang furnitur.');
      return;
    }


    if(old)cancelAnimationFrame(old.frame);

    P.roomActivities?.clear(actor,stage);
    P.motion?.reset(actor);

    if(options.message){
      P.roomActivities?.say(stage,options.message);
    }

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

    function finish(){
      if(active.get(actor)!==motion)return;

      P.motion?.reset(actor);
      motion.frame=0;
      options.onArrival?.(actor);
    }

    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      paint(target);
      finish();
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
          finish();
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
      '.ps-p-shell [data-room-preview] [data-room-stage], .lp-corner-scene [data-room-stage]'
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
      const service=P.roomActivities;
      const activity=service.activities[type];
      const actor=svg.querySelector('[data-room-actor]');

      if(!actor||!activity)return;

      let geometry;

      try{
        geometry=JSON.parse(
          furniture.dataset.roomGeometry
        );
      }catch{
        return;
      }

      const current=active.get(actor)?.position||{
        x:Number(actor.dataset.originX),
        y:Number(actor.dataset.originY)
      };

      const destination=navigation.approach(
        current,geometry,obstacles(svg)
      );

      if(!destination){
        service.say(
          stage,'Jalannya ketutup furnitur nih.'
        );
        return;
      }

      move(stage,svg,destination.target,{
        path:destination.path,
        message:activity.moving,

        onArrival(currentActor){
          service.arrive(
            stage,currentActor,furniture,activity
          );
        }
      });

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
