(function(){
  const P=window.PunkPersonalization;
  const states=new WeakMap();

  // Seat anchors use the original furniture artwork
  // coordinates from the V5 furniture renderer.
  const seats={
    chair:{
      x:80,y:83,
      scale:.74,
      depth:.57
    },
    sofa:{
      x:91,y:93.5,
      scale:.94,
      depth:.64
    },
    premium_sofa:{
      x:91,y:93.5,
      scale:.94,
      depth:.64
    }
  };

  function poseSpec(type,geometry){
    const seat=seats[type];

    if(!seat)return null;

    const standard=type==='chair'?48:136;

    return {
      ...seat,
      scale:Math.max(
        .45,Math.min(
          1.2,
          seat.scale*geometry.w/standard
        )
      )
    };
  }

  function save(state,el,key,value){
    if(!el)return;

    state.restore.push({
      el,key,
      original:el.getAttribute(key)
    });

    el.setAttribute(key,String(value));
  }

  function clear(actor){
    const state=states.get(actor);

    if(!state)return;

    for(const item of state.restore.reverse()){
      if(item.original===null){
        item.el.removeAttribute(item.key);
      }else{
        item.el.setAttribute(
          item.key,item.original
        );
      }
    }

    actor.removeAttribute('data-room-pose');
    states.delete(actor);
  }

  function scenePoint(root,element,x,y){
    const outer=root.getScreenCTM();
    const inner=element.getScreenCTM();

    if(!outer||!inner)return null;

    const p=root.createSVGPoint();

    p.x=x;
    p.y=y;

    return p.matrixTransform(inner)
      .matrixTransform(outer.inverse());
  }

  function apply(actor,furniture){
    if(!actor?.isConnected||
       !furniture?.isConnected)return false;

    const type=furniture.dataset.roomObject;

    let geometry;

    try{
      geometry=JSON.parse(
        furniture.dataset.roomGeometry
      );
    }catch{
      return false;
    }

    const spec=poseSpec(type,geometry);

    if(!spec)return false;

    clear(actor);
    P.motion?.reset(actor);

    const root=actor.ownerSVGElement;

    const living=actor.querySelector(
      '[data-living-avatar]'
    );

    const avatar=living?.querySelector('svg');
    const furnitureArt=furniture.querySelector('svg');

    if(!root||!avatar||!furnitureArt){
      return false;
    }

    const seatPoint=scenePoint(
      root,furnitureArt,spec.x,spec.y
    );

    const hipPoint=scenePoint(
      root,avatar,48,88
    );

    const localHip=scenePoint(
      root,avatar,48,89
    );

    if(!seatPoint||!hipPoint||!localHip){
      return false;
    }

    const unit=Math.hypot(
      localHip.x-hipPoint.x,
      localHip.y-hipPoint.y
    );

    if(!Number.isFinite(unit)||unit<=0){
      return false;
    }

    const state={restore:[]};

    states.set(actor,state);

    // Preserve the walking position. The seated
    // representation is an independent visual pose.
    const current=actor.transform.baseVal
      .consolidate()?.matrix;

    const tx=current?.e||0;
    const ty=current?.f||0;

    const parent=living.parentElement;

    const parentMatrix=parent.transform.baseVal
      .consolidate()?.matrix;

    const px=parentMatrix?.e||0;
    const py=parentMatrix?.f||0;

    const localX=hipPoint.x-tx-px;
    const localY=hipPoint.y-ty-py;

    const dx=seatPoint.x-hipPoint.x;
    const dy=seatPoint.y-hipPoint.y;

    // Scale around the hip, never around the room origin.
    save(
      state,living,'transform',
      `translate(${dx} ${dy}) `+
      `translate(${localX} ${localY}) `+
      `scale(${spec.scale}) `+
      `translate(${-localX} ${-localY})`
    );

    const lower=avatar.querySelector(
      '[data-avatar-part="lower-body"]'
    );

    const shoes=avatar.querySelector(
      '[data-avatar-part="footwear"]'
    );

    // Front-facing seated foreshortening.
    const hip=85;
    const compression=spec.depth;
    const vertical=hip*(1-compression);

    save(
      state,lower,'transform',
      `matrix(1 0 0 ${compression} 0 ${vertical})`
    );

    // Maintain connection between the shoes and legs.
    const footOffset=(119-hip)*(1-compression);

    save(
      state,shoes,'transform',
      `translate(0 ${-footOffset})`
    );

    for(const arm of avatar.querySelectorAll(
      '[data-motion-arm]'
    )){
      const left=arm.dataset.motionArm==='left';

      save(
        state,arm,'transform',
        `rotate(${left?-12:12} ${left?32:64} 58)`
      );
    }

    // Remove the standing floor shadow while seated.
    for(const shadow of parent.querySelectorAll(
      ':scope > ellipse'
    )){
      save(state,shadow,'opacity','0');
    }

    actor.dataset.roomPose='seated';

    // Place the character in front of the seat artwork.
    furniture.after(actor);

    return true;
  }

  document.addEventListener(
    'punk-room-activity',
    e=>{
      const detail=e.detail||{};

      if(!['sit','relax'].includes(
        detail.activity
      ))return;

      apply(detail.actor,detail.furniture);
    }
  );

  P.roomSeatedPose={
    apply,clear,poseSpec
  };
})();
