(function(){
  const P=window.PunkPersonalization;

  if(!P?.renderAvatar)return;

  const fallback=P.renderWardrobeThumbnail;

  const categories={
    top:{
      parts:['upper-body'],
      frame:[10,43,76,58]
    },
    bottom:{
      parts:['lower-body'],
      frame:[15,78,66,46]
    },
    shoes:{
      parts:['footwear'],
      frame:[18,103,60,27]
    },
    hair:{
      parts:['hair-back','face','hair-front'],
      frame:[0,0,96,85]
    },
    accessory:{
      parts:['accessory'],
      frame:[12,0,72,54]
    },
    expression:{
      parts:['face'],
      frame:[17,12,62,44]
    }
  };

  const NS='http://www.w3.org/2000/svg';

  function element(tag,attrs={}){
    const el=document.createElementNS(NS,tag);

    for(const [key,value] of Object.entries(attrs)){
      el.setAttribute(key,String(value));
    }

    return el;
  }

  function preview(avatar,category){
    const config=categories[category];

    if(!config){
      return fallback
        ?fallback(avatar,category)
        :P.renderAvatar(avatar);
    }

    const doc=new DOMParser().parseFromString(
      P.renderAvatar(avatar),
      'image/svg+xml'
    );

    if(doc.querySelector('parsererror')){
      return P.renderAvatar(avatar);
    }

    const svg=doc.documentElement;

    // Preserve material definitions and clip paths.
    for(const child of [...svg.children]){
      if(child.localName==='defs')continue;

      const part=child.getAttribute('data-avatar-part');

      if(!config.parts.includes(part)){
        child.remove();
      }
    }

    let frame=[...config.frame];

    if(category==='accessory'){
      switch(avatar.accessory){
        case 'chain':
          frame=[29,49,38,29];
          break;

        case 'earrings':
          frame=[18,35,60,23];
          break;

        case 'hairpin':
          frame=[19,12,30,22];
          break;

        case 'glasses':
        case 'round_glasses':
          frame=[23,24,50,25];
          break;

        case 'ribbon':
          frame=[38,0,43,38];
          break;

        case 'cap':
        case 'beanie':
          frame=[10,0,76,36];
          break;

        case 'none':
          return `<svg xmlns="${NS}"
            viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="22"
              fill="none"
              stroke="#919b9a"
              stroke-width="1.5"/>
            <path d="M33 63L63 33"
              stroke="#919b9a"
              stroke-width="1.5"/>
          </svg>`;
      }
    }

    // Square framing prevents uneven item scale.
    const [x,y,w,h]=frame;
    const size=Math.max(w,h)*1.12;
    const cx=x+w/2;
    const cy=y+h/2;

    svg.setAttribute(
      'viewBox',
      `${cx-size/2} ${cy-size/2} ${size} ${size}`
    );

    svg.setAttribute('width','128');
    svg.setAttribute('height','128');

    svg.setAttribute(
      'preserveAspectRatio','xMidYMid meet'
    );

    svg.removeAttribute('style');

    // Static thumbnails must not inherit motion.
    for(const el of svg.querySelectorAll('*')){
      for(const attr of [...el.attributes]){
        if(attr.name.startsWith('data-motion-')||
           attr.name==='data-avatar-eye'){
          el.removeAttribute(attr.name);
        }
      }
    }

    svg.setAttribute('data-item-preview',category);

    return new XMLSerializer()
      .serializeToString(svg);
  }

  P.renderWardrobeThumbnail=preview;
})();
