(function(){
  const P=window.PunkPersonalization;

  let overlay=null;

  const tools=[
    {
      id:'showcase',
      name:'Showcase',
      desc:'Community works & creator portfolio',
      icon:'card'
    },
    {
      id:'content',
      name:'Content Creator',
      desc:'Magazine, moodboard & premium templates',
      icon:'card'
    },
    {
      id:'photo',
      name:'Photobooth',
      desc:'Solo, custom duo & photostrip',
      icon:'camera'
    },
    {
      id:'duo',
      name:'Together',
      desc:'Undang teman untuk foto bersama',
      icon:'users'
    },
    {
      id:'profile',
      name:'Profile Card',
      desc:'Kartu identitas dengan desain editorial',
      icon:'card'
    },
    {
      id:'room',
      name:'Room Showcase',
      desc:'Abadikan kamar dan avatar lu',
      icon:'room'
    },
    {
      id:'connections',
      name:'Friendship',
      desc:'Lihat perjalanan hubungan',
      icon:'link'
    },
    {
      id:'spark',
      name:'Spark Evolution',
      desc:'Milestone dan koleksi duo',
      icon:'spark'
    },
    {
      id:'memory',
      name:'Memory Box',
      desc:'Koleksi surat dan hadiah',
      icon:'memory'
    }
  ];

  const paths={
    camera:'<rect x="3" y="6" width="26" height="21" rx="4"/><circle cx="16" cy="16" r="6"/><path d="M10 6l3-4h6l3 4"/>',
    users:'<circle cx="11" cy="10" r="5"/><circle cx="23" cy="13" r="4"/><path d="M2 28V24a9 9 0 0 1 18 0v4M21 20a7 7 0 0 1 9 7"/>',
    card:'<rect x="4" y="2" width="24" height="28" rx="3"/><circle cx="16" cy="11" r="5"/><path d="M8 22q8-12 16 0M10 26h12"/>',
    room:'<path d="M3 5h26v23H3zM3 20h26M12 5v15M20 20v8"/><rect x="16" y="9" width="9" height="7" rx="1"/>',
    link:'<path d="M13 18a6 6 0 0 0 9 0l7-7a6 6 0 0 0-9-9l-4 4M19 14a6 6 0 0 0-9 0l-7 7a6 6 0 0 0 9 9l4-4"/>',
    spark:'<path d="M15 2q12 14 4 17q9-2 9-7q8 18-12 18Q-4 29 7 12q-1 10 5 6Q19 13 15 2Z"/>',
    memory:'<rect x="3" y="12" width="26" height="17" rx="2"/><rect x="2" y="7" width="28" height="7" rx="2"/><path d="M12 19h8M16 7V3"/>'
  };

  function icon(id){
    return `<svg viewBox="0 0 32 32" width="32" height="32"
      fill="none" stroke="currentColor" stroke-width="1.35"
      stroke-linecap="round" stroke-linejoin="round"
      aria-hidden="true">${paths[id]||''}</svg>`;
  }

  function open(){
    if(overlay)return;

    const root=document.createElement('div');

    root.className='ps-p-shell creative-shell';
    root.style.zIndex='100090';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Creative Studio');

    root.innerHTML=`
      <div class="cr-wrap">
        <header class="cr-header">
          <h2>Creative Studio</h2>
          <button data-cr-close aria-label="Tutup">✕</button>
        </header>

        <div class="cr-cover">
          <span>THE PUNKSHIT COLLECTION</span>
          <h3>Make it yours.</h3>
          <p>Personal style. Shared moments.</p>

          <div class="cr-cover-art">
            <div>${icon('card')}</div>
            <div>${icon('camera')}</div>
            <div>${icon('room')}</div>
          </div>
        </div>

        <div class="cr-tool-grid">
          ${tools.map(t=>`
            <button class="cr-tool" data-cr-tool="${t.id}">
              <div class="cr-tool-art art-${t.id}">
                ${icon(t.icon)}
              </div>
              <strong>${t.name}</strong>
              <small>${t.desc}</small>
            </button>`).join('')}
        </div>
      </div>`;

    document.body.appendChild(root);
    overlay=root;

    function close(){
      root.remove();

      if(overlay===root)overlay=null;
    }

    root.onclick=e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-cr-close')){
        close();
        return;
      }

      const id=b.dataset.crTool;

      if(!id)return;

      close();

      if(id==='showcase'){
        window.PunkShowcase.open();
      }
      else if(id==='content'){
        window.PunkContentCreator.open();
      }
      else if(id==='photo')P.openCreativeStudio();
      else if(id==='duo')P.openSocialStudio();
      else if(id==='profile'||id==='room'){
        window.PunkCardEditor.open(id);
      }
      else if(id==='connections'){
        window.PunkConnections.open();
      }
      else if(id==='spark'){
        window.PunkSparkEvolution.open();
      }
      else if(id==='memory'){
        window.PunkMemoryBox.open();
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });
  }

  window.PunkCreativeHub={open};

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-creative-hub]')){
      open();
    }
  });
})();
