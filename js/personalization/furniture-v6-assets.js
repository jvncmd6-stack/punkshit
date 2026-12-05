(function(){
  const assets=window.PunkFurnitureV5;

  function asset(art){
    return {
      viewBox:'0 0 160 160',
      art:`<defs>
        <linearGradient id="FV5_rose" x2=".8" y2="1">
          <stop stop-color="#f2d4dc"/>
          <stop offset="1" stop-color="#b8859d"/>
        </linearGradient>
        <linearGradient id="FV5_wood" x2=".8" y2="1">
          <stop stop-color="#d2b094"/>
          <stop offset="1" stop-color="#86624d"/>
        </linearGradient>
        <linearGradient id="FV5_dark" x2="1" y2="1">
          <stop stop-color="#65717a"/>
          <stop offset="1" stop-color="#303941"/>
        </linearGradient>
        <linearGradient id="FV5_glass" x2="1" y2="1">
          <stop stop-color="#e5edf0"/>
          <stop offset=".48" stop-color="#a9c0cd"/>
          <stop offset=".51" stop-color="#deebef"/>
          <stop offset="1" stop-color="#9eafb9"/>
        </linearGradient>
        <linearGradient id="FV5_sage" x2="1" y2="1">
          <stop stop-color="#bcc9ac"/>
          <stop offset="1" stop-color="#788c73"/>
        </linearGradient>
        <linearGradient id="FV5_cloud" x2="0" y2="1">
          <stop stop-color="#f5effb"/>
          <stop offset="1" stop-color="#b8adce"/>
        </linearGradient>
        <radialGradient id="FV5_glow">
          <stop stop-color="#fff3c7"/>
          <stop offset="1" stop-color="#e0b77a"/>
        </radialGradient>
      </defs>${art}`
    };
  }

  assets.rose_vanity=asset(`
    <path d="M27 98V145M122 98V145M40 101V132M108 101V132"
      stroke="#987889" stroke-width="7" stroke-linecap="round"/>
    <path d="M23 83L103 65L139 81L58 103Z"
      fill="#f0dbe1" stroke="#bda2af"/>
    <path d="M23 83L58 103V125L23 105Z"
      fill="#b88d9f"/>
    <path d="M58 103L139 81V103L58 125Z"
      fill="url(#FV5_rose)" stroke="#a27b90"/>
    <path d="M61 113L136 93M98 92V114"
      stroke="#ad8297" fill="none"/>
    <path d="M73 111L82 109M112 101L121 99"
      stroke="#f4dfac" stroke-width="3"
      stroke-linecap="round"/>
    <path d="M76 74V57" stroke="#b38b9d" stroke-width="6"/>
    <ellipse cx="77" cy="37" rx="34" ry="34"
      fill="url(#FV5_rose)" stroke="#bca68e" stroke-width="3"/>
    <ellipse cx="77" cy="37" rx="28" ry="28"
      fill="url(#FV5_glass)" stroke="#f4e1d3"/>
    <path d="M62 51L86 18M71 55L94 27"
      stroke="#fff" opacity=".4" stroke-width="3"/>
    <rect x="33" y="63" width="13" height="18" rx="4"
      fill="#b97d94"/>
    <rect x="36" y="57" width="7" height="8" rx="2"
      fill="#e6d2a8"/>
    <ellipse cx="117" cy="78" rx="10" ry="4"
      fill="#ae7d8b"/>
    <path d="M110 63H124L122 78H112Z"
      fill="#f2e6da" stroke="#c2aea1"/>
  `);

  assets.oval_mirror=asset(`
    <path d="M80 100L48 148M80 100L112 148"
      stroke="#a99278" stroke-width="7"
      stroke-linecap="round"/>
    <path d="M80 100V149" stroke="#c5ad90" stroke-width="6"/>
    <ellipse cx="80" cy="62" rx="45" ry="60"
      fill="url(#FV5_wood)" stroke="#ac997f"/>
    <ellipse cx="80" cy="62" rx="38" ry="52"
      fill="url(#FV5_glass)" stroke="#e7d6bd" stroke-width="2"/>
    <path d="M55 88L95 23M69 100L108 36"
      stroke="#fff" opacity=".38" stroke-width="5"/>
    <path d="M43 48Q42 32 54 20"
      stroke="#f5e8ce" fill="none" stroke-width="3"/>
  `);

  assets.vinyl_console=asset(`
    <path d="M26 109V146M134 100V136M46 116V142"
      stroke="#765641" stroke-width="7"
      stroke-linecap="round"/>
    <path d="M16 63L100 39L145 61L61 86Z"
      fill="#d5b295" stroke="#9a775c"/>
    <path d="M16 63L61 86V132L16 109Z"
      fill="#86664f"/>
    <path d="M61 86L145 61V107L61 132Z"
      fill="url(#FV5_wood)" stroke="#795a45"/>
    <path d="M69 93L100 84V116L69 125Z"
      fill="#4e443c" stroke="#a88b70"/>
    <path d="M106 82L137 73V105L106 114Z"
      fill="#49423d" stroke="#a88b70"/>
    <g stroke="#a99278" stroke-width="3">
      <path d="M75 94V123M81 92V121M88 90V119M95 88V117"/>
      <path d="M112 82V112M119 80V110M126 78V108M133 76V106"/>
    </g>
    <path d="M34 58L102 40L129 54L62 73Z"
      fill="#444b50" stroke="#242c34"/>
    <ellipse cx="73" cy="55" rx="26" ry="11"
      fill="#20252c" stroke="#8f9496"/>
    <ellipse cx="73" cy="55" rx="19" ry="8"
      fill="none" stroke="#5f6268"/>
    <ellipse cx="73" cy="55" rx="9" ry="4"
      fill="#be8b7e"/>
    <path d="M110 48L103 53L89 61"
      stroke="#d6d7d2" stroke-width="3" fill="none"/>
    <circle cx="110" cy="48" r="4" fill="#a1a6a9"/>
  `);

  assets.guitar_stand=asset(`
    <path d="M80 97L44 147M80 97L116 147M80 97V148"
      stroke="#4b535b" stroke-width="7"
      stroke-linecap="round"/>
    <path d="M74 78L77 22H85L88 78Z"
      fill="#a58461" stroke="#66513d"/>
    <path d="M75 24V9Q79 4 91 10L86 29Z"
      fill="#343c45"/>
    <path d="M67 15H77M87 13H96M67 23H77M87 21H96"
      stroke="#b9bcc0" stroke-width="4"/>
    <path d="M77 69Q56 58 57 81Q30 88 41 116Q52 140 80 135
      Q114 135 119 112Q124 91 98 81Q101 60 88 70Z"
      fill="#92566b" stroke="#64404e" stroke-width="2"/>
    <path d="M80 78Q61 81 61 104Q62 120 92 125
      L106 109Q100 94 80 78Z"
      fill="#e5dcd0"/>
    <path d="M75 79H89V87H75ZM75 94H89V102H75Z"
      fill="#424b55"/>
    <path d="M72 114H93" stroke="#c5c4be" stroke-width="5"/>
    <path d="M79 24V114M82 24V114M85 24V114"
      stroke="#dedad0" stroke-width=".8"/>
    <circle cx="103" cy="111" r="4" fill="#c2b3a0"/>
    <path d="M47 106Q42 95 52 90"
      stroke="#e3a2ab" fill="none" stroke-width="3"/>
  `);

  assets.reading_chair=asset(`
    <path d="M31 120L24 149M119 120L128 149M49 123V143"
      stroke="#97765e" stroke-width="8"
      stroke-linecap="round"/>
    <path d="M33 31Q29 8 68 5Q115 4 119 34L118 101
      Q82 123 36 102Z"
      fill="url(#FV5_sage)" stroke="#71866e"/>
    <path d="M43 30Q43 16 75 16Q103 15 107 34V83
      Q74 96 44 84Z"
      fill="#adbea0" stroke="#8e9f84"/>
    <path d="M20 87L79 68L139 88L80 112Z"
      fill="#c4d0b5"/>
    <path d="M20 87L80 112V134L20 111Z"
      fill="#869b7d"/>
    <path d="M80 112L139 88V111L80 134Z"
      fill="#71856a"/>
    <path d="M20 65Q13 69 13 81V113L30 119V86L46 77Z"
      fill="url(#FV5_sage)" stroke="#809477"/>
    <path d="M115 66L140 76Q147 81 147 90V112L129 118V88Z"
      fill="url(#FV5_sage)" stroke="#809477"/>
    <path d="M53 46Q75 39 96 46M53 68Q75 61 96 68"
      stroke="#8d9e82" fill="none"/>
    <path d="M44 77Q60 63 79 75L80 98L45 91Z"
      fill="#e1cfb4" stroke="#c6b398"/>
  `);

  assets.coffee_station=asset(`
    <path d="M24 65L104 43L141 64L61 87Z"
      fill="#dfc0a0" stroke="#b18e73"/>
    <path d="M24 65L61 87V148L24 126Z"
      fill="#94725b"/>
    <path d="M61 87L141 64V125L61 148Z"
      fill="url(#FV5_wood)"/>
    <path d="M61 102L141 79M100 91V137"
      stroke="#84634f" fill="none"/>
    <path d="M75 94L88 90M116 83L129 79
      M77 114V125M114 103V114"
      stroke="#ead7bb" stroke-width="3"
      stroke-linecap="round"/>
    <path d="M41 28L86 15L109 27L65 40Z"
      fill="#8d989d"/>
    <path d="M41 28L65 40V78L41 65Z"
      fill="#48545a"/>
    <path d="M65 40L109 27V64L65 78Z"
      fill="url(#FV5_dark)"/>
    <path d="M73 47L101 39V58L73 66Z"
      fill="#242a2f"/>
    <path d="M86 43V51" stroke="#b3b7b8" stroke-width="4"/>
    <path d="M79 51H94V62L79 66Z" fill="#eee3d4"/>
    <path d="M94 52Q103 49 100 57L94 60"
      stroke="#ddd0bd" stroke-width="3" fill="none"/>
    <circle cx="78" cy="40" r="2.3" fill="#c4dfb0"/>
    <path d="M116 39H130L127 59H119Z" fill="#e1ccb0"/>
    <ellipse cx="123" cy="39" rx="7" ry="3" fill="#89634b"/>
    <path d="M122 28Q115 22 123 17"
      stroke="#f7eee0" stroke-width="2" fill="none"/>
  `);

  assets.crescent_lamp=asset(`
    <ellipse cx="80" cy="146" rx="34" ry="10"
      fill="#a68d76"/>
    <ellipse cx="80" cy="141" rx="34" ry="10"
      fill="#d7b999"/>
    <path d="M80 141V77"
      stroke="#c2a07a" stroke-width="8"/>
    <path d="M82 139V77"
      stroke="#edcfab" stroke-width="2"/>
    <path d="M91 6A45 45 0 1 0 123 77
      A38 38 0 0 1 91 6Z"
      fill="url(#FV5_glow)" stroke="#c9aa76" stroke-width="2"/>
    <path d="M106 20L110 33L123 37L110 41L106 54
      L102 41L89 37L102 33Z"
      fill="#fff1c4" stroke="#e0c28d"/>
    <path d="M57 29Q48 46 56 60"
      stroke="#fffbe0" opacity=".8"
      stroke-width="5" fill="none" stroke-linecap="round"/>
  `);

  assets.cloud_pouf=asset(`
    <path d="M19 93Q5 76 19 62Q20 43 42 43
      Q54 16 77 32Q103 18 114 44Q140 42 143 67
      Q157 84 139 104L129 134Q81 153 30 135Z"
      fill="url(#FV5_cloud)" stroke="#aaa0c1" stroke-width="2"/>
    <path d="M19 93Q80 114 139 104L129 134Q81 153 30 135Z"
      fill="#b9aecf"/>
    <path d="M19 75Q80 99 143 75"
      stroke="#e0d6ed" stroke-width="2" fill="none"/>
    <path d="M38 55Q50 42 66 44M88 42Q104 43 115 56"
      stroke="#fff" opacity=".75"
      stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M40 122Q80 137 119 121"
      stroke="#a297bc" fill="none"/>
  `);

})();
