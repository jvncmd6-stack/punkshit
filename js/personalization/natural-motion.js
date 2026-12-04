(function(){
  const P=window.PunkPersonalization;
  if(!P)return;

  const reduced=matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const rigs=new WeakMap();

  function resolve(actor){
    if(rigs.has(actor))return rigs.get(actor);

    const rig={
      legs:[...actor.querySelectorAll('[data-motion-leg]')],
      shoes:[...actor.querySelectorAll('[data-motion-shoe]')]
    };

    rigs.set(actor,rig);

    return rig;
  }

  function reset(actor){
    if(!actor)return;

    const rig=resolve(actor);

    for(const el of [...rig.legs,...rig.shoes]){
      el.removeAttribute('transform');
    }

    actor.removeAttribute('data-motion-state');
    actor.removeAttribute('data-motion-direction');
  }

  function walk(actor,distance,dx,dy,strength=1){
    if(!actor)return;

    if(reduced.matches){
      reset(actor);
      return;
    }

    const rig=resolve(actor);

    const phase=distance/38*Math.PI*2;

    const direction=Math.abs(dx)>Math.abs(dy)
      ?Math.sign(dx):0;

    const gain=Math.max(0,Math.min(1,strength));

    actor.dataset.motionState='walking';
    actor.dataset.motionDirection=
      direction<0?'left':direction>0?'right':'front';

    for(const el of [...rig.legs,...rig.shoes]){
      const side=el.dataset.motionLeg||
        el.dataset.motionShoe;

      const p=phase+(side==='right'?Math.PI:0);

      const swing=Math.sin(p)*gain;
      const lift=Math.max(0,Math.cos(p))*1.6*gain;

      // Small stride offsets rather than extreme rotations.
      const horizontal=swing*(direction||.45)*1.8;

      el.setAttribute(
        'transform',
        `translate(${horizontal.toFixed(2)} ${(-lift).toFixed(2)})`
      );
    }
  }

  P.motion={
    walk,
    reset
  };
})();
