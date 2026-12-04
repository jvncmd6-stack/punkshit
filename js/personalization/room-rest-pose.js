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

    const {living,avatar}=state;
    const parent=living.parentElement;
    const bed=furniture.querySelector('svg');

    if(!bed){
      clear(actor);
      return false;
    }

    // Original V5 isometric mattress coordinates.
    // Head rests on the pillow; feet remain on the bed.
    const head=point(avatar,parent,48,29);
    const feet=point(avatar,parent,48,124);

    const pillow=point(bed,parent,60,76);
    const footEnd=point(bed,parent,101,99);

    if(!head||!feet||!pillow||!footEnd){
      clear(actor);
      return false;
    }

    const pose=fit(head,feet,pillow,footEnd);

    if(!pose){
      clear(actor);
      return false;
    }

    const {scale,angle}=pose;

    save(
      state,living,'transform',
      `translate(${pillow.x} ${pillow.y}) `+
      `rotate(${angle}) `+
      `scale(${scale}) `+
      `translate(${-head.x} ${-head.y})`
    );

    // Relax the arms alongside the body.
    for(const arm of avatar.querySelectorAll(
      '[data-motion-arm]'
    )){
      const left=arm.dataset.motionArm==='left';

      save(
        state,arm,'transform',
        `rotate(${left?-3:3} ${left?32:64} 58)`
      );
    }

    // Hide standing contact shadow.
    for(const shadow of parent.querySelectorAll(
      ':scope > ellipse'
    )){
      save(state,shadow,'opacity','0');
    }

    actor.dataset.roomPose='sleeping';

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
