(function(){
  const shapes={
    linen_trousers:'M33 85H49L47 101L45 119H26L29 100Z',
    jeans:'M33 85H49L48 99L45 119H32L31 102Z',
    cargo:'M32 85H49L48 100L45 119H29L28 100Z',
    shorts:'M32 85H49L47 99L46 104H29L30 94Z',
    baggy:'M32 85H50Q50 97 47 108L46 119H30Q25 112 26 99Z',
    wide_leg:'M33 85H49L47 99L45 119H23L28 98Z'
  };

  function render(a,c,skin,T){
    const {path,line,r,p,shade}=T;

    const kind=a.bottom;
    const dark=shade(c,-30);
    const light=shade(c,24);
    const deep=shade(c,-43);
    const seam=shade(c,36);

    function leg(side){
      let art=path(
        'M34 84H49L47 101L44 119H34L32 101Z',
        skin
      );

      if(!['skirt','pleated'].includes(kind)){
        art+=path(
          shapes[kind]||shapes.jeans,c
        );

        switch(kind){
          case 'linen_trousers':
            art+=line(
              'M38 88Q35 101 34 117',
              light,1.5,.75
            );

            art+=line(
              'M42 89L40 97M29 116H45',
              dark,.9
            );

            art+=path(
              'M29 109L32 105L31 116H27Z',
              light,false
            );

            break;

          case 'jeans':
            art+=line(
              'M34 87Q32 101 35 117',
              seam,.85,.8
            );

            art+=line(
              'M34 91Q39 95 44 89',
              dark,1.1
            );

            art+=line(
              'M36 97Q39 104 36 112',
              light,1.8,.5
            );

            art+=line(
              'M33 116H44',dark,1.1
            );
            break;

          case 'cargo':
            art+=path(
              'M29 96L40 95L42 106L29 108Z',
              dark
            );

            art+=path(
              'M28 95L41 94L41 98L29 100Z',
              light
            );

            art+=r(34,96,1.4,1.4,deep);

            art+=line(
              'M31 110L44 108M30 116H45',
              dark,1.25,.8
            );
            break;

          case 'shorts':
            art+=path(
              'M29 100L47 100L46 104H29Z',
              light
            );

            art+=line(
              'M34 87Q37 92 44 89',
              dark,1
            );
            break;

          case 'baggy':
            art+=line(
              'M31 89Q28 97 35 105',
              light,2,.7
            );

            art+=line(
              'M45 99Q37 101 40 108',
              dark,1.3,.8
            );

            art+=path(
              'M27 109L38 111L44 108L45 112L32 115Z',
              dark,false
            );

            art+=line(
              'M31 116Q38 113 45 116',
              light,1.2
            );
            break;

          case 'wide_leg':
            art+=path(
              'M33 89L36 94L29 117L25 117Z',
              light,false
            );

            art+=line(
              'M43 91Q39 105 39 118',
              dark,1.6,.8
            );

            art+=line(
              'M25 116H45',dark,1
            );
            break;
        }
      }

      return `<g data-motion-leg="${side}">
        ${side==='right'
          ?'<g transform="translate(96 0) scale(-1 1)">'+art+'</g>'
          :art}
      </g>`;
    }

    let art=leg('left')+leg('right');

    if(kind==='skirt'){
      art+=path(
        'M34 83H62Q63 93 70 105Q48 110 26 105Q33 93 34 83Z',
        c
      );

      art+=path(
        'M36 86L42 86L34 104L29 104Z',
        light,false
      );

      art+=line(
        'M56 88Q57 97 61 104',
        dark,1.6,.7
      );

      art+=line(
        'M29 104Q48 109 67 104',
        dark,1
      );

    }else if(kind==='pleated'){
      art+=path(
        'M34 83H62L74 106Q48 110 22 106Z',
        c
      );

      for(let i=0;i<6;i++){
        const x=35+i*5;
        const offset=(i-2.5)*3.5;

        art+=path(
          `M${x} 87L${x+2.4} 87L${x+offset+3} 106L${x+offset} 106Z`,
          dark,false
        );

        art+=line(
          `M${x+3} 88L${x+offset+5} 105`,
          light,.85,.7
        );
      }

    }else{
      // Overlap the moving legs at the hips.
      art+=path(
        'M33 83Q48 81 63 83L65 95L55 97L48 94L41 97L31 95Z',
        c,false
      );

      art+=line(
        'M48 87V94',dark,1
      );

      art+=line(
        'M34 88Q39 91 43 88M53 88Q57 91 62 88',
        dark,.85
      );
    }

    art+=path(
      'M34 83Q48 82 62 83L63 87Q48 89 33 87Z',
      dark
    );

    if(!['skirt','pleated'].includes(kind)){
      for(const x of [36,58]){
        art+=r(x,83,2,5,light);
      }

      art+=r(47,84,2,2,'#b8ad92');
    }

    return art;
  }

  window.PunkBottomwearV7={render,shapes};
})();
