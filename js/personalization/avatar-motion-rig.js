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

    upperBody(art,prefix){
      const left=prefix+'arm_l';
      const right=prefix+'arm_r';
      const torso=prefix+'torso';

      return `
        <defs>
          <clipPath id="${left}">
            <path d="M0 57H36L34 69L32 96H0Z"/>
          </clipPath>

          <clipPath id="${right}">
            <path d="M60 57H96V96H64L62 69Z"/>
          </clipPath>

          <clipPath id="${torso}">
            <path d="M0 0H96V57H60L62 69L64 96H32L34 69L36 57H0Z"/>
          </clipPath>
        </defs>

        <g data-motion-arm="left">
          <g clip-path="url(#${left})">
            ${art}
          </g>
        </g>

        <g data-motion-arm="right">
          <g clip-path="url(#${right})">
            ${art}
          </g>
        </g>

        <g clip-path="url(#${torso})">
          ${art}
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
