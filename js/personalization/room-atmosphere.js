(function(){
  const P=window.PunkPersonalization;
  const NS='http://www.w3.org/2000/svg';
  const states=new WeakMap();

  let sequence=0;

  const dialogue={
    read:[
      'Satu halaman lagi.',
      'Lumayan menarik bukunya.',
      'Baca bentar, biar nggak gabut.'
    ],
    garden:[
      'Jangan sampai layu.',
      'Minum dulu, tanaman.',
      'Tumbuh yang bener ya.'
    ],
    look:[
      'Di luar rame juga.',
      'Enak liat pemandangan.',
      'Pengen jalan-jalan.'
    ],
    rest:[
      'Bentar, mau rebahan.',
      'Selamat malam.',
      'Waktunya recharge.'
    ]
  };

  function node(tag,attrs={}){
    const el=document.createElementNS(NS,tag);

    for(const [key,value] of Object.entries(attrs)){
      el.setAttribute(key,String(value));
    }

    return el;
  }

  function pick(list,random=Math.random){
    return list[Math.floor(random()*list.length)];
  }

  function clear(actor){
    const state=states.get(actor);

    if(!state)return;

    for(const el of state.added){
      el.remove();
    }

    for(const item of state.restore){
      if(item.value===null){
        item.el.removeAttribute(item.key);
      }else{
        item.el.setAttribute(item.key,item.value);
      }
    }

    states.delete(actor);

    if(actor.dataset.roomPose==='reading'||
       actor.dataset.roomPose==='gardening'){
      actor.removeAttribute('data-room-pose');
    }
  }

  function start(actor){
    clear(actor);

    const state={
      added:[],
      restore:[]
    };

    states.set(actor,state);

    return state;
  }

  function add(state,parent,el){
    parent.appendChild(el);
    state.added.push(el);

    return el;
  }

  function change(state,el,key,value){
    state.restore.push({
      el,key,value:el.getAttribute(key)
    });

    el.setAttribute(key,String(value));
  }

  function avatarOf(actor){
    return actor.querySelector(
      '[data-living-avatar] svg'
    );
  }

  function reading(actor){
    const avatar=avatarOf(actor);

    if(!avatar)return;

    const state=start(actor);

    for(const arm of avatar.querySelectorAll(
      '[data-motion-arm]'
    )){
      const left=arm.dataset.motionArm==='left';

      change(
        state,arm,'transform',
        `rotate(${left?-25:25} ${left?32:64} 58)`
      );
    }

    const book=node('g',{
      'data-room-book':'1',
      'pointer-events':'none'
    });

    book.appendChild(node('path',{
      d:'M30 75Q39 71 48 76Q57 71 66 75L63 90Q55 88 48 92Q41 88 33 90Z',
      fill:'#546c65',
      stroke:'#293b35',
      'stroke-width':.8
    }));

    book.appendChild(node('path',{
      d:'M32 74Q40 72 48 77Q56 72 64 74L61 87Q54 85 48 89Q42 85 35 87Z',
      fill:'#eee6d5',
      stroke:'#c1b6a4',
      'stroke-width':.6
    }));

    book.appendChild(node('path',{
      d:'M48 77V89M36 77L44 80M37 81L44 83M52 80L60 77M52 83L59 81',
      fill:'none',
      stroke:'#9c9485',
      'stroke-width':.65
    }));

    add(state,avatar,book);

    actor.dataset.roomPose='reading';
  }

  function gardening(actor,furniture){
    const avatar=avatarOf(actor);
    const plant=furniture.querySelector('svg');

    if(!avatar||!plant)return;

    const state=start(actor);

    // A small watering can in the character's hand.
    const can=node('g',{
      'data-room-watering-can':'1',
      'pointer-events':'none'
    });

    can.appendChild(node('path',{
      d:'M63 78Q75 70 77 80Q76 86 70 86',
      stroke:'#8eaaa0',
      'stroke-width':2,
      fill:'none'
    }));

    can.appendChild(node('rect',{
      x:60,y:77,width:14,height:12,rx:3,
      fill:'#6d9385',
      stroke:'#3c5c50',
      'stroke-width':.8
    }));

    can.appendChild(node('path',{
      d:'M62 81L54 76L51 78L61 86Z',
      fill:'#89aa9d',
      stroke:'#3c5c50',
      'stroke-width':.6
    }));

    add(state,avatar,can);

    // Decorative water droplets near the plant.
    const water=node('g',{
      'data-room-water':'1',
      'pointer-events':'none'
    });

    for(let i=0;i<6;i++){
      const drop=node('ellipse',{
        cx:66+i*5,
        cy:65+(i%3)*7,
        rx:1.6,ry:3,
        fill:'#a6dded',
        opacity:.8
      });

      drop.style.animationDelay=(i*.13)+'s';

      water.appendChild(drop);
    }

    add(state,plant,water);

    actor.dataset.roomPose='gardening';
  }

  function lamp(furniture){
    const svg=furniture.ownerSVGElement;

    if(!svg)return;

    const old=furniture._punkLampEffect;

    if(old){
      old.remove();
      furniture._punkLampEffect=null;
    }

    if(furniture.dataset.roomLampOn!=='1'){
      return;
    }

    let g;

    try{
      g=JSON.parse(
        furniture.dataset.roomGeometry
      );
    }catch{
      return;
    }

    const id='roomGlow_'+(++sequence);

    const effect=node('g',{
      'data-room-light-effect':'1',
      'pointer-events':'none'
    });

    const defs=node('defs');

    const gradient=node('radialGradient',{
      id
    });

    gradient.appendChild(node('stop',{
      offset:'0%',
      'stop-color':'#ffe0a1',
      'stop-opacity':.38
    }));

    gradient.appendChild(node('stop',{
      offset:'45%',
      'stop-color':'#ffd38c',
      'stop-opacity':.17
    }));

    gradient.appendChild(node('stop',{
      offset:'100%',
      'stop-color':'#ffcf80',
      'stop-opacity':0
    }));

    defs.appendChild(gradient);

    effect.appendChild(defs);

    effect.appendChild(node('ellipse',{
      cx:g.x,
      cy:g.y-g.h*.65,
      rx:Math.max(90,g.w*3),
      ry:Math.max(100,g.h*1.25),
      fill:`url(#${id})`
    }));

    svg.appendChild(effect);

    furniture._punkLampEffect=effect;
  }

  function sleeping(stage,actor){
    if(actor.dataset.roomPose!=='sleeping'){
      return;
    }

    const state=start(actor);

    const el=document.createElement('span');

    el.className='room-sleep-indicator';
    el.textContent='zZz';

    el.setAttribute('aria-hidden','true');

    add(state,stage,el);
  }

  function handle(e){
    const d=e.detail||{};

    const {actor,furniture,activity}=d;

    if(!actor?.isConnected||
       !furniture?.isConnected)return;

    const stage=e.target.closest('[data-room-stage]');

    if(!stage)return;

    switch(activity){
      case 'read':
        reading(actor);
        break;

      case 'garden':
        gardening(actor,furniture);
        break;

      case 'rest':
        sleeping(stage,actor);
        break;

      case 'light':
        lamp(furniture);
        break;
    }

    if(dialogue[activity]){
      P.roomActivities.say(
        stage,pick(dialogue[activity])
      );
    }
  }

  document.addEventListener(
    'punk-room-activity',handle
  );

  P.roomAtmosphere={
    clear,pick,dialogue
  };
})();
