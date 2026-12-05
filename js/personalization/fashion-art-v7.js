(function(){
  const shapes=window.PunkFashionShapesV7;

  function render(a,c,skin,T,prefix){
    const {path,line,p,r,shade}=T;

    const kind=Object.hasOwn(shapes,a.top)
      ?a.top:'tee';

    const g=shapes[kind];
    const light=shade(c,27);
    const dark=shade(c,-27);
    const deep=shade(c,-42);
    const hem=g.hem;

    function clip(id,d,art){
      return `<defs>
        <clipPath id="${id}">
          <path d="${d}"/>
        </clipPath>
      </defs>
      <g clip-path="url(#${id})">${art}</g>`;
    }

    function plaid(x1,x2,y1,y2){
      let out='';

      for(let x=x1;x<=x2;x+=7){
        out+=line(
          `M${x} ${y1}V${y2}`,
          deep,2.7,.55
        );

        out+=line(
          `M${x+2} ${y1}V${y2}`,
          light,.7,.55
        );
      }

      for(let y=y1;y<=y2;y+=7){
        out+=line(
          `M${x1} ${y}H${x2}`,
          dark,2.7,.55
        );

        out+=line(
          `M${x1} ${y+2}H${x2}`,
          light,.7,.65
        );
      }

      return out;
    }

    function knit(x1,x2,y1,y2){
      let out='';

      for(let x=x1;x<=x2;x+=3.8){
        for(let y=y1;y<y2-3;y+=5){
          out+=line(
            `M${x-1} ${y}l1 2 1-2`,
            light,.65,.52
          );

          out+=line(
            `M${x} ${y+2}v2.5`,
            dark,.55,.48
          );
        }
      }

      return out;
    }

    function rib(x,y,w,h,fill){
      let out=path(
        `M${x} ${y}h${w}v${h}h${-w}Z`,
        fill,false
      );

      for(let i=1;i<w;i+=2){
        out+=line(
          `M${x+i} ${y+.5}v${h-1}`,
          shade(fill,-22),.5,.65
        );
      }

      return out;
    }

    function arm(side){
      const id=prefix+'v7_sleeve_'+side;
      const short=['tee','striped','oversized']
        .includes(kind);

      const fabric=kind==='varsity'
        ?shade(c,55):c;

      let art=path(
        'M32 58Q24 57 23 66L21 79Q18 86 21 90Q25 94 30 90Q34 88 32 83L34 70Q37 62 32 58Z',
        skin
      );

      art+=line(
        'M24 86Q23 88 25 90',
        shade(skin,-25),.65,.8
      );

      // Rounded shoulder cap overlaps the torso.
      art+=path(
        'M32 54Q39 54 40 61Q40 68 33 70Q26 69 26 62Q26 56 32 54Z',
        fabric,false
      );

      art+=path(g.sleeve,fabric);

      let detail='';

      if(kind==='flannel'){
        detail+=plaid(14,42,53,90);
      }

      if(kind==='striped'){
        for(let y=59;y<78;y+=5){
          detail+=line(
            `M14 ${y}H42`,light,2,.85
          );
        }
      }

      if(kind==='sweater'||kind==='cardigan'){
        detail+=knit(20,37,61,82);
      }

      if(!short){
        detail+=rib(18,81,17,6,
          shade(fabric,-13)
        );

        if(kind==='varsity'){
          detail+=line('M18 82H35',c,1.2);
          detail+=line('M18 85H35',c,1.2);
        }
      }else{
        detail+=line(
          kind==='oversized'
            ?'M15 77Q23 82 33 80'
            :'M18 70L30 75',
          shade(fabric,-28),1,.75
        );
      }

      if(kind==='jacket'){
        detail+=line(
          'M23 63Q21 72 23 80',
          light,1.5,.8
        );
        detail+=line(
          'M29 79V85','#c9c5bc',1
        );
      }

      detail+=line(
        'M26 59Q24 63 24 67',
        shade(fabric,30),1,.6
      );

      art+=clip(id,g.sleeve,detail);

      return `<g data-motion-arm="${side}">
        ${side==='right'
          ?'<g transform="translate(96 0) scale(-1 1)">'+art+'</g>'
          :art}
      </g>`;
    }

    let art=path(
      'M42 47H54V58Q48 61 42 58Z',
      skin
    );

    art+=line(
      'M43 51Q48 54 53 51',
      shade(skin,-28),1.3,.6
    );

    if(kind==='crop_jacket'){
      art+=path(
        'M37 56H59L61 84Q48 86 35 84Z',
        '#e3e0da'
      );
    }

    if(kind==='cardigan'){
      art+=path(
        'M38 54H58L61 91H35Z',
        '#e3e0da'
      );
    }

    art+=arm('left')+arm('right');

    art+=path(g.body,c);

    let detail='';

    switch(kind){
      case 'tee':
        detail+=path(
          'M37 54Q48 63 59 54L56 59Q48 67 40 59Z',
          dark,false
        );

        detail+=line(
          'M53 67H60V73Q56 76 53 73Z',
          dark,.75,.72
        );

        detail+=line(
          'M34 81Q48 84 62 81',
          dark,.8
        );
        break;

      case 'oversized':
        detail+=path(
          'M37 54Q48 64 59 54L57 60Q48 68 39 60Z',
          dark,false
        );

        detail+=line(
          'M27 65Q36 69 34 77M69 65Q60 69 62 77',
          dark,1.3,.65
        );

        detail+=line(
          'M28 89Q48 93 68 89',
          dark,1.2
        );

        detail+=line(
          'M39 78Q35 85 38 90M57 78Q61 85 58 90',
          light,1,.5
        );
        break;

      case 'hoodie':
        detail+=path(
          'M35 54Q37 49 42 50L48 58L54 50Q59 49 61 54L56 64Q48 69 40 64Z',
          dark
        );

        detail+=path(
          'M39 54L48 60L57 54L53 61H43Z',
          deep,false
        );

        detail+=line(
          'M42 62Q40 68 42 73M54 62Q56 68 54 72',
          '#d8d4ca',.85
        );

        detail+=path(
          'M40 75H56L61 84Q48 87 35 84Z',
          dark
        );

        detail+=line(
          'M40 76L37 82M56 76L59 82',
          light,1
        );

        detail+=rib(30,86,36,5,dark);
        break;

      case 'jacket':
        detail+=path(
          'M38 53L33 63L42 65L38 71L58 85L59 54L48 60Z',
          dark
        );

        detail+=path(
          'M58 53L64 62L55 66L60 70L51 77L48 59Z',
          light
        );

        detail+=line(
          'M42 69L58 86',
          '#b9bdbe',1.5
        );

        detail+=line(
          'M34 77L43 72M54 74L62 79',
          '#b9bdbe',1
        );

        detail+=rib(31,84,34,3,deep);
        break;

      case 'varsity':
        detail+=path(
          'M37 53L48 58L59 53L56 60L48 64L40 60Z',
          light
        );

        detail+=line(
          'M48 63V89',
          deep,2.3
        );

        for(const y of [65,71,77,83]){
          detail+=r(47.1,y,1.8,1.8,'#e7e1d4');
        }

        detail+=line(
          'M36 78L42 74M54 74L60 78',
          light,2
        );

        // Small embroidered P emblem.
        detail+=line(
          'M37 72V64H40Q43 64 43 67Q43 69 40 69H37',
          '#e8dfc9',1.8
        );

        detail+=rib(31,84,34,5,dark);
        detail+=line('M32 85H64',light,1.2);
        detail+=line('M32 88H64',light,1.2);
        break;

      case 'sweater':
        detail+=knit(30,66,59,85);

        detail+=path(
          'M36 54Q48 63 60 54L56 61Q48 66 40 61Z',
          dark
        );

        detail+=rib(30,84,36,6,dark);
        break;

      case 'cardigan':
        detail+=knit(31,65,58,92);

        detail+=path(
          'M37 53L48 68L59 53L55 67L50 74L50 94H45V74L40 65Z',
          dark
        );

        detail+=path(
          'M40 55H56L48 67Z',
          '#e3e0da',false
        );

        for(const y of [73,79,85,91]){
          detail+=r(46.5,y,2.4,2.4,'#817262');
        }

        detail+=line(
          'M34 78H42V86H34ZM54 78H62V86H54Z',
          dark,.9
        );
        break;

      case 'striped':
        for(let y=61;y<87;y+=5){
          detail+=line(
            `M28 ${y}H68`,light,2.4,.9
          );
        }

        detail+=path(
          'M37 54Q48 61 59 54L56 59Q48 65 40 59Z',
          dark
        );
        break;

      case 'crop_jacket':
        detail+=path(
          'M37 53L48 58L42 66L34 59Z',
          dark
        );

        detail+=path(
          'M59 53L48 58L54 66L62 59Z',
          light
        );

        detail+=line('M48 59V76',deep,1.7);

        for(const x of [35,52]){
          detail+=path(
            `M${x} 65h9v7h-9Z`,
            light
          );
          detail+=line(
            `M${x} 67h9`,dark,1
          );
          detail+=r(x+4,66,1.3,1.3,'#e3dfd5');
        }

        detail+=rib(32,73,32,3,dark);
        break;

      case 'flannel':
        detail+=plaid(28,68,53,96);

        detail+=path(
          'M37 53L48 58L41 66L33 58Z',
          dark
        );

        detail+=path(
          'M59 53L48 58L55 66L63 58Z',
          light
        );

        detail+=line('M48 58V94',deep,1.7);

        for(const y of [64,71,78,85,91]){
          detail+=r(47.1,y,1.8,1.8,'#d8d0ba');
        }

        detail+=path(
          'M35 67H43V74L39 76L35 74Z',
          c
        );

        detail+=line('M35 69H43',dark,.9);
        break;
    }

    detail+=window.PunkFashionDetailsV8
      ?.render(kind,c,T)||'';

    detail+=line(
      `M35 67Q33 75 37 ${hem-3}`,
      dark,.8,.55
    );

    detail+=line(
      `M60 67Q64 75 59 ${hem-3}`,
      dark,.8,.5
    );

    detail+=line(
      `M39 ${hem-2}Q48 ${hem} 57 ${hem-2}`,
      light,.8,.65
    );

    art+=clip(
      prefix+'v7_body',g.body,detail
    );

    return art;
  }

  window.PunkFashionArtV7={
    render,shapes
  };
})();
