(function(){
  const P=window.PunkPersonalization;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

  const sizes={
    bed:[138,115,116,38],
    desk:[106,100,90,26],
    chair:[48,65,38,22],
    shelf:[76,124,62,24],
    plant:[44,72,30,18],
    lamp:[42,112,30,18],
    rug:[132,86,0,0],
    sofa:[136,103,116,32],
    premium_sofa:[136,103,116,32],
    studio_desk:[106,100,90,26],
    poster:[50,68,0,0],
    window:[100,76,0,0]
  };

  const wallItem=t=>['window','poster'].includes(t);

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  P.roomGeometry=function(item){
    const size=sizes[item.type]||[60,70,44,22];
    const scale=clamp(Number(item.scale)||1,.5,1.5);

    const w=size[0]*scale;
    const h=size[1]*scale;

    const x=clamp(Number(item.x)||0,w/2,480-w/2);

    const wall=wallItem(item.type);

    const ground=wall
      ?clamp(Number(item.y)+h/2,h+4,143)
      :clamp(Number(item.y)+h/2,153,310);

    return {
      x,y:ground,w,h,wall,
      fw:size[2]*scale,
      fd:size[3]*scale,
      depth:wall?2:item.type==='rug'?3:Math.round(ground)+10
    };
  };

  P.roomCollision=function(room,item){
    const a=P.roomGeometry(item);

    if(a.wall){
      return room.items.some(other=>{
        if(other.id===item.id)return false;
        const b=P.roomGeometry(other);

        return b.wall &&
          Math.abs(a.x-b.x)<(a.w+b.w)/2 &&
          Math.abs(
            (a.y-a.h/2)-(b.y-b.h/2)
          )<(a.h+b.h)/2;
      });
    }

    if(!a.fw || !a.fd)return false;

    return room.items.some(other=>{
      if(other.id===item.id)return false;

      const b=P.roomGeometry(other);

      if(b.wall || !b.fw || !b.fd)return false;

      return Math.abs(a.x-b.x)<(a.fw+b.fw)/2 &&
        Math.abs(a.y-b.y)<(a.fd+b.fd)/2;
    });
  };

  P.findFurniturePosition=function(room,item){
    const ys=wallItem(item.type)
      ?[40,65,90]
      :[160,190,220,250,275];

    for(const y of ys){
      for(let x=55;x<=425;x+=25){
        const candidate={...item,x,y};

        if(!P.roomCollision(room,candidate)){
          if(wallItem(item.type)){
            const g=P.roomGeometry(candidate);

            const blocked=room.items.some(other=>{
              const b=P.roomGeometry(other);

              return b.wall &&
                Math.abs(b.x-g.x)<(b.w+g.w)/2 &&
                Math.abs(b.y-g.y)<(b.h+g.h)/2;
            });

            if(blocked)continue;
          }

          return candidate;
        }
      }
    }

    return null;
  };

  function backdrop(wall,floor,build){
    let lines='';

    for(let y=163;y<320;y+=19){
      lines+=`<path d="M0 ${y}H480"
        stroke="#00000018"/>`;
    }

    for(let x=-240;x<=720;x+=48){
      lines+=`<path d="M${240+(x-240)*.36} 144
        L${x} 320" stroke="#00000016"/>`;
    }

    return `<svg viewBox="0 0 480 320"
      preserveAspectRatio="none"
      style="position:absolute;inset:0;width:100%;
        height:100%;pointer-events:none">

      <rect width="480" height="320" fill="${esc(wall)}"/>

      <path d="M0 0H72V144L0 195Z"
        fill="#00000012"/>

      <rect y="144" width="480" height="176"
        fill="${esc(floor)}"/>

      <path d="M0 144H480V151H0Z"
        fill="#50413c" opacity=".65"/>

      ${lines}

      ${build?`
        <rect x="1" y="151" width="478" height="168"
          fill="none" stroke="#ffffff55"
          stroke-dasharray="5 5"/>
      `:''}
    </svg>`;
  }

  P.roomScene=function(room,catalog,avatar,selected,build=false){
    const wall=catalog.walls[room.wall]||'#b7b5ac';
    const floor=catalog.floors[room.floor]||'#ae8863';

    let html=`<div data-room-stage style="
      position:relative;width:100%;
      aspect-ratio:3/2;overflow:hidden;
      border-radius:14px;background:${esc(wall)};
      isolation:isolate;
      touch-action:${build?'none':'pan-y'}">

      ${backdrop(wall,floor,build)}`;

    const items=[...room.items].sort((a,b)=>
      P.roomGeometry(a).depth-P.roomGeometry(b).depth
      ||a.z-b.z
    );

    for(const item of items){
      const g=P.roomGeometry(item);

      const active=build && selected===item.id;

      // Mirror furniture instead of rotating it upside down.
      const mirror=[90,270].includes(item.rotation)?-1:1;

      html+=`<div data-room-item="${esc(item.id)}"
        style="position:absolute;
          left:${g.x/480*100}%;
          top:${g.y/320*100}%;
          width:${g.w/480*100}%;
          height:${g.h/320*100}%;
          transform:translate(-50%,-100%);
          z-index:${g.depth};
          pointer-events:${build?'auto':'none'};
          cursor:${build?'grab':'default'};
          outline:${active?'2px solid #bdd96a':'none'};
          outline-offset:2px">

          <div style="width:100%;height:100%;
            transform:scaleX(${mirror})">
            ${P.renderFurniture(item.type)}
          </div>
        </div>`;
    }

    if(avatar){
      const probe={
        id:'__avatar',
        type:'chair',
        x:240,y:235,scale:.65
      };

      const pos=P.findFurniturePosition(room,probe)||probe;

      // Avatar stands near the front, using a free floor slot.
      let ax=240,ay=286;

      const candidate={...probe,x:ax,y:ay-21};

      if(P.roomCollision(room,candidate)){
        const g=P.roomGeometry(pos);
        ax=g.x;
        ay=g.y;
      }

      html+=`<div style="
        position:absolute;
        left:${ax/480*100}%;
        top:${ay/320*100}%;
        width:14%;height:28%;
        transform:translate(-50%,-100%);
        pointer-events:none;
        z-index:${Math.round(ay)+10}">

        <div style="position:absolute;
          left:18%;right:18%;bottom:0;
          height:7%;background:#0003;
          border-radius:50%"></div>

        ${P.renderAvatar(avatar)}
      </div>`;
    }

    if(room.lighting==='night'){
      html+=`<div style="
        position:absolute;inset:0;
        pointer-events:none;z-index:1000;
        background:#18264e55"></div>`;
    }

    return html+'</div>';
  };
})();
