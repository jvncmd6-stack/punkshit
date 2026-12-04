(function(){
  const P=window.PunkPersonalization;
  const NS='http://www.w3.org/2000/svg';

  function node(tag,attrs={}){
    const el=document.createElementNS(NS,tag);

    for(const [key,value] of Object.entries(attrs)){
      el.setAttribute(key,String(value));
    }

    return el;
  }

  function slot(host,blocks){
    const N=window.PunkRoomNavigation;

    const candidates=[];

    for(let y=170;y<=305;y+=5){
      for(let x=35;x<=445;x+=10){
        if(Math.hypot(x-host.x,y-host.y)<65)continue;

        if(N.clear(x,y,blocks)){
          candidates.push({x,y});
        }
      }
    }

    return candidates.sort((a,b)=>
      Math.hypot(a.x-host.x,a.y-host.y)-
      Math.hypot(b.x-host.x,b.y-host.y)
    )[0]||null;
  }

  function render(container,data,catalog){
    container.innerHTML=P.roomScene(
      data.host.room,
      catalog,
      data.host.avatar,
      ''
    );

    const svg=container.querySelector(
      'svg[data-interactive-room]'
    );

    const host=svg?.querySelector('[data-room-actor]');

    if(!svg||!host)return false;

    const blocks=[...svg.querySelectorAll(
      '[data-room-block]'
    )].map(el=>
      el.dataset.roomBlock.split(',').map(Number)
    );

    const h={
      x:Number(host.dataset.originX),
      y:Number(host.dataset.originY)
    };

    const destination=slot(h,blocks);

    if(!destination)return false;

    // Host and visitor use the same scale.
    const width=86.4;
    const height=115.2;

    const group=node('g',{
      'data-social-visitor':'1',
      'data-room-depth':destination.y+10,
      transform:`translate(${destination.x-width/2} ${destination.y-height})`
    });

    group.appendChild(node('ellipse',{
      cx:width/2,cy:height-3,
      rx:width*.24,ry:4,
      fill:'#00000030'
    }));

    const template=document.createElement('template');

    template.innerHTML=P.renderAvatar(
      data.visitor.avatar
    );

    const avatar=template.content.querySelector('svg');

    avatar.removeAttribute('style');
    avatar.setAttribute('width',width);
    avatar.setAttribute('height',height);

    group.appendChild(avatar);

    const depth=destination.y+10;

    const layers=[...svg.children].filter(el=>
      el.hasAttribute('data-room-depth')||
      el===host
    );

    const next=layers.find(el=>
      el===host?h.y+10>depth:
        Number(el.dataset.roomDepth)>depth
    );

    if(next){
      svg.insertBefore(group,next);
    }else{
      const night=svg.querySelector('[data-room-night]');

      svg.insertBefore(group,night||null);
    }

    // Social visits are static local scenes.
    // Neither participant can edit the other's room.
    svg.removeAttribute('data-interactive-room');

    return true;
  }

  function greet(container){
    for(const avatar of container.querySelectorAll(
      '[data-room-actor],[data-social-visitor]'
    )){
      P.motion?.greet(avatar);
    }
  }

  P.socialRoom={render,greet,slot};
})();
