(function(){
  const P=window.PunkPersonalization;
  const states=new WeakMap();

  const NS='http://www.w3.org/2000/svg';

  function node(tag,attrs={}){
    const el=document.createElementNS(NS,tag);

    for(const [key,value] of Object.entries(attrs)){
      el.setAttribute(key,String(value));
    }

    return el;
  }

  function point(source,target,x,y){
    const a=source.getScreenCTM();
    const b=target.getScreenCTM();

    if(!a||!b)return null;

    return new DOMPoint(x,y)
      .matrixTransform(a)
      .matrixTransform(b.inverse());
  }

  function fit(fromHead,fromFeet,toHead,toFeet){
    const a={
      x:fromFeet.x-fromHead.x,
      y:fromFeet.y-fromHead.y
    };

    const b={
      x:toFeet.x-toHead.x,
      y:toFeet.y-toHead.y
    };

    const length=Math.hypot(a.x,a.y);
    const target=Math.hypot(b.x,b.y);

    if(length<.001||target<.001)return null;

    const scale=target/length;

    const angle=(
      Math.atan2(b.y,b.x)-
      Math.atan2(a.y,a.x)
    )*180/Math.PI;

    return {scale,angle};
  }

  function save(state,el,key,value){
    if(!el)return;

    state.restore.push({
      el,key,
      previous:el.getAttribute(key)
    });

    el.setAttribute(key,String(value));
  }

  function clear(actor){
    const state=states.get(actor);

    if(!state)return;

    for(const item of state.restore.reverse()){
      if(item.previous===null){
        item.el.removeAttribute(item.key);
      }else{
        item.el.setAttribute(
          item.key,item.previous
        );
      }
    }

    for(const item of state.added){
      item.remove();
    }

    actor.removeAttribute('data-room-pose');
    states.delete(actor);
  }

  function prepare(actor){
    clear(actor);

    P.roomSeatedPose?.clear(actor);
    P.motion?.reset(actor);

    const living=actor.querySelector(
      '[data-living-avatar]'
    );

    const avatar=living?.querySelector('svg');

    if(!avatar)return null;

    const state={
      restore:[],
      added:[],
      living,
      avatar
    };

    states.set(actor,state);

    return state;
  }

  function sleep(actor,furniture){
    if(furniture.dataset.roomObject!=='bed'){
      return false;
    }

    const state=prepare(actor);
    if(!state)return false;

    const A=P.roomPoseAnchor;

    const rig=A.geometry(actor,furniture);

    if(!rig){
      clear(actor);
      return false;
    }

    const {
      layer,avatar,parent,art,spec
    }=rig;

    // Disable idle transforms before measuring.
    actor.dataset.roomPose='sleeping';

    const head=A.convert(
      avatar,parent,48,29
    );

    const feet=A.convert(
      avatar,parent,48,124
    );

    const pillow=A.convert(
      art,parent,...spec.head
    );

    const footEnd=A.convert(
      art,parent,...spec.feet
    );

    if(!head||!feet||!pillow||!footEnd){
      clear(actor);
      return false;
    }

    const transform=A.fit(
      head,feet,pillow,footEnd
    );

    if(!transform){
      clear(actor);
      return false;
    }

    // Apply positioning to a dedicated outer layer.
    save(
      state,layer,'transform',
      A.serialize(transform)
    );

    for(const arm of avatar.querySelectorAll(
      '[data-motion-arm]'
    )){
      const left=arm.dataset.motionArm==='left';

      save(
        state,arm,'transform',
        `rotate(${left?-3:3} ${left?32:64} 58)`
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

  function work(actor,furniture){
    if(!['desk','studio_desk'].includes(
      furniture.dataset.roomObject
    ))return false;

    const state=prepare(actor);

    if(!state)return false;

    const {avatar}=state;

    // Standing workstation activity:
    // hold a small notebook while reviewing tasks.
    for(const arm of avatar.querySelectorAll(
      '[data-motion-arm]'
    )){
      const left=arm.dataset.motionArm==='left';

      save(
        state,arm,'transform',
        `rotate(${left?-23:23} ${left?32:64} 58)`
      );
    }

    const notebook=node('g',{
      'data-work-notebook':'1',
      transform:'translate(36 75) rotate(-4 12 7)',
      'pointer-events':'none'
    });

    notebook.appendChild(node('rect',{
      width:24,height:16,rx:2,
      fill:'#52677c',
      stroke:'#303742',
      'stroke-width':.7
    }));

    notebook.appendChild(node('rect',{
      x:3,y:1,width:20,height:13,rx:1,
      fill:'#eee5d5'
    }));

    notebook.appendChild(node('path',{
      d:'M13 2V14M5 5H11M5 8H11M15 5H21M15 8H21',
      fill:'none',
      stroke:'#aaa293',
      'stroke-width':.65
    }));

    avatar.appendChild(notebook);

    state.added.push(notebook);

    actor.dataset.roomPose='working';

    return true;
  }

  document.addEventListener(
    'punk-room-activity',
    e=>{
      const detail=e.detail||{};

      if(!detail.actor?.isConnected||
         !detail.furniture?.isConnected)return;

      if(detail.activity==='rest'){
        sleep(detail.actor,detail.furniture);
      }

      if(detail.activity==='work'){
        work(detail.actor,detail.furniture);
      }
    }
  );

  P.roomRestPose={
    sleep,work,clear,fit
  };
})();
