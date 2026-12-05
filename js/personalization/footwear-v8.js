(function(){
  function render(a,c,T){
    const {path,line,r,shade}=T;

    const dark=shade(c,-32);
    const light=shade(c,32);

    let art='';

    switch(a.shoes){
      case 'mary_jane':
        art+=path(
          'M32 115H43L45 119Q51 123 46 126H26Q22 123 27 119Z',
          c
        );

        art+=path(
          'M33 115H42L43 119H31Z',
          '#e5d5c9'
        );

        art+=path(
          'M31 116L44 118V121L30 119Z',
          dark
        );

        art+=r(31,117,3,3,'#d9bc7f');

        art+=line(
          'M27 122Q34 119 38 122',
          light,1.2
        );

        art+=path(
          'M25 124H48V127H25Z',
          dark
        );

        break;

      case 'combat_boots':
        art+=path(
          'M30 104H44L45 116L49 120V126H24V121L30 115Z',
          c
        );

        art+=path(
          'M32 104H43V109H32Z',
          dark
        );

        for(const y of [111,114,117]){
          art+=r(34,y,1.5,1.5,'#b5b8bd');
          art+=r(41,y,1.5,1.5,'#b5b8bd');

          art+=line(
            `M35 ${y}l7 2M42 ${y}l-7 2`,
            light,.8
          );
        }

        art+=path(
          'M24 122H49V127H24Z',
          '#333039'
        );

        for(let x=26;x<48;x+=5){
          art+=r(x,125,3,2,light);
        }

        break;

      case 'cloud_slippers':
        art+=path(
          'M31 115Q36 112 43 115L46 119Q52 122 47 126H24Q21 121 28 118Z',
          c
        );

        art+=path(
          'M26 120Q23 115 29 114Q32 108 37 114Q43 110 45 116Q51 119 47 123H26Z',
          '#eee9f3'
        );

        art+=line(
          'M25 124H48',
          '#b8adc9',2
        );

        art+=r(33,118,1.2,1.2,'#9c8cac');
        art+=r(39,118,1.2,1.2,'#9c8cac');

        break;

      default:
        return null;
    }

    return `<g data-motion-shoe="left">${art}</g>
      <g data-motion-shoe="right">
        <g transform="translate(96 0) scale(-1 1)">
          ${art}
        </g>
      </g>`;
  }

  window.PunkFootwearV8={render};
})();
