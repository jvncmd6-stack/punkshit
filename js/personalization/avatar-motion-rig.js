(function(){
  window.PunkAvatarMotionRig={
    lowerBody(art,prefix){
      const left=prefix+'leg_l';
      const right=prefix+'leg_r';
      const waist=prefix+'leg_waist';

      return `
        <defs>
          <clipPath id="${left}">
            <rect x="0" y="98" width="48" height="30"/>
          </clipPath>

          <clipPath id="${right}">
            <rect x="48" y="98" width="48" height="30"/>
          </clipPath>

          <clipPath id="${waist}">
            <rect width="96" height="98"/>
          </clipPath>
        </defs>

        <g clip-path="url(#${waist})">
          ${art}
        </g>

        <g data-motion-leg="left">
          <g clip-path="url(#${left})">
            ${art}
          </g>
        </g>

        <g data-motion-leg="right">
          <g clip-path="url(#${right})">
            ${art}
          </g>
        </g>`;
    },

    arms(a,c,skin,tools){
      const {p,r,path,line,shade}=tools;

      const short=['tee','striped'].includes(a.top);
      const wide=a.top==='oversized'?3:0;

      const sleeveEnd=short?73:84;
      const material=a.top==='varsity'
        ?shade(c,26):c;

      let left=path(
        'M23 64Q28 62 33 65L32 83Q34 87 29 89Q26 93 22 89Q19 86 21 80Z',
        skin
      );

      let right=path(
        'M63 65Q68 62 73 64L75 80Q77 86 74 89Q70 93 67 89Q63 87 64 83Z',
        skin
      );

      left+=line(
        'M25 86l1 3',shade(skin,-28),.7
      );

      right+=line(
        'M71 86l-1 3',shade(skin,-28),.7
      );

      // Sleeves overlap torso at each shoulder.
      left+=p(
        `38,54 29,56 ${21-wide},64 ${21-wide},${sleeveEnd-1} 31,${sleeveEnd+1} 35,70 39,61`,
        material
      );

      right+=p(
        `58,54 67,56 ${75+wide},64 ${75+wide},${sleeveEnd-1} 65,${sleeveEnd+1} 61,70 57,61`,
        material
      );

      if(!short){
        left+=r(22-wide,80,10+wide,3,shade(material,-18));
        right+=r(64,80,10+wide,3,shade(material,-18));
      }

      if(a.top==='striped'){
        left+=line('M23 68L31 70',shade(c,22),2);
        right+=line('M65 70L73 68',shade(c,22),2);
      }

      left+=line(
        'M28 60Q25 64 25 68',
        shade(material,20),.85,.7
      );

      right+=line(
        'M68 60Q71 64 71 68',
        shade(material,-22),.85,.7
      );

      return '<g data-motion-arm="left">'+left+'</g>'+
        '<g data-motion-arm="right">'+right+'</g>';
    },

    footwear(art,prefix){
      const left=prefix+'shoe_l';
      const right=prefix+'shoe_r';

      return `
        <defs>
          <clipPath id="${left}">
            <rect width="48" height="128"/>
          </clipPath>

          <clipPath id="${right}">
            <rect x="48" width="48" height="128"/>
          </clipPath>
        </defs>

        <g data-motion-shoe="left">
          <g clip-path="url(#${left})">
            ${art}
          </g>
        </g>

        <g data-motion-shoe="right">
          <g clip-path="url(#${right})">
            ${art}
          </g>
        </g>`;
    }
  };
})();
