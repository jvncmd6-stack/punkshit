(function(){
  const A=window.PunkGiftArt;
  const esc=window.PunkCore.esc;
  let sequence=0;

  A.packageArt=function(wrap){
    const key=wrap?.id||'classic';
    const p='pack'+(++sequence);
    let art;

    if(key==='rose'){
      art=`<g class="gift-box-base">
        <path d="M36 112Q36 96 56 92H184Q204 96 204 112
          V169Q202 190 180 194L120 210L60 194Q36 188 36 169Z"
          fill="#78515f"/>
        <ellipse cx="120" cy="112" rx="84" ry="32" fill="#b58d94"/>
        <ellipse cx="120" cy="112" rx="70" ry="24" fill="#eadbd6"/>
        <ellipse cx="120" cy="112" rx="65" ry="22" fill="url(#${p}light)"/>
      </g>
      <g class="gift-box-lid">
        <path d="M34 92Q34 47 120 44Q206 47 206 92V115
          Q120 156 34 115Z" fill="#b58d94"/>
        <path d="M34 92Q34 47 120 44Q206 47 206 92V115
          Q120 156 34 115Z" fill="url(#${p}light)"/>
        <ellipse cx="120" cy="92" rx="84" ry="31" fill="#b58d94"/>
        <ellipse cx="120" cy="92" rx="75" ry="26"
          fill="none" stroke="#eadbd6"/>
        <text x="120" y="102" text-anchor="middle" font-family="Georgia"
          font-size="28" fill="#f0e0d4">P</text>
      </g>`;
    }else if(key==='midnight'){
      art=`<g class="gift-box-base">
        <path d="M32 104L120 130L208 104V181L120 207L32 181Z"
          fill="#303d4b"/>
        <path d="M120 130L208 104V181L120 207Z" fill="#19242e"/>
        <path d="M32 104L120 77L208 104L120 130Z" fill="#151e26"/>
        <path d="M44 105L120 84L196 105L120 122Z" fill="#b5aa96"/>
        <path d="M32 181L120 207L208 181" stroke="url(#${p}gold)"
          fill="none" stroke-width="1.2"/>
      </g>
      <g class="gift-box-lid">
        <path d="M30 87L120 56L210 87L120 115Z" fill="#303d4b"/>
        <path d="M30 87V106L120 134V115Z" fill="#303d4b"/>
        <path d="M120 115L210 87V106L120 134Z" fill="#19242e"/>
        <path d="M30 87L120 56L210 87L120 115Z" fill="url(#${p}light)"/>
        <path d="M42 87L120 62L198 87L120 108Z"
          fill="none" stroke="url(#${p}gold)"/>
        <text x="120" y="94" text-anchor="middle" font-family="Georgia"
          font-size="22" fill="#d9c797">P</text>
        <rect x="111" y="120" width="18" height="10" rx="2"
          fill="url(#${p}gold)"/>
      </g>`;
    }else{
      art=`<g class="gift-box-base">
        <path d="M49 103L120 129L191 103V182L120 208L49 182Z"
          fill="#aab6a7"/>
        <path d="M120 129L191 103V182L120 208Z" fill="#687d6e"/>
        <path d="M49 103L120 78L191 103L120 129Z" fill="#485b4e"/>
        <path d="M59 104L120 84L181 104L120 123Z" fill="#e1d8c8"/>
        <path d="M110 126L130 126V204L120 208L110 204Z"
          fill="#e0d9c6"/>
      </g>
      <g class="gift-box-lid">
        <path d="M42 88L120 62L198 88L120 115Z" fill="#aab6a7"/>
        <path d="M42 88V105L120 132V115Z" fill="#aab6a7"/>
        <path d="M120 115L198 88V105L120 132Z" fill="#687d6e"/>
        <path d="M42 88L120 62L198 88L120 115Z" fill="url(#${p}light)"/>
        <path d="M110 65L130 65V129L120 132L110 129Z" fill="#e0d9c6"/>
        <path d="M120 91Q63 38 64 68Q65 94 120 91
          Q172 36 178 63Q184 92 120 91Z"
          fill="#e0d9c6" stroke="#0002"/>
        <path d="M120 90Q89 65 75 68M120 90Q153 62 169 66"
          fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
        <ellipse cx="120" cy="90" rx="11" ry="8" fill="#f0e8d8"/>
      </g>`;
    }

    return `<svg viewBox="0 0 240 240" class="signature-box box-${esc(key)}"
      aria-hidden="true">
      <defs>
        <linearGradient id="${p}light" x2="80%" y2="100%">
          <stop stop-color="#fff" stop-opacity=".2"/>
          <stop offset="1" stop-color="#000" stop-opacity=".18"/>
        </linearGradient>
        <linearGradient id="${p}gold" x2="100%" y2="100%">
          <stop stop-color="#f0dfad"/>
          <stop offset=".35" stop-color="#b39a61"/>
          <stop offset=".65" stop-color="#e9d9ae"/>
          <stop offset="1" stop-color="#967b43"/>
        </linearGradient>
        <filter id="${p}shadow" x="-30%" y="-40%" width="160%" height="190%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" flood-opacity=".25"/>
        </filter>
      </defs>
      <ellipse cx="120" cy="216" rx="78" ry="10" fill="#000" opacity=".15"/>
      <g filter="url(#${p}shadow)">${art}</g>
    </svg>`;
  };

  const oldReveal=A.reveal;

  A.reveal=function(container,delivery){
    oldReveal(container,delivery);

    const svg=window.PunkGiftMotionAssets?.[delivery.item.key];
    const img=container.querySelector('.gs-reveal-art img');

    if(!svg||!img)return;

    const prefix='giftMotion'+(++sequence)+'_';
    const art=document.createElement('div');

    art.className='signature-gift-art';
    art.innerHTML=svg
      .replace(/\bid="([^"]+)"/g,(_,id)=>`id="${prefix}${id}"`)
      .replace(/url\(#([^)]+)\)/g,(_,id)=>`url(#${prefix}${id})`);

    art.setAttribute('role','img');
    art.setAttribute('aria-label',delivery.item.name);

    img.replaceWith(art);
  };
})();
