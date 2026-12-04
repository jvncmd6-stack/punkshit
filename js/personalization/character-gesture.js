(function(){
  const P=window.PunkPersonalization;
  if(!P?.motion)return;

  const original=P.motion;

  const reduced=matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const cache=new WeakMap();
  const reactions=new WeakMap();

  function resolve(actor){
    if(cache.has(actor))return cache.get(actor);

    const result={
      arms:[...actor.querySelectorAll(
        '[data-motion-arm]'
      )],
      head:[...actor.querySelectorAll(
        '[data-avatar-part="face"],'+
        '[data-avatar-part="hair-front"],'+
        '[data-avatar-part="hair-back"]'
      )],
      accessory:actor.querySelector(
        '[data-avatar-part="accessory"]'
      )
    };

    cache.set(actor,result);

    return result;
  }

  function arm(el,angle){
    const left=el.dataset.motionArm==='left';

    el.setAttribute(
      'transform',
      `rotate(${angle.toFixed(3)} ${left?32:64} 58)`
    );
  }

  function clearGesture(actor){
    if(!actor)return;

    const rig=resolve(actor);

    for(const el of [...rig.arms,...rig.head]){
      el.removeAttribute('transform');
    }

    rig.accessory?.removeAttribute('transform');
  }

  function cancel(actor){
    const reaction=reactions.get(actor);

    if(reaction){
      cancelAnimationFrame(reaction.frame);
      reactions.delete(actor);
    }

    clearGesture(actor);
  }

  function head(rig,angle){
    // Avoid separating necklaces or other attached accessories.
    if(rig.accessory?.children.length)return;

    for(const el of rig.head){
      el.setAttribute(
        'transform',
        `rotate(${angle.toFixed(3)} 48 48)`
      );
    }
  }

  P.motion={
    ...original,

    reset(actor){
      original.reset(actor);
      if(actor)cancel(actor);
    },

    walk(actor,distance,dx,dy,strength=1){
      original.walk(actor,distance,dx,dy,strength);

      if(!actor)return;

      if(reactions.has(actor))cancel(actor);

      if(reduced.matches){
        clearGesture(actor);
        return;
      }

      const rig=resolve(actor);

      const gain=Math.max(
        0,Math.min(1,strength)
      );

      const phase=distance/38*Math.PI*2;

      const direction=Math.abs(dx)>Math.abs(dy)
        ?Math.sign(dx):0;

      for(const el of rig.arms){
        const side=el.dataset.motionArm==='left'?1:-1;

        const angle=
          Math.sin(phase)*side*3.5*gain;

        arm(el,angle);
      }

      head(
        rig,
        (direction*.9+Math.sin(phase)*.3)*gain
      );
    }
  };

  function greet(actor){
    if(!actor||reduced.matches)return;

    if(actor.dataset.motionState==='walking')return;
    if(actor.dataset.roomPose)return;

    if(reactions.has(actor))return;

    const rig=resolve(actor);

    const right=rig.arms.find(
      el=>el.dataset.motionArm==='right'
    );

    if(!right)return;

    const reaction={
      started:null,
      frame:0
    };

    reactions.set(actor,reaction);

    function step(time){
      if(reactions.get(actor)!==reaction)return;

      if(!actor.isConnected||reduced.matches){
        cancel(actor);
        return;
      }

      if(reaction.started===null){
        reaction.started=time;
      }

      const t=Math.min(
        1,(time-reaction.started)/950
      );

      const envelope=Math.sin(t*Math.PI);

      // Both arms participate in the acknowledgment.
      for(const el of rig.arms){
        const left=el.dataset.motionArm==='left';

        const angle=left
          ?envelope*5
          :-envelope*(18+Math.sin(t*4*Math.PI)*3);

        arm(el,angle);
      }

      head(rig,-envelope*1.25);

      if(t>=1){
        cancel(actor);
        return;
      }

      reaction.frame=requestAnimationFrame(step);
    }

    reaction.frame=requestAnimationFrame(step);
  }

  document.addEventListener('click',e=>{
    const target=e.target.closest(
      '.ps-p-shell [data-living-avatar],'+
      '.ps-p-shell .wd-stage'
    );

    if(!target)return;

    const actor=target.closest('[data-room-actor]')||
      target.querySelector(':scope > svg');

    if(actor)greet(actor);
  });

  P.motion.greet=greet;
})();
