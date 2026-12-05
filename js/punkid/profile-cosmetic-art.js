(function(){
  const shapes={
    'rose-vase':`
      <path d="M37 48H63L60 57Q79 81 64 91H36Q21 81 40 57Z"
        fill="#c99aaa" stroke="#946d80"/>
      <path d="M42 60Q33 80 42 86" fill="none"
        stroke="#f4d5df" stroke-width="4" opacity=".7"/>
      <path d="M50 51L29 23M50 51L52 13M50 51L75 27"
        stroke="#708e73" stroke-width="3" fill="none"/>
      <path d="M43 43Q19 45 27 32Q40 30 43 43M56 39Q78 43 77 31Q65 27 56 39"
        fill="#8fa58a"/>
      <g fill="#b96885" stroke="#e2a9bb" stroke-width="3">
        <circle cx="29" cy="22" r="11"/>
        <circle cx="52" cy="14" r="12"/>
        <circle cx="75" cy="26" r="11"/>
      </g>
      <path d="M23 23Q29 13 35 23M46 14Q52 5 59 14M69 27Q75 17 81 27"
        fill="none" stroke="#f0c6d1" stroke-width="2"/>`,

    'ribbon-cushion':`
      <rect x="15" y="31" width="70" height="59" rx="19"
        fill="#deb6c7" stroke="#ab7e95"/>
      <rect x="21" y="37" width="58" height="47" rx="15"
        fill="none" stroke="#f7dbe4" stroke-width="2"/>
      <path d="M50 57Q19 28 25 51Q27 67 50 60Q73 67 75 51Q81 28 50 57Z"
        fill="#aa6d90"/>
      <path d="M48 60L33 78L45 75L50 81L55 75L67 78L52 60"
        fill="#ba7e9d"/>
      <rect x="44" y="53" width="12" height="12" rx="4"
        fill="#ecc3d6"/>`,

    'mini-speaker':`
      <rect x="27" y="9" width="46" height="82" rx="8"
        fill="#343b43" stroke="#8795a0"/>
      <path d="M31 16H69V84H31Z"
        fill="#242b32" stroke="#596673"/>
      <circle cx="50" cy="32" r="12"
        fill="#111a22" stroke="#6b7985" stroke-width="3"/>
      <circle cx="50" cy="66" r="17"
        fill="#111a22" stroke="#8796a2" stroke-width="3"/>
      <circle cx="50" cy="66" r="9" fill="#485967"/>
      <circle cx="50" cy="32" r="5" fill="#71818e"/>
      <circle cx="64" cy="16" r="2" fill="#b7de9c"/>`,

    'skateboard':`
      <g transform="rotate(-17 50 72)">
        <path d="M9 57Q9 51 16 51H84Q91 51 91 57V65H9Z"
          fill="#657e79" stroke="#384d4a"/>
        <path d="M11 65H89L84 69H16Z" fill="#bc9868"/>
        <path d="M26 69V77M74 69V77"
          stroke="#8d9aa6" stroke-width="5"/>
        <circle cx="26" cy="80" r="8" fill="#e2d5b6"/>
        <circle cx="74" cy="80" r="8" fill="#e2d5b6"/>
        <path d="M33 56H67" stroke="#dce1d1" stroke-width="2"/>
      </g>`,

    'coffee-table':`
      <path d="M19 65L15 91M81 65L85 91M49 65V91"
        stroke="#96775c" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="50" cy="62" rx="39" ry="12" fill="#86634c"/>
      <ellipse cx="50" cy="58" rx="39" ry="12"
        fill="#c2a080" stroke="#a88a6c"/>
      <rect x="23" y="45" width="25" height="9" rx="2"
        fill="#8b9c83"/>
      <ellipse cx="65" cy="50" rx="15" ry="5" fill="#d6c3aa"/>
      <path d="M54 28H73L71 47Q63 54 56 47Z"
        fill="#f0e1cc" stroke="#b5a18a"/>
      <path d="M73 32Q84 29 80 39L73 42"
        stroke="#e5d3bd" stroke-width="4" fill="none"/>
      <ellipse cx="63.5" cy="28" rx="9.5" ry="4" fill="#80604c"/>`,

    'potted-plant':`
      <path d="M50 65V15M50 50L26 31M50 42L75 21"
        stroke="#67866c" stroke-width="3" fill="none"/>
      <g fill="#8fa98c" stroke="#65866d">
        <path d="M50 44Q9 49 17 23Q44 16 50 44Z"/>
        <path d="M50 35Q50 3 76 10Q89 32 50 35Z"/>
        <path d="M50 56Q67 31 83 43Q88 61 50 56Z"/>
        <path d="M50 22Q28 8 44 1Q59 3 50 22Z"/>
      </g>
      <path d="M31 62H69L64 91H36Z"
        fill="#b78d73" stroke="#94705d"/>
      <rect x="28" y="59" width="44" height="9" rx="3"
        fill="#d4aa8e"/>
      <path d="M39 73L42 85"
        stroke="#e5c3a9" stroke-width="3" opacity=".7"/>`,

    'crescent-moon':`
      <path d="M61 8A37 37 0 1 0 85 65
        A30 30 0 0 1 61 8Z"
        fill="#f0dba6" stroke="#c6ab72" stroke-width="2"/>
      <path d="M74 13L77 22L86 25L77 28L74 37L71 28L62 25L71 22Z"
        fill="#fff2d3"/>
      <path d="M50 79V88M34 91H66"
        stroke="#b49f83" stroke-width="5"
        stroke-linecap="round"/>`,

    'star-lantern':`
      <path d="M50 7L61 34L90 36L68 55L75 83L50 68L25 83L32 55L10 36L39 34Z"
        fill="#e7c68b" stroke="#b59a68" stroke-width="2"/>
      <path d="M50 22L58 41L77 42L62 54L67 70L50 60L33 70L38 54L23 42L42 41Z"
        fill="#fff0be" stroke="#f9df9d"/>
      <path d="M50 77V90M35 93H65"
        stroke="#a89575" stroke-width="4"
        stroke-linecap="round"/>`,

    'heart-pop':`
      <path d="M50 84C-4 50 17 8 50 35C83 8 104 50 50 84Z"
        fill="#db8ca6" stroke="#f3c4d2" stroke-width="3"/>
      <path d="M27 43Q27 31 39 34"
        stroke="#ffe1e8" stroke-width="4"
        fill="none" stroke-linecap="round"/>`,

    'music-jam':`
      <path d="M36 75V25L76 15V64"
        stroke="#a1b7cc" stroke-width="9"
        stroke-linejoin="round" fill="none"/>
      <ellipse cx="24" cy="77" rx="15" ry="11" fill="#738ca5"/>
      <ellipse cx="64" cy="66" rx="15" ry="11" fill="#738ca5"/>
      <path d="M36 38L76 28" stroke="#d3deeb" stroke-width="5"/>`,

    'coffee-break':`
      <ellipse cx="47" cy="86" rx="32" ry="7" fill="#c4aa90"/>
      <path d="M21 38H72L68 72Q47 91 25 72Z"
        fill="#dac0a6" stroke="#a8876d"/>
      <path d="M72 43Q97 35 89 58Q86 68 71 65"
        stroke="#c5a58c" stroke-width="8" fill="none"/>
      <ellipse cx="46" cy="38" rx="25" ry="8" fill="#795846"/>
      <path d="M37 25Q26 14 40 4M56 25Q68 14 54 4"
        stroke="#e8dfd2" stroke-width="3"
        stroke-linecap="round" fill="none"/>`,

    'dreamy-bounce':`
      <path d="M50 9L62 38L91 40L69 59L76 87L50 72L24 87L31 59L9 40L38 38Z"
        fill="#d2c5eb" stroke="#a89acb" stroke-width="2"/>
      <circle cx="41" cy="49" r="3" fill="#655879"/>
      <circle cx="59" cy="49" r="3" fill="#655879"/>
      <path d="M44 59Q50 66 56 59"
        stroke="#655879" stroke-width="2" fill="none"/>`
  };

  function art(id){
    const key=String(id||'').replace(/^lp-/,'');
    if(!Object.hasOwn(shapes,key))return '';

    return `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="94" rx="30" ry="4"
        fill="#000" opacity=".13"/>
      ${shapes[key]}
    </svg>`;
  }

  window.PunkProfileCosmeticArt={art};
})();
