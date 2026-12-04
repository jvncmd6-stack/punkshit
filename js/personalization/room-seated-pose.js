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

    clear(actor);

    P.roomRestPose?.clear(actor);
    P.motion?.reset(actor);

    const A=P.roomPoseAnchor;
    const rig=A.geometry(actor,furniture);

    if(!rig?.spec.hip)return false;

    const {
      layer,avatar,parent,art,spec
    }=rig;

    let geometry;

    try{
      geometry=JSON.parse(
        furniture.dataset.roomGeometry
      );
    }catch{
      return false;
    }

    const type=furniture.dataset.roomObject;

    const standard=type==='chair'?48:136;

    const ratio=Math.max(
      .5,Math.min(1.5,geometry.w/standard)
    );

    const scale=Math.max(
      .45,Math.min(1.25,spec.scale*ratio)
    );

    const state={restore:[]};

    states.set(actor,state);

    actor.dataset.roomPose='seated';

    const hip=A.convert(
      avatar,parent,48,88
    );

    const seat=A.convert(
      art,parent,...spec.hip
    );

    if(!hip||!seat){
      clear(actor);
      return false;
    }

    save(
      state,layer,'transform',
      A.serialize(
        A.matrix(hip,seat,scale)
      )
    );

    const lower=avatar.querySelector(
      '[data-avatar-part="lower-body"]'
    );

    const shoes=avatar.querySelector(
      '[data-avatar-part="footwear"]'
    );

    const compression=spec.compression;

    save(
      state,lower,'transform',
      `matrix(1 0 0 ${compression} 0 ${85*(1-compression)})`
    );

    save(
      state,shoes,'transform',
      `translate(0 ${-(119-85)*(1-compression)})`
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

    for(const shadow of parent.querySelectorAll(
      ':scope > ellipse'
    )){
      save(state,shadow,'opacity','0');
    }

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
