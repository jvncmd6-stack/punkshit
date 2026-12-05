(function(){
  function render(a,c,T){
    const premium=window.PunkFootwearV8?.render(a,c,T);
    if(premium!==null&&premium!==undefined)return premium;
    const {path,line,r,shade}=T;

    const dark=shade(c,-31);
    const light=shade(c,34);
    const deep=shade(c,-45);

    function shoe(side){
      let art='';

      switch(a.shoes){
        case 'boots':
          art+=path(
            'M32 107H44L45 116L48 120V125H26V120L31 115Z',
            c
          );

          art+=path(
            'M31 108H44V112H31Z',dark
          );

          art+=line(
            'M33 110L32 117L28 121',
            light,1.4,.8
          );

          art+=path(
            'M35 111H44V118H34Z',
            dark,false
          );

          for(const y of [112,115,118]){
            art+=r(35,y,1.4,1.4,'#b7aa93');
            art+=line(
              `M37 ${y}H42`,
              light,.85
            );
          }

          art+=path(
            'M26 122H48V126H26Z',
            deep
          );

          for(let x=27;x<47;x+=4){
            art+=r(x,125,2,2,dark);
          }
          break;

        case 'high_top':
          art+=path(
            'M32 111Q38 110 44 111L45 117L48 120V125H26V121L31 117Z',
            c
          );

          art+=path(
            'M34 111H42V120H34Z',
            light,false
          );

          for(const y of [113,115,117,119]){
            art+=line(
              `M34 ${y}L42 ${y+1}`,
              '#e6e0d4',.85
            );
          }

          art+=path(
            'M27 120Q31 117 35 120L36 123H27Z',
            '#e6e0d4'
          );

          art+=path(
            'M26 123H48V126H26Z',
            '#d6d1c7'
          );

          art+=line(
            'M27 124H47',dark,.6
          );
          break;

        case 'platform':
          art+=path(
            'M32 115H44L49 120V123H25V120Z',
            c
          );

          art+=line(
            'M33 116Q38 118 43 116',
            light,1.4
          );

          art+=path(
            'M25 121H49L49 127H25Z',
            '#d0ccc6'
          );

          art+=line(
            'M26 123H48M26 125H48',
            '#96938e',.7
          );
          break;

        case 'loafers':
          art+=path(
            'M32 116Q38 114 44 116L48 120Q49 123 46 125H28Q25 124 26 121Z',
            c
          );

          art+=path(
            'M32 116H43L42 120H33Z',
            dark
          );

          art+=path(
            'M33 117L44 118L43 121H32Z',
            light
          );

          art+=line(
            'M31 121Q37 124 45 121',
            light,.85,.85
          );

          art+=path(
            'M27 124H47V126H27Z',
            deep
          );
          break;

        default:
          art+=path(
            'M32 115L43 114L45 118Q49 120 49 123L46 125H25Q23 122 27 119Z',
            c
          );

          art+=path(
            'M27 119L33 118L36 122H26Z',
            light,false
          );

          art+=path(
            'M38 115L44 115L45 120L41 122Z',
            dark,false
          );

          for(const y of [116,118,120]){
            art+=line(
              `M34 ${y}L40 ${y+1}`,
              '#e1ddd4',.9
            );
          }

          art+=path(
            'M25 122Q36 124 49 121V125L45 126H27L24 125Z',
            '#dedbd2'
          );

          art+=line(
            'M27 126H46','#777c7e',.7
          );
          break;
      }

      return `<g data-motion-shoe="${side}">
        ${side==='right'
          ?'<g transform="translate(96 0) scale(-1 1)">'+art+'</g>'
          :art}
      </g>`;
    }

    return shoe('left')+shoe('right');
  }

  window.PunkFootwearV7={render};
})();
