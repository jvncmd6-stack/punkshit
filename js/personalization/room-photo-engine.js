(function(){
  const P=window.PunkPersonalization;
  const originalScene=P.roomScene;
  const NS='http://www.w3.org/2000/svg';

  let sequence=0;

  function node(tag,attrs={}){
    const el=document.createElementNS(NS,tag);

    for(const [key,value] of Object.entries(attrs)){
      el.setAttribute(key,String(value));
    }

    return el;
  }

  function number(value){
    return parseFloat(value)||0;
  }

  function dimension(value,total){
    return String(value).includes('%')
      ?number(value)*total/100
      :number(value);
  }

  function sprite(source,x,y,w,h){
    const el=source.cloneNode(true);

    el.removeAttribute('style');
    el.setAttribute('x',x);
    el.setAttribute('y',y);
    el.setAttribute('width',w);
    el.setAttribute('height',h);

    return el;
  }

  function shadow(w,h,style){
    const left=dimension(style.left,w);
    const right=dimension(style.right,w);
    const bottom=dimension(style.bottom,h);
    const height=dimension(style.height,h);

    return node('ellipse',{
      cx:left+(w-left-right)/2,
      cy:h-bottom-height/2,
      rx:Math.max(0,(w-left-right)/2),
      ry:height/2,
      fill:style.backgroundColor||'#00000030'
    });
  }

  function uniqueIds(svg){
    const prefix='room5_'+(++sequence)+'_';
    const ids=new Map();

    svg.querySelectorAll('[id]').forEach(el=>{
      const old=el.id;
      const next=prefix+old;

      ids.set(old,next);
      el.id=next;
    });

    svg.querySelectorAll('*').forEach(el=>{
      for(const attr of [...el.attributes]){
        let value=attr.value;

        value=value.replace(
          /url\(#([^)]+)\)/g,
          (full,id)=>ids.has(id)
            ?'url(#'+ids.get(id)+')':full
        );

        if(value.startsWith('#') &&
           ids.has(value.slice(1))){
          value='#'+ids.get(value.slice(1));
        }

        if(value!==attr.value){
          el.setAttribute(attr.name,value);
        }
      }
    });
  }

  function compose(stage,room){
    const svg=node('svg',{
      viewBox:'0 0 480 320',
      width:480,
      height:320,
      'shape-rendering':'geometricPrecision'
    });

    const backdrop=[...stage.children].find(
      el=>el.localName==='svg'
    );

    if(!backdrop){
      throw new Error('Room backdrop unavailable');
    }

    svg.appendChild(sprite(backdrop,0,0,480,320));

    const layers=[...stage.children]
      .filter(el=>el!==backdrop)
      .sort((a,b)=>
        number(a.style.zIndex)-number(b.style.zIndex)
      );

    for(const layer of layers){
      const art=layer.querySelector('svg');

      if(!art)continue;

      const style=layer.style;

      const w=dimension(style.width,480);
      const h=dimension(style.height,320);

      const x=dimension(style.left,480)-w/2;
      const y=dimension(style.top,320)-h;

      if(!w || !h)continue;

      const group=node('g',{
        transform:`translate(${x} ${y})`
      });

      for(const child of layer.children){
        if(child.localName==='div' &&
           !child.querySelector('svg') &&
           child.style.borderRadius){
          group.appendChild(shadow(w,h,child.style));
        }
      }

      const graphic=sprite(art,0,0,w,h);

      if(art.parentElement.style.transform.includes('scaleX(-1)')){
        graphic.setAttribute(
          'transform',`translate(${w} 0) scale(-1 1)`
        );
      }

      if(!layer.hasAttribute('data-room-item')){
        const living=node('g',{
          'data-living-avatar':'1'
        });

        living.appendChild(graphic);
        group.appendChild(living);
      }else{
        group.appendChild(graphic);
      }
      const itemId=layer.getAttribute('data-room-item');

      if(itemId){
        const item=room.items.find(i=>i.id===itemId);

        if(item){
          const geo=P.roomGeometry(item);

          group.setAttribute('data-room-object',item.type);

          group.setAttribute('data-room-object-id',item.id);
          group.setAttribute('data-room-geometry',JSON.stringify(geo));
          group.setAttribute('data-room-mirror',
            [90,270].includes(item.rotation)?'-1':'1'
          );

          group.setAttribute(
            'data-room-depth',geo.depth
          );


          if(!geo.wall && geo.fw && geo.fd){
            group.setAttribute(
              'data-room-block',
              [geo.x,geo.y,geo.fw,geo.fd].join(',')
            );
          }
        }

        svg.appendChild(group);

      }else{
        const actor=node('g',{
          'data-room-actor':'1',
          'data-origin-x':x+w/2,
          'data-origin-y':y+h
        });

        actor.appendChild(group);
        svg.appendChild(actor);
      }
    }

    if(room.lighting==='night'){
      const defs=node('defs');

      const gradient=node('radialGradient',{
        id:'roomNight',
        cx:'40%',
        cy:'35%',
        r:'75%'
      });

      gradient.appendChild(node('stop',{
        offset:'0%',
        'stop-color':'#263b65',
        'stop-opacity':.133
      }));

      gradient.appendChild(node('stop',{
        offset:'100%',
        'stop-color':'#101b46',
        'stop-opacity':.533
      }));

      defs.appendChild(gradient);
      svg.appendChild(defs);

      svg.appendChild(node('rect',{
        width:480,height:320,
        fill:'url(#roomNight)',
        'pointer-events':'none',
        'data-room-night':'1'
      }));
    }

    uniqueIds(svg);

    return svg;
  }

  function scene(room,catalog,avatar){
    const template=document.createElement('template');

    template.innerHTML=originalScene(
      room,catalog,avatar,'',false
    );

    const stage=template.content.querySelector(
      '[data-room-stage]'
    );

    if(!stage){
      throw new Error('Room stage unavailable');
    }

    return {stage,svg:compose(stage,room)};
  }

  P.roomPicture=function(room,catalog,avatar){
    const {svg}=scene(room,catalog,avatar);

    return new XMLSerializer().serializeToString(svg);
  };

  P.roomScene=function(
    room,catalog,avatar,selected,build=false
  ){
    // Keep existing drag and collision controls.
    if(build){
      return originalScene(
        room,catalog,avatar,selected,true
      );
    }

    const {stage,svg}=scene(room,catalog,avatar);

    svg.style.cssText=
      'display:block;width:100%;height:100%';

    svg.setAttribute('data-interactive-room','1');

    stage.replaceChildren(svg);

    return stage.outerHTML;
  };
})();
