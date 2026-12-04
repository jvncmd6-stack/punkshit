import fs from 'node:fs';
import sharp from 'sharp';

const art={
  coffee:`
    <ellipse cx="80" cy="130" rx="54" ry="12" fill="#a79b88"/>
    <ellipse cx="80" cy="126" rx="49" ry="10" fill="#e2d7c4"/>
    <path d="M116 65Q148 51 145 82Q143 104 117 105"
      fill="none" stroke="#c7beb1" stroke-width="10"/>
    <path d="M32 61L41 115Q80 137 119 115L128 61Z"
      fill="url(#cream)"/>
    <ellipse cx="80" cy="61" rx="48" ry="16" fill="#f2e8d8"/>
    <ellipse cx="80" cy="61" rx="42" ry="11" fill="#78543d"/>
    <path d="M80 68Q49 55 68 53Q79 51 80 59Q91 51 103 57Q111 62 80 68Z"
      fill="#d7b897"/>
    <g data-effect="steam" fill="none" stroke="#deded4"
      stroke-width="3" stroke-linecap="round">
      <path d="M65 40Q52 28 65 17"/>
      <path d="M91 38Q103 24 91 11"/>
    </g>`,

  letter:`
    <g transform="rotate(-8 80 80)">
      <rect x="23" y="42" width="114" height="83"
        rx="7" fill="url(#cream)" stroke="#b3a18d"/>
      <path d="M25 123L80 79L135 123"
        fill="#d4bea4" stroke="#b3a18d"/>
      <g data-effect="letter">
        <path d="M24 44L80 94L136 44Z"
          fill="#eee0cb" stroke="#b9a58e"/>
        <circle cx="80" cy="91" r="14" fill="#a84f61"/>
        <path d="M80 100L71 90Q70 82 80 87Q90 82 89 90Z"
          fill="#e9acb5"/>
      </g>
    </g>`,

  chocolate:`
    <rect x="29" y="22" width="102" height="119"
      rx="9" fill="#b39771"/>
    <rect x="34" y="17" width="92" height="116"
      rx="8" fill="#4e372c" stroke="#e2c197" stroke-width="2"/>
    ${Array.from({length:9},(_,i)=>{
      const x=42+i%3*26;
      const y=25+Math.floor(i/3)*34;
      return `<rect x="${x}" y="${y}" width="23"
        height="28" rx="6"
        fill="${i%2?'#b38562':'#8f6146'}"
        stroke="#d2a780"/>
        <path d="M${x+4} ${y+6}l14 16"
          stroke="#e0b993" opacity=".55" stroke-width="2"/>`;
    }).join('')}
    <g data-effect="ribbon" stroke="#bf7588" stroke-width="9">
      <path d="M30 76H130M80 18V136"/>
    </g>`,

  bouquet:`
    <path d="M28 61L80 145L132 61L80 82Z"
      fill="url(#cream)" stroke="#b9a48d"/>
    ${Array.from({length:5},(_,i)=>{
      const x=34+i*23;
      const y=35+Math.abs(i-2)*10;
      return `<path d="M80 121L${x} ${y}"
        stroke="#6f9375" stroke-width="4"/>
        <path d="M${x} ${y+19}q-24 -3 -14 -20q17 5 14 20Z"
          fill="#7c9b7d"/>
        <g data-effect="petals">
          <circle cx="${x}" cy="${y}" r="18"
            fill="${i%2?'#dca3ab':'#b46b80'}"/>
          <path d="M${x-11} ${y}q0 -15 15 -10q15 8 2 18q-10 6 -13 -5"
            stroke="#efbec5" stroke-width="3"
            fill="none"/>
        </g>`;
    }).join('')}
    <path d="M60 111Q28 92 36 119L80 119Q122 94 121 120L81 124L63 142Z"
      fill="#ab7488" stroke="#8f5b71"/>`,

  teddy:`
    <g data-effect="bounce">
      <circle cx="48" cy="29" r="23" fill="#a77e60"/>
      <circle cx="112" cy="29" r="23" fill="#a77e60"/>
      <circle cx="48" cy="29" r="13" fill="#d2aa8b"/>
      <circle cx="112" cy="29" r="13" fill="#d2aa8b"/>
      <ellipse cx="80" cy="103" rx="40" ry="36" fill="#ae8769"/>
      <ellipse cx="37" cy="98" rx="16" ry="26"
        transform="rotate(24 37 98)" fill="#c29b7b"/>
      <ellipse cx="123" cy="98" rx="16" ry="26"
        transform="rotate(-24 123 98)" fill="#c29b7b"/>
      <ellipse cx="80" cy="57" rx="46" ry="40" fill="#c9a281"/>
      <ellipse cx="80" cy="74" rx="21" ry="16" fill="#e5c7a9"/>
      <circle cx="62" cy="53" r="4" fill="#44362d"/>
      <circle cx="98" cy="53" r="4" fill="#44362d"/>
      <ellipse cx="80" cy="67" rx="7" ry="5" fill="#5e4437"/>
      <path d="M80 72V79Q73 84 68 78M80 79Q87 84 92 78"
        stroke="#654a3c" stroke-width="2" fill="none"/>
      <path d="M80 92L53 81L56 106L80 99L104 106L107 81Z"
        fill="#85566a"/>
      <ellipse cx="52" cy="133" rx="24" ry="13" fill="#cfa889"/>
      <ellipse cx="108" cy="133" rx="24" ry="13" fill="#cfa889"/>
    </g>`,

  vinyl:`
    <rect x="12" y="30" width="100" height="112"
      rx="4" fill="#b69b87"/>
    <rect x="18" y="36" width="88" height="82" fill="#526071"/>
    <path d="M18 99L45 60L65 85L86 60L106 92V118H18Z"
      fill="#8ba5a6"/>
    <g data-effect="spin">
      <circle cx="92" cy="80" r="59" fill="#22252b"
        stroke="#5b5e66" stroke-width="2"/>
      ${[24,31,38,45,52].map(r=>`
        <circle cx="92" cy="80" r="${r}"
          fill="none" stroke="#464a51" stroke-width="1"/>
      `).join('')}
      <path d="M42 48L79 71L67 26Z"
        fill="#c3c9ca" opacity=".13"/>
      <circle cx="92" cy="80" r="19" fill="#bea574"/>
      <circle cx="92" cy="80" r="3" fill="#202329"/>
    </g>`,

  musicbox:`
    <path d="M31 90L80 65L130 90L80 115Z" fill="#c2a37a"/>
    <path d="M31 90V126L80 149V115Z" fill="#957453"/>
    <path d="M80 115L130 90V126L80 149Z" fill="#70533c"/>
    <path d="M30 85L28 41L80 12L130 41V85L80 60Z"
      fill="#937352" stroke="#d2b48c" stroke-width="2"/>
    <ellipse cx="80" cy="88" rx="32" ry="14" fill="#e2cb98"/>
    <g data-effect="notes" fill="#e6cc96">
      <path d="M76 89V48L101 39V77H96V48L81 54V89Z"/>
      <ellipse cx="73" cy="90" rx="9" ry="6"/>
      <ellipse cx="93" cy="78" rx="9" ry="6"/>
    </g>
    <rect x="74" y="123" width="12" height="13"
      rx="3" fill="#dbc194"/>`,

  crystal:`
    <g data-effect="sparkle">
      <path d="M80 12L100 55L148 61L112 94L121 142L80 118L39 142L48 94L12 61L60 55Z"
        fill="#87a5bc" stroke="#d3e3e8" stroke-width="2"/>
      <path d="M80 12V82L60 55Z" fill="#e4eef1"/>
      <path d="M12 61L80 82L48 94Z" fill="#b9d0dd"/>
      <path d="M148 61L80 82L100 55Z" fill="#d8e6ed"/>
      <path d="M80 82L121 142L80 118Z" fill="#526e8a"/>
      <path d="M80 82L39 142L48 94Z" fill="#b1c8d7"/>
      <path d="M80 82V118L39 142Z" fill="#789bb4"/>
    </g>`,

  watch:`
    <rect x="58" y="6" width="44" height="148"
      rx="9" fill="url(#metal)" stroke="#81898e"/>
    ${[12,24,36,112,124,136].map(y=>`
      <rect x="60" y="${y}" width="40" height="10"
        rx="2" fill="#c0c5c5"/>
      <path d="M72 ${y}v10M88 ${y}v10"
        stroke="#828a8c"/>
    `).join('')}
    <circle cx="80" cy="80" r="44" fill="url(#metal)"
      stroke="#757e82" stroke-width="2"/>
    <circle cx="80" cy="80" r="36" fill="#2d4148"/>
    ${Array.from({length:12},(_,i)=>`
      <path d="M80 49V56" stroke="#ded1b0"
        stroke-width="3"
        transform="rotate(${i*30} 80 80)"/>
    `).join('')}
    <path d="M80 80L63 67M80 80L98 57"
      stroke="#f1e1c3" stroke-width="3"
      stroke-linecap="round"/>
    <circle cx="80" cy="80" r="4" fill="#dec5a0"/>
    <path data-effect="shine"
      d="M53 55L107 104" stroke="#fff"
      stroke-width="8" opacity=".13"/>
    <rect x="121" y="73" width="8" height="14"
      rx="3" fill="#aab1b4"/>`
};

fs.mkdirSync('assets/gifts',{recursive:true});

for(const [key,content] of Object.entries(art)){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg"
    width="320" height="320" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="cream" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f1e6d5"/>
        <stop offset="100%" stop-color="#bda78e"/>
      </linearGradient>
      <linearGradient id="metal" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#e1e5e5"/>
        <stop offset="45%" stop-color="#818a90"/>
        <stop offset="75%" stop-color="#c5ccce"/>
        <stop offset="100%" stop-color="#747e84"/>
      </linearGradient>
    </defs>
    ${content}
  </svg>`;

  await sharp(Buffer.from(svg)).png().toBuffer();

  fs.writeFileSync(
    'assets/gifts/'+key+'.svg',
    svg.split('\n').map(line=>line.trimEnd()).join('\n').trimEnd()+'\n'
  );

  console.log('PASS:',key);
}
