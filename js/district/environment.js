(function(){
  const API=window.PunkAPI;
  const A=window.PunkDistrictActor;

  function mount(svg,alive,openRaka){
    let npc=null;
    let destroyed=false;
    let busy=false;

    const NS='http://www.w3.org/2000/svg';

    const fountain=document.createElementNS(NS,'g');

    fountain.dataset.districtFountain='1';
    fountain.setAttribute('pointer-events','none');

    fountain.innerHTML=`
      <ellipse cx="170" cy="778"
        rx="32" ry="11"
        fill="none" stroke="#e4eeea"
        stroke-width="1.6"
        class="district-ripple"/>

      <ellipse cx="170" cy="778"
        rx="20" ry="7"
        fill="none" stroke="#edf5ee"
        stroke-width="1.2"
        class="district-ripple delay"/>

      <path d="M170 775Q150 732 140 770
        M170 775Q190 732 200 770"
        stroke="#d4e7e4" stroke-width="1.6"
        fill="none" opacity=".65"/>
    `;

    const actors=svg.querySelector(
      '[data-district-actors]'
    );

    svg.insertBefore(fountain,actors);

    async function update(){
      if(destroyed||!alive()||
         busy||document.hidden)return;

      busy=true;

      try{
        const state=await API.get(
          '/api/district/npc'
        );

        if(destroyed||!alive())return;

        if(!state.visible){
          npc?.destroy();
          npc=null;
          return;
        }

        if(!npc){
          npc=A.mount(
            svg,
            {
              base:'male',
              ...window.PunkRakaAvatar.identity
            },
            {x:215,y:415}
          );

          npc.element.dataset.districtActor='npc';

          const label=npc.element.querySelector(
            ':scope > text'
          );

          label.textContent='MAS RAKA';

          const bg=npc.element.querySelector(
            ':scope > rect'
          );

          bg.setAttribute('width','86');
          bg.setAttribute('x','-43');

          npc.element.setAttribute(
            'role','button'
          );

          npc.element.setAttribute(
            'aria-label','Mampir ke Mas Raka'
          );

          npc.element.addEventListener('click',e=>{
            e.stopPropagation();
            openRaka();
          });
        }

        const point=state.scene==='window'
          ?{x:245,y:435}
          :state.scene==='lounge'
          ?{x:170,y:680}
          :{x:215,y:415};

        const p=npc.position();

        if(Math.hypot(p.x-point.x,p.y-point.y)>1&&
           !npc.moving()){
          npc.move(point);
        }

        npc.element.setAttribute(
          'aria-label',
          'Mas Raka · '+state.activity
        );

      }catch{
        npc?.destroy();
        npc=null;

      }finally{
        busy=false;
      }
    }

    // Sort characters by foot position.
    function sort(){
      if(destroyed||!alive())return;

      const list=[...actors.children];

      const y=el=>{
        const m=el.getAttribute('transform')?.match(
          /translate\(\s*[-.\d]+\s+([-.\d]+)/
        );

        return Number(m?.[1]||0);
      };

      const sorted=list.slice().sort(
        (a,b)=>y(a)-y(b)
      );

      if(sorted.some((el,i)=>el!==list[i])){
        sorted.forEach(el=>actors.appendChild(el));
      }
    }

    const timer=setInterval(update,30000);
    const depth=setInterval(sort,200);

    update();

    return {
      destroy(){
        destroyed=true;
        clearInterval(timer);
        clearInterval(depth);
        npc?.destroy();
        fountain.remove();
      }
    };
  }

  window.PunkDistrictEnvironment={mount};
})();
