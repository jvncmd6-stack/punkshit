(function(){
  const W=window.PunkDistrictWorld;

  let sequence=0;

  function tree(x,y){
    return `
      <g transform="translate(${x} ${y})"
        pointer-events="none">

        <ellipse cx="7" cy="8" rx="20" ry="9"
          fill="#435942" opacity=".17"/>

        <rect x="-3" y="-5" width="6" height="21"
          rx="2" fill="#887459"/>

        <ellipse cy="-13" rx="20" ry="23"
          fill="#64875b"/>

        <ellipse cx="-6" cy="-20" rx="13" ry="15"
          fill="#92ad79"/>

        <ellipse cx="5" cy="-9" rx="12" ry="13"
          fill="#709763"/>
      </g>`;
  }

  function lamp(x,y){
    return `
      <g transform="translate(${x} ${y})"
        pointer-events="none">
        <ellipse cy="3" rx="9" ry="4"
          fill="#455446" opacity=".2"/>

        <rect x="-2" y="-30" width="4" height="32"
          rx="2" fill="#55655d"/>

        <path d="M-7-38H7L5-29H-5Z"
          class="district-lamp" fill="#dfd9b9"/>

        <path d="M-9-38L0-44L9-38Z"
          fill="#56675c"/>
      </g>`;
  }

  function art(){
    const id='district'+(++sequence);

    return `
      <svg data-district-map
        viewBox="0 0 720 880"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Peta Punkshit District">

        <defs>
          <pattern id="${id}grass"
            width="29" height="29"
            patternUnits="userSpaceOnUse">

            <path d="M5 9l2-4 2 4M20 21l2-4 2 4"
              fill="none" stroke="#789363"
              stroke-width="1" opacity=".25"/>
          </pattern>

          <pattern id="${id}paving"
            width="20" height="12"
            patternUnits="userSpaceOnUse">
            <path d="M0 0h20v12H0Z"
              fill="none" stroke="#7a8982"
              stroke-width=".5" opacity=".28"/>
          </pattern>
        </defs>

        <rect width="720" height="880" fill="#a9bf91"/>

        <rect width="720" height="880"
          fill="url(#${id}grass)"/>

        ${[22,232,442,682].map(y=>`
          <rect x="20" y="${y-15}" width="680" height="30"
            rx="5" fill="#e6dac2"/>
        `).join('')}

        <rect x="306" y="0" width="108" height="880"
          fill="#e9dfca"/>

        <rect x="326" y="0" width="68" height="880"
          fill="#8d9b95"/>

        <path d="M360 0V880"
          stroke="#e7e1c9" stroke-width="2"
          stroke-dasharray="16 15"/>

        ${[212,422,632].map(y=>`
          <rect x="20" y="${y-12}" width="680" height="43"
            rx="5" fill="#d8dace"/>

          <rect x="20" y="${y-12}" width="680" height="43"
            rx="5" fill="url(#${id}paving)"/>

          ${Array.from({length:6},(_,i)=>`
            <rect x="${331+i*10}" y="${y-6}"
              width="5" height="29"
              fill="#f0eddf" opacity=".8"/>
          `).join('')}
        `).join('')}

        ${W.locations.map(
          b=>window.PunkDistrictBuildings.render(b)
        ).join('')}

        ${[
          [22,180],[698,180],
          [22,390],[698,390],
          [22,600],[698,600],
          [23,840],[698,840],
          [304,855],[416,855]
        ].map(([x,y])=>tree(x,y)).join('')}

        ${[
          [312,195],[408,195],
          [312,405],[408,405],
          [312,615],[408,615]
        ].map(([x,y])=>lamp(x,y)).join('')}

        <g data-district-actors></g>

        <rect data-district-light
          width="720" height="880"
          fill="#283951" opacity="0"
          pointer-events="none"/>
      </svg>`;
  }

  function atmosphere(svg,phase){
    const overlay=svg.querySelector(
      '[data-district-light]'
    );

    const colors={
      morning:['#ead0a5',.08],
      day:['#ffffff',0],
      sunset:['#cc8d57',.17],
      night:['#263a63',.28]
    };

    const [color,opacity]=colors[phase]||colors.day;

    overlay.setAttribute('fill',color);
    overlay.setAttribute('opacity',opacity);

    svg.dataset.phase=phase;
  }

  window.PunkDistrictScenery={art,atmosphere};
})();
