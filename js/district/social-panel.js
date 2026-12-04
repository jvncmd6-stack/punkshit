(function(){
  const C=window.PunkCore;
  const esc=C.esc;

  function mount(root,callbacks){
    const panel=document.createElement('section');

    panel.className='district-social-panel';

    panel.innerHTML=`
      <div class="ds-heading">
        <div>
          <strong>Social mode</strong>
          <small data-ds-status>
            Eksplorasi sendiri
          </small>
        </div>

        <label class="ds-switch">
          <input type="checkbox" data-ds-toggle
            aria-label="Aktifkan multiplayer">
          <span></span>
        </label>
      </div>

      <p class="ds-privacy">
        Mode sosial membagikan avatar dan posisi virtual
        lu kepada member lain yang ikut bergabung.
      </p>

      <div data-ds-members hidden></div>
      <div data-ds-person hidden></div>
      <p data-ds-greeting role="status"></p>
    `;

    root.querySelector('.district-meta').after(panel);

    const $=s=>panel.querySelector(s);

    let peers=[];
    let selected='';

    function status(v){
      $('[data-ds-status]').textContent=v;
    }

    function enabled(value){
      $('[data-ds-toggle]').checked=value;

      if(!value){
        peers=[];
        selected='';
        $('[data-ds-members]').hidden=true;
        $('[data-ds-person]').hidden=true;
        $('[data-ds-greeting]').textContent='';
      }
    }

    function inspect(id){
      const peer=peers.find(p=>String(p.id)===id);

      if(!peer)return;

      selected=id;

      const el=$('[data-ds-person]');

      el.hidden=false;

      el.innerHTML=`
        <div class="ds-person-heading">
          <div>
            <strong>${esc(peer.name)}</strong>
            <small>${peer.nearby
              ?'Di sekitar lu'
              :'Masih di kejauhan'}</small>
          </div>

          <button data-ds-dismiss aria-label="Tutup">✕</button>
        </div>

        <div class="ds-actions">
          <button data-ds-gesture="hello"
            ${peer.nearby?'':'disabled'}>
            Sapa
          </button>

          <button data-ds-gesture="wave"
            ${peer.nearby?'':'disabled'}>
            Wave
          </button>

          <button data-ds-action="connections">
            Connections
          </button>

          <button data-ds-action="letter">
            Tulis surat
          </button>

          <button data-ds-action="gift">
            Kirim hadiah
          </button>

          <button data-ds-action="photo">
            Foto bareng
          </button>
        </div>`;
    }

    function refresh(items){
      peers=items;

      const list=$('[data-ds-members]');

      list.hidden=false;

      list.innerHTML=`
        <small class="ds-member-count">
          ${items.length} member lain di District
        </small>

        ${items.length?`
          <div class="ds-members">
            ${items.map(p=>`
              <button data-ds-peer="${esc(p.id)}">
                <span class="ds-presence"></span>
                ${esc(p.name)}
                ${p.nearby?'<small>Nearby</small>':''}
              </button>
            `).join('')}
          </div>
        `:`
          <p class="ds-empty">
            Belum ada member lain yang bergabung.
          </p>
        `}`;

      if(selected){
        if(items.some(p=>String(p.id)===selected)){
          inspect(selected);
        }else{
          selected='';
          $('[data-ds-person]').hidden=true;
        }
      }
    }

    panel.addEventListener('change',e=>{
      if(e.target.matches('[data-ds-toggle]')){
        callbacks.toggle(e.target.checked);
      }
    });

    panel.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;

      if(b.dataset.dsPeer){
        inspect(b.dataset.dsPeer);

      }else if(b.hasAttribute('data-ds-dismiss')){
        selected='';
        $('[data-ds-person]').hidden=true;

      }else if(b.dataset.dsGesture&&selected){
        callbacks.greet(selected,b.dataset.dsGesture);

      }else if(b.dataset.dsAction&&selected){
        callbacks.action(selected,b.dataset.dsAction);
      }
    });

    return {
      status,enabled,refresh,inspect,
      busy(value){
        $('[data-ds-toggle]').disabled=value;
      },
      greeting(value){
        $('[data-ds-greeting]').textContent=value;
      }
    };
  }

  window.PunkDistrictSocialPanel={mount};
})();
