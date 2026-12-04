(function(){
  const P=window.PunkPersonalization;
  const NS='http://www.w3.org/2000/svg';

  function convert(source,target,x,y){
    const a=source.getScreenCTM();
    const b=target.getScreenCTM();

    if(!a||!b)return null;

    const p=new DOMPoint(x,y)
      .matrixTransform(a)
      .matrixTransform(b.inverse());

    if(!Number.isFinite(p.x)||
       !Number.isFinite(p.y))return null;

    return {x:p.x,y:p.y};
  }

  function carrier(actor){
    const living=actor.querySelector(
      '[data-living-avatar]'
    );

    if(!living)return null;

    let layer=living.parentElement;

    if(!layer.hasAttribute('data-room-pose-carrier')){
      const wrapper=document.createElementNS(NS,'g');

      wrapper.setAttribute(
        'data-room-pose-carrier','1'
      );

      layer.insertBefore(wrapper,living);
      wrapper.appendChild(living);

      layer=wrapper;
    }

    const avatar=living.querySelector('svg');

    if(!avatar)return null;

    return {
      layer,
      living,
      avatar,
      parent:layer.parentElement
    };
  }

  function matrix(source,target,scale,angle=0){
    const rad=angle*Math.PI/180;

    const a=Math.cos(rad)*scale;
    const b=Math.sin(rad)*scale;
    const c=-b;
    const d=a;

    const e=target.x-a*source.x-c*source.y;
    const f=target.y-b*source.x-d*source.y;

    return {a,b,c,d,e,f};
  }

  function serialize(m){
    return 'matrix('+[
      m.a,m.b,m.c,m.d,m.e,m.f
    ].map(n=>n.toFixed(8)).join(' ')+')';
  }

  function fit(a,b,c,d){
    const oldLength=Math.hypot(
      b.x-a.x,b.y-a.y
    );

    const newLength=Math.hypot(
      d.x-c.x,d.y-c.y
    );

    if(oldLength<.001||newLength<.001){
      return null;
    }

    const scale=newLength/oldLength;

    const angle=(
      Math.atan2(d.y-c.y,d.x-c.x)-
      Math.atan2(b.y-a.y,b.x-a.x)
    )*180/Math.PI;

    return matrix(a,c,scale,angle);
  }

  // Coordinates correspond to the actual V5
  // furniture artwork, before SVG viewport scaling.
  const anchors={
    bed:{
      head:[63,79.5],
      feet:[104,101]
    },
    chair:{
      hip:[80,83],
      scale:.78,
      compression:.59
    },
    sofa:{
      hip:[75,88.5],
      scale:1,
      compression:.65
    },
    premium_sofa:{
      hip:[75,88.5],
      scale:1,
      compression:.65
    }
  };

  function geometry(actor,furniture){
    const rig=carrier(actor);

    const art=furniture.querySelector('svg');

    const spec=anchors[
      furniture.dataset.roomObject
    ];

    if(!rig||!art||!spec)return null;

    return {...rig,art,spec};
  }

  P.roomPoseAnchor={
    anchors,
    geometry,
    convert,
    matrix,
    serialize,
    fit
  };
})();
