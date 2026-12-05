(function(){
  const identity=Object.freeze({
    base:'male',
    skin:'#dca782',
    hair:'short',
    hairColor:'#24242d',
    top:'sweater',
    topColor:'#657754',
    bottom:'jeans',
    bottomColor:'#292c36',
    shoes:'loafers',
    shoesColor:'#854d3c',
    accessory:'glasses',
    expression:'neutral'
  });

  function render(scene='lounge'){
    const P=window.PunkPersonalization;

    if(!P?.renderAvatar)return '';

    const a={
      ...identity,
      expression:scene==='night'?'sleepy':'neutral'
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

    const prop=document.createElement('div');
    prop.className='rk-activity-prop';
    prop.setAttribute('aria-hidden','true');

    if(scene==='coffee'){
      prop.innerHTML=`
        <svg viewBox="0 0 36 36">
          <path d="M8 10h18l-2 17H11Z"
            fill="#e9dfc8" stroke="#8c7d67"/>
          <path d="M26 13q13 0 7 9h-8"
            fill="none" stroke="#e9dfc8"
            stroke-width="3"/>
          <ellipse cx="17" cy="10"
            rx="9" ry="3" fill="#79543f"/>
        </svg>`;
    }else if(scene==='desk'){
      prop.innerHTML=`
        <svg viewBox="0 0 36 36">
          <rect x="6" y="4" width="25" height="29"
            rx="2" fill="#b4a58a"
            stroke="#574d40"/>
          <path d="M11 11h15M11 16h12M11 21h14"
            stroke="#665d50" stroke-width="1.4"/>
        </svg>`;
    }

    if(prop.innerHTML)actor.appendChild(prop);
  }

  window.PunkRakaAvatar={render,mount,identity};
})();
