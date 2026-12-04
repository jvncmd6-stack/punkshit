(function(){
  const identity=Object.freeze({
    gender:'male',
    skin:'#dca782',
    hair:'curtain',
    hairColor:'#24242d',
    top:'sweater',
    topColor:'#657754',
    bottom:'wide_leg',
    bottomColor:'#292c36',
    shoes:'loafers',
    shoesColor:'#854d3c',
    accessory:'round_glasses',
    expression:'smile'
  });

  function render(scene='lounge'){
    const P=window.PunkPersonalization;

    if(!P?.renderAvatar)return '';

    const a={
      ...identity,
      expression:scene==='night'?'sleepy':'smile'
    };

    return P.renderAvatar(a);
  }

  function mount(container,scene){
    if(!container)return;

    const old=container.querySelector('.rk-character');

    if(old)old.remove();

    const svg=render(scene);

    if(!svg)return;

    const actor=document.createElement('div');

    actor.className='rk-character';
    actor.dataset.scene=scene;
    actor.setAttribute('role','img');
    actor.setAttribute('aria-label','Avatar virtual Mas Raka');

    actor.innerHTML=svg;

    container.appendChild(actor);
  }

  window.PunkRakaAvatar={render,mount,identity};
})();
