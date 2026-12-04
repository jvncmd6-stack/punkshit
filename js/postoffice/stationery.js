(function(){
  const C=window.PunkCore;
  const esc=C.esc;
  let seq=0;

  function hex(v,fallback){
    return /^#[a-f0-9]{6}$/i.test(v)?v:fallback;
  }

  function palette(s){
    return [
      '--paper:'+hex(s.paper,'#f3ecde'),
      '--ink:'+hex(s.ink,'#51473c'),
      '--accent:'+hex(s.accent,'#99866a'),
      '--wax:'+hex(s.wax,'#847362')
    ].join(';');
  }

  function motif(s){
    let art='';

    switch(s.id){
      case 'minimal':
        art='<path d="M96 38H144"/><circle cx="120" cy="38" r="2" fill="currentColor"/>';
        break;

      case 'botanical':
        art='<path d="M16 65Q63 10 110 35M224 65Q177 10 130 35"/>';

        for(let i=0;i<6;i++){
          const x=30+i*13;
          const y=47-i*4+i*i*.25;

          art+=`<g transform="translate(${x} ${y})">
            <path d="M0 0Q-17-18-20-6Q-16 5 0 0Z
              M0 0Q15-21 19-8Q16 4 0 0Z"/>
            <path d="M-16-7L0 0L15-8" stroke-width=".45"/>
          </g>`;
        }
        break;

      case 'midnight':
        art=`<circle cx="120" cy="38" r="24"/>
          <circle cx="120" cy="38" r="18" stroke-dasharray="1 4"/>
          <path d="M120 6V70M88 38H152M103 21L137 55M103 55L137 21"/>
          <circle cx="120" cy="38" r="5" fill="currentColor"/>
          <path d="M51 15l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z
            M189 41l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"
            fill="currentColor"/>`;
        break;

      case 'rose':
        art=`<g transform="translate(120 38)">
          ${Array.from({length:8},(_,i)=>`
            <ellipse rx="8" ry="19" transform="rotate(${i*45})"/>
          `).join('')}
          <circle r="6"/>
          <path d="M-24 4Q-49-14-73 5M24 4Q49-14 73 5"/>
        </g>`;
        break;

      case 'royal':
        art=`<g transform="translate(120 24)">
          <path d="M-13-8L-8-2L0-13L8-2L13-8L10 2H-10Z"/>
          <path d="M-18 7Q0 2 18 7V25Q15 40 0 45Q-15 40-18 25Z"/>
          <path d="M-12 12H12V25L0 36L-12 25Z" stroke-width=".5"/>
          <path d="M-5 29V14H2Q8 14 8 20Q8 25 2 25H-5" stroke-width="1.5"/>
          <path d="M-24 10Q-38 34-15 48M24 10Q38 34 15 48"/>
        </g>`;
        break;

      default:
        art=`<ellipse cx="120" cy="38" rx="21" ry="27"/>
          <ellipse cx="120" cy="38" rx="17" ry="23" stroke-width=".4"/>
          <path d="M114 51V23H123Q134 23 134 33Q134 41 123 41H114
            M110 23H118M110 51H119" stroke-width="1.4"/>`;

        if(s.id==='vintage'){
          art+=`<path d="M12 40Q50 10 88 40
            M152 40Q190 10 228 40
            M24 46H80M160 46H216"/>`;
        }
    }

    return `<svg class="po-ornament"
      viewBox="0 0 240 78" aria-hidden="true"
      fill="none" stroke="currentColor" stroke-width=".85">
      ${art}
    </svg>`;
  }

  function envelope(s){
    const id='signature'+(++seq);
    const color=hex(s.envelope,'#ded3be');
    const paper=hex(s.paper,'#f3ecde');
    const wax=hex(s.wax,'#847362');
    const accent=hex(s.accent,'#99866a');

    return `<svg class="po-envelope" viewBox="0 0 280 225"
      aria-hidden="true">
      <defs>
        <linearGradient id="${id}light" x2="80%" y2="100%">
          <stop stop-color="#fff" stop-opacity=".18"/>
          <stop offset=".45" stop-color="#fff" stop-opacity=".025"/>
          <stop offset="1" stop-color="#000" stop-opacity=".18"/>
        </linearGradient>
        <radialGradient id="${id}wax">
          <stop stop-color="#fff" stop-opacity=".18"/>
          <stop offset=".6" stop-color="#fff" stop-opacity="0"/>
          <stop offset="1" stop-color="#000" stop-opacity=".3"/>
        </radialGradient>
        <filter id="${id}shadow" x="-30%" y="-40%" width="160%" height="190%">
          <feDropShadow dx="0" dy="9" stdDeviation="6" flood-opacity=".3"/>
        </filter>
      </defs>

      <g filter="url(#${id}shadow)">
        <rect x="24" y="50" width="232" height="143" rx="3" fill="${color}"/>

        <g class="po-flap">
          <path d="M24 50H256L140 150Z" fill="${color}" stroke="#0003"/>
          <path d="M24 50H256L140 150Z" fill="url(#${id}light)"/>
        </g>

        <g class="po-envelope-page">
          <rect x="36" y="54" width="208" height="130" rx="2" fill="${paper}"/>
          <rect x="44" y="62" width="192" height="112" fill="none"
            stroke="${accent}" stroke-width=".6"/>
          <path d="M65 109H215M65 122H204M65 135H210"
            stroke="${accent}" stroke-opacity=".4"/>
        </g>

        <path d="M24 50L140 142L256 50V193H24Z"
          fill="${color}" stroke="#0002"/>
        <path d="M24 193L140 104L256 193"
          fill="url(#${id}light)" stroke="#0002"/>

        <g class="po-sealed-flap">
          <path d="M24 50H256L140 150Z" fill="${color}" stroke="#0003"/>
          <path d="M24 50H256L140 150Z" fill="url(#${id}light)"/>
          <path d="M38 57L140 141L242 57" fill="none"
            stroke="${accent}" stroke-width="1"/>

          <g class="po-wax">
            <g transform="translate(140 146)">
              <path d="M0-20Q9-24 16-13Q24-9 20 2
                Q25 13 12 18Q5 25-5 20Q-18 24-21 12
                Q-28 3-20-7Q-19-21-8-18Z"
                fill="${wax}" stroke="#0003"/>
              <circle r="20" fill="url(#${id}wax)"/>
              <circle r="14" fill="none" stroke="${paper}" stroke-opacity=".45"/>
              <path d="M-5 9V-10H2Q9-10 9-3Q9 3 2 3H-5"
                stroke="${paper}" fill="none" stroke-width="1.5"/>
              <path d="M-13-9Q-4-17 5-13" stroke="#fff"
                stroke-opacity=".25" fill="none" stroke-width="2"/>
            </g>
          </g>
        </g>
      </g>
    </svg>`;
  }

  function page(item){
    const s=item.stationery;

    return `<article class="po-paper paper-${esc(s.id)}"
      style="${palette(s)}">
      <header class="po-letterhead">
        ${motif(s)}
        <span>${esc(s.name)}</span>
        <small>${esc(new Date(item.createdAt).toLocaleDateString(
          'id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}
        ))}</small>
      </header>
      <h2>${esc(item.subject)}</h2>
      <div class="po-letter-body">${esc(item.body)}</div>
      <footer>
        <small>${item.direction==='incoming'?'Dari':'Untuk'}</small>
        <strong>${esc(item.peer.name)}</strong>
      </footer>
    </article>`;
  }

  window.PunkStationery={palette,motif,envelope,page};
})();
