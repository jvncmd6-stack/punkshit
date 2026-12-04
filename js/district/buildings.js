(function(){
  const esc=window.PunkCore.esc;

  function windowArt(x,y,w=42,h=37){
    return `
      <rect x="${x-4}" y="${y-4}"
        width="${w+8}" height="${h+9}"
        rx="3" fill="#f0e5d3"/>

      <rect x="${x}" y="${y}"
        width="${w}" height="${h}" rx="2"
        fill="#63818a"/>

      <path d="M${x+2} ${y+2}h${w*.4}
        l${-w*.4} ${h*.65}Z"
        fill="#d6ebe4" opacity=".32"/>

      <path d="M${x+w/2} ${y}v${h}
        M${x} ${y+h/2}h${w}"
        stroke="#d9d6c7" stroke-width="3"/>

      <rect x="${x-6}" y="${y+h}"
        width="${w+12}" height="6" rx="2"
        fill="#b2a18b"/>
    `;
  }

  function planter(x,y){
    return `
      <ellipse cx="${x}" cy="${y+8}"
        rx="13" ry="4" fill="#263d2d" opacity=".16"/>
      <path d="M${x-9} ${y-5}h18l-3 14h-12Z"
        fill="#ae8066"/>
      <circle cx="${x}" cy="${y-12}"
        r="10" fill="#648563"/>
      <circle cx="${x-4}" cy="${y-15}"
        r="6" fill="#94aa78"/>
    `;
  }

  function decoration(type){
    if(type==='residential'){
      return `
        ${windowArt(30,53)}
        ${windowArt(168,53)}
        <rect x="20" y="19" width="200" height="20"
          rx="2" fill="#a0ad97"/>
        <path d="M28 20v18M212 20v18"
          stroke="#e4dbcc" stroke-width="3"/>
        ${planter(20,126)}
        ${planter(220,126)}
      `;
    }

    if(type==='shop'){
      return `
        ${windowArt(20,67,58,34)}
        ${windowArt(162,67,58,34)}

        <path d="M12 42h216l-10 24H22Z"
          fill="#ede1c9"/>

        ${Array.from({length:8},(_,i)=>`
          <path d="M${12+i*27} 42h13l-1 24h-12Z"
            fill="#9b7960"/>
        `).join('')}

        <rect x="18" y="105" width="52" height="18"
          rx="2" fill="#9a7857"/>
        <circle cx="30" cy="104" r="7" fill="#91a77a"/>
        <circle cx="46" cy="103" r="8" fill="#cda67c"/>
        <circle cx="60" cy="104" r="7" fill="#94a589"/>
      `;
    }

    if(type==='cafe'){
      return `
        ${windowArt(20,55,65,49)}
        ${windowArt(155,55,65,49)}

        <path d="M12 40h216l-7 12H19Z"
          fill="#796752"/>

        <rect x="190" y="105" width="25" height="15"
          rx="3" fill="#6e5746"/>

        <ellipse cx="202" cy="107"
          rx="22" ry="7" fill="#b5916c"/>

        <ellipse cx="42" cy="145"
          rx="25" ry="9" fill="#5a5140" opacity=".15"/>
        <path d="M42 126v19"
          stroke="#5b5042" stroke-width="5"/>
        <ellipse cx="42" cy="125"
          rx="23" ry="9" fill="#b19072"/>

        <rect x="35" y="117" width="10" height="8"
          rx="3" fill="#f0e4ce"/>
        <ellipse cx="40" cy="117"
          rx="5" ry="2" fill="#684a36"/>
      `;
    }

    if(type==='post'){
      return `
        ${windowArt(25,55,49,43)}
        ${windowArt(166,55,49,43)}

        <rect x="20" y="106" width="32" height="32"
          rx="5" fill="#9f6358"/>
        <rect x="24" y="112" width="24" height="4"
          rx="1" fill="#513d35"/>

        <path d="M185 111h30v19h-30Z
          M185 111l15 11 15-11"
          fill="#f0e0c5" stroke="#977b61"
          stroke-width="2"/>
      `;
    }

    if(type==='studio'){
      return `
        <rect x="18" y="52" width="65" height="60"
          rx="2" fill="#354c5c"/>

        <rect x="25" y="59" width="51" height="46"
          fill="#d5c7a7"/>

        <path d="M30 96l13-19 12 12 15-22v29Z"
          fill="#728d80"/>

        <circle cx="38" cy="70" r="6" fill="#b48b64"/>

        ${windowArt(160,52,60,60)}
        ${planter(222,128)}
      `;
    }

    return `
      <rect x="17" y="52" width="65" height="60"
        rx="4" fill="#4a435c"/>

      <rect x="158" y="52" width="65" height="60"
        rx="4" fill="#4a435c"/>

      <rect x="30" y="65" width="39" height="25"
        rx="2" fill="#8795c2"/>

      <path d="M42 77h14M49 70v14"
        stroke="#eee6ce" stroke-width="4"/>

      <rect x="169" y="63" width="42" height="30"
        rx="2" fill="#7ea6a3"/>

      <circle cx="182" cy="104" r="4" fill="#d8b16b"/>
      <circle cx="197" cy="104" r="4" fill="#c68b9a"/>

      <path d="M22 45h196"
        stroke="#d6c3e5" stroke-width="4"/>
    `;
  }

  function building(b){
    const name=esc(b.name);

    return `
      <g data-district-location="${b.id}"
        transform="translate(${b.x} ${b.y})"
        role="button" tabindex="0"
        aria-label="${name}">

        <rect x="-12" y="8" width="264" height="145"
          rx="6" fill="#52654b" opacity=".14"/>

        <path d="M0 0h240v130H0Z"
          fill="${b.color}"/>

        <path d="M240 0l12-8v130l-12 8Z"
          fill="#45594c" opacity=".2"/>

        <rect x="0" y="120" width="240" height="10"
          fill="#857765" opacity=".38"/>

        <path d="M-12 10L14-35H226L252 10Z"
          fill="${b.roof}"/>

        <path d="M14-35H226L219-26H21Z"
          fill="#ffffff" opacity=".13"/>

        <path d="M-12 10h264v7H-12Z"
          fill="#304537" opacity=".28"/>

        ${Array.from({length:9},(_,i)=>`
          <path d="M${18+i*24} -31l-8 37"
            stroke="#ffffff" stroke-opacity=".1"
            stroke-width="2"/>
        `).join('')}

        <rect x="16" y="16" width="208" height="28"
          rx="3" fill="#f1e8d8"/>

        <text x="120" y="35"
          text-anchor="middle" font-size="15"
          font-weight="600" fill="#384b40">${name}</text>

        ${decoration(b.type)}

        <rect x="94" y="66" width="52" height="64"
          rx="3" fill="#eee4d2"/>

        <rect x="100" y="72" width="40" height="58"
          rx="2" fill="#586d64"/>

        <rect x="106" y="78" width="28" height="29"
          rx="1" fill="#a9c4bc"/>

        <circle cx="132" cy="116" r="2.5"
          fill="#d8c098"/>

        <rect x="88" y="130" width="64" height="6"
          rx="2" fill="#a79a83"/>

        <rect x="82" y="136" width="76" height="6"
          rx="2" fill="#ddd4bd"/>
      </g>`;
  }

  function park(b){
    return `
      <g data-district-location="${b.id}"
        role="button" tabindex="0"
        aria-label="Central Park">

        <rect x="50" y="700" width="240" height="140"
          rx="18" fill="#a3b997"/>

        <path d="M170 700V840M50 770H290"
          stroke="#e2dcc6" stroke-width="25"/>

        <ellipse cx="170" cy="782"
          rx="66" ry="35" fill="#a0a59a"/>

        <ellipse cx="170" cy="778"
          rx="57" ry="26" fill="#779da3"/>

        <ellipse cx="170" cy="776"
          rx="48" ry="20" fill="#b7d4d1"/>

        <path d="M170 778q-15-24 0-37q15 13 0 37"
          fill="#deebe1"/>

        <ellipse cx="170" cy="777"
          rx="14" ry="6" fill="#e5e1ce"/>

        <g fill="#8a7659">
          <rect x="62" y="726" width="44" height="9" rx="2"/>
          <rect x="234" y="726" width="44" height="9" rx="2"/>
          <rect x="62" y="816" width="44" height="9" rx="2"/>
        </g>

        <rect x="88" y="704" width="164" height="25"
          rx="5" fill="#efe9d8"/>

        <text x="170" y="721" text-anchor="middle"
          font-size="14" font-weight="600"
          fill="#415341">Central Park</text>
      </g>`;
  }

  function plaza(){
    return `
      <g data-district-location="events"
        role="button" tabindex="0"
        aria-label="Event Plaza">

        <rect x="430" y="700" width="240" height="140"
          rx="15" fill="#d6c4a1"/>

        <rect x="450" y="720" width="200" height="100"
          rx="4" fill="#e8dfc7"/>

        <rect x="485" y="750" width="130" height="60"
          rx="5" fill="#8c7964"/>

        <rect x="494" y="756" width="112" height="43"
          fill="#b6a88c"/>

        <path d="M460 735Q550 770 640 735"
          stroke="#657964" stroke-width="2" fill="none"/>

        ${Array.from({length:7},(_,i)=>`
          <path d="M${466+i*26} ${740+Math.sin(i/6*Math.PI)*15}
            l15 3-8 13Z"
            fill="${['#a47c68','#7c9892','#d1ae72'][i%3]}"/>
        `).join('')}

        <rect x="475" y="704" width="150" height="25"
          rx="5" fill="#f0e7d7"/>

        <text x="550" y="721" text-anchor="middle"
          font-size="14" font-weight="600"
          fill="#625443">Event Plaza</text>
      </g>`;
  }

  window.PunkDistrictBuildings={
    render:b=>b.type==='park'?park(b)
      :b.type==='plaza'?plaza(b)
      :building(b)
  };
})();
