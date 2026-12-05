(function(){
  const reduced=()=>window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const frames={
    'lp-heart-pop':[
      {scale:'1'},
      {scale:'1.15'},
      {scale:'1'}
    ],
    'lp-music-jam':[
      {rotate:'0deg'},
      {rotate:'-10deg'},
      {rotate:'10deg'},
      {rotate:'0deg'}
    ],
    'lp-coffee-break':[
      {translate:'0 0'},
      {translate:'0 4px'},
      {translate:'0 0'}
    ],
    'lp-dreamy-bounce':[
      {translate:'0 0'},
      {translate:'0 -12px'},
      {translate:'0 0'}
    ]
  };

  const reactions=new WeakMap();

  function decorate(scene,layer,data){
    scene.cosmetics=data.cosmetics||{};

    layer.dataset.emote=scene.cosmetics.emote||'';

    for(const side of ['left','right']){
      const art=window.PunkProfileCosmeticArt
        ?.art(scene.cosmetics[side]);

      if(!art)continue;

      const decor=document.createElement('div');

      decor.className='lpe-decor lpe-decor-'+side;
      decor.innerHTML=art;

      decor.setAttribute('aria-hidden','true');
      layer.append(decor);
    }
  }

  function play(actor,art){
    const emote=actor.parentElement?.dataset.emote;

    if(!emote||!Object.hasOwn(frames,emote)){
      return false;
    }

    if(reduced())return true;

    const previous=reactions.get(actor);

    if(previous){
      previous.animation?.cancel();
      previous.effect?.remove();
      clearTimeout(previous.timer);
    }

    const animation=art.animate(frames[emote],{
      duration:650,
      easing:'ease-in-out'
    });

    const effect=document.createElement('span');

    effect.className='lpe-emote-effect';

    effect.innerHTML=window.PunkProfileCosmeticArt
      ?.art(emote)||'';

    effect.setAttribute('aria-hidden','true');

    actor.append(effect);

    const timer=setTimeout(()=>{
      effect.remove();
      reactions.delete(actor);
    },900);

    reactions.set(actor,{
      animation,effect,timer
    });

    return true;
  }

  window.PunkProfileCosmeticMotion={
    decorate,play
  };
})();
