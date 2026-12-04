(function(){
  let sequence=0;

  function render(scene='lounge'){
    const id='rakaRoom'+(++sequence);
    const night=['night','lounge'].includes(scene);

    const wall=night?'#37443f':'#bcb6a8';
    const floor=night?'#51483d':'#987e61';
    const sky=night?'#283b50':'#c0d1cb';

    return `<svg viewBox="0 0 420 240"
      role="img" aria-label="Ilustrasi ruang Mas Raka">
      <defs>
        <linearGradient id="${id}wall" x2="100%" y2="100%">
          <stop stop-color="${wall}"/>
          <stop offset="1" stop-color="#161d19"/>
        </linearGradient>

        <linearGradient id="${id}wood" x2="0" y2="100%">
          <stop stop-color="#a0886b"/>
          <stop offset="1" stop-color="#554537"/>
        </linearGradient>

        <radialGradient id="${id}glow">
          <stop stop-color="#e2c99b" stop-opacity=".3"/>
          <stop offset="1" stop-color="#e2c99b" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <rect width="420" height="240"
        fill="url(#${id}wall)"/>

      <path d="M0 168H420V240H0Z"
        fill="${floor}"/>

      <g stroke="#000" stroke-opacity=".12">
        <path d="M0 189H420M0 212H420M0 235H420"/>
        <path d="M80 168L15 240M160 168L130 240
          M250 168L280 240M330 168L400 240"/>
      </g>

      <rect x="38" y="24" width="146" height="112"
        rx="2" fill="#4d5149"/>

      <rect x="44" y="30" width="134" height="100"
        fill="${sky}"/>

      ${night?`
        <circle cx="146" cy="48" r="15" fill="#dcd5b1"/>
        <circle cx="67" cy="46" r="1.4" fill="#e7e1cc"/>
        <circle cx="93" cy="57" r="1" fill="#e7e1cc"/>
      `:`
        <circle cx="145" cy="48" r="19"
          fill="#e5d2a6" opacity=".75"/>
      `}

      <path d="M44 130V94H64V77H79V97H95V82H112V130Z"
        fill="#6c7e77"/>

      <path d="M100 130V98H128V69H148V90H178V130Z"
        fill="#53645f"/>

      <path d="M111 30V130M44 79H178"
        stroke="#b6b0a1" stroke-width="3"/>

      <rect x="33" y="133" width="156" height="6"
        rx="1" fill="#a79d88"/>

      <path d="M26 18H196V24H26Z"
        fill="#524d44"/>

      <path d="M28 24Q47 62 35 140H55Q67 68 50 24Z"
        fill="#9a998b"/>

      <path d="M173 24Q157 69 177 140H194Q181 62 194 24Z"
        fill="#9a998b"/>

      <ellipse cx="269" cy="212" rx="125" ry="17"
        fill="#161c18" opacity=".25"/>

      <path d="M213 156V211H222V156
        M365 156V211H374V156Z"
        fill="#4d4035"/>

      <path d="M202 147H383V162H202Z"
        fill="url(#${id}wood)"/>

      <rect x="229" y="104" width="77" height="43"
        rx="4" fill="#323938" stroke="#71766e"/>

      <rect x="235" y="110" width="65" height="32"
        rx="2" fill="#202c30"/>

      <path d="M222 147H313L305 151H230Z"
        fill="#9a9d95"/>

      <path d="M245 119H289M245 126H276M245 133H285"
        stroke="#78938a" stroke-opacity=".6"/>

      <rect x="328" y="132" width="29" height="15"
        rx="2" fill="#d8c9a9"/>

      <path d="M328 130H357" stroke="#8a775a" stroke-width="3"/>

      <ellipse cx="319" cy="150" rx="14" ry="3"
        fill="#c7b99e"/>

      <path d="M310 135L313 148H325L328 135Z"
        fill="#eee4d1"/>

      <path d="M327 137Q339 136 331 145"
        fill="none" stroke="#ddd2bf" stroke-width="3"/>

      <ellipse cx="319" cy="135" rx="9" ry="3"
        fill="#73513d"/>

      <g fill="none" stroke="#fff"
        stroke-width="1.2" opacity=".35"
        class="raka-room-steam">
        <path d="M316 128Q309 119 316 111"/>
        <path d="M324 129Q332 119 324 111"/>
      </g>

      <rect x="64" y="169" width="93" height="34"
        rx="13" fill="#788678"/>

      <rect x="64" y="146" width="93" height="37"
        rx="10" fill="#8b9b89"/>

      <rect x="56" y="167" width="16" height="33"
        rx="6" fill="#7a8879"/>

      <rect x="149" y="167" width="16" height="33"
        rx="6" fill="#697968"/>

      <rect x="78" y="153" width="30" height="25"
        rx="5" fill="#c6baa4"/>

      <rect x="118" y="155" width="25" height="23"
        rx="4" fill="#5d6b61"/>

      <rect x="72" y="203" width="7" height="8"
        fill="#493e32"/>

      <rect x="144" y="203" width="7" height="8"
        fill="#493e32"/>

      <ellipse cx="110" cy="226" rx="76" ry="9"
        fill="#c4b79d" opacity=".65"/>

      <path d="M384 75V191"
        stroke="#ae9a72" stroke-width="3"/>

      <ellipse cx="384" cy="193" rx="15" ry="4"
        fill="#74664f"/>

      <path d="M372 54H396L405 84H363Z"
        fill="#dfd0ad"/>

      ${night?`
        <ellipse cx="383" cy="105" rx="80" ry="74"
          fill="url(#${id}glow)"/>
      `:''}

      <path d="M16 178L21 207H43L48 178Z"
        fill="#93755b"/>

      <g fill="#7b9879" stroke="#526c54">
        <path d="M32 179Q3 148 16 140Q36 153 32 179Z"/>
        <path d="M32 179Q53 142 60 154Q57 174 32 179Z"/>
        <path d="M32 179Q18 128 34 133Q47 151 32 179Z"/>
      </g>
    </svg>`;
  }

  window.PunkRakaRoomArt={render};
})();
