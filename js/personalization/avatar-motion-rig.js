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
