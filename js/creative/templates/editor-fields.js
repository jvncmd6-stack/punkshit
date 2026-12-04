(function(){
  function fields({
    root,$,T,I,esc,state,images,positions,
    activeSlot,choices,selectedPeer,relationship
  }){
      const t=T.get(state.template);

      root.querySelectorAll('[data-ct-template]')
        .forEach(b=>{
          b.dataset.active=String(
            b.dataset.ctTemplate===state.template
          );
        });

      $('[data-ct-fields]').innerHTML=`
        <label>Format</label>

        <select data-ct-field="format">
          ${[
            ['portrait','Portrait 4:5'],
            ['square','Square 1:1'],
            ['story','Story 9:16']
          ].map(([id,label])=>`
            <option value="${id}"
              ${state.format===id?'selected':''}>
              ${label}
            </option>
          `).join('')}
        </select>

        ${relationship()?`
          <label>Hubungan terverifikasi</label>
          <select data-ct-peer>
            <option value="">Pilih partner</option>
            ${choices.map(p=>`
              <option value="${esc(p.key)}"
                ${p.key===selectedPeer?'selected':''}>
                ${esc(p.name)}
              </option>
            `).join('')}
          </select>
        `:''}

        <div class="ct-label-row">
          <label>Foto</label>
          <small>${images.filter(Boolean).length}/${t.slots}</small>
        </div>

        <div class="ct-slots">
          ${Array.from({length:t.slots},(_,i)=>`
            <button data-ct-slot="${i}"
              data-active="${i===activeSlot}">
              <canvas data-ct-slot-preview="${i}"
                width="96" height="96"></canvas>
              <small>${esc(state.labels[i]||'Photo '+(i+1))}</small>
            </button>
          `).join('')}
        </div>

        <label>Foto ${activeSlot+1}</label>

        <input type="file" data-ct-upload
          accept="image/jpeg,image/png,image/webp">

        <button data-ct-avatar>
          Gunakan avatar gua
        </button>

        <button data-ct-remove>
          Hapus foto
        </button>

        ${state.template==='about'?`
          <label>Label foto</label>
          <input maxlength="32"
            data-ct-label
            value="${esc(state.labels[activeSlot])}">
        `:''}

        <div class="ct-crop">
          ${[
            ['zoom','Zoom',1,2.5,.05],
            ['x','Horizontal',0,1,.01],
            ['y','Vertikal',0,1,.01]
          ].map(([id,label,min,max,step])=>`
            <label>${label}
              <input type="range" data-ct-position="${id}"
                min="${min}" max="${max}" step="${step}"
                value="${positions[activeSlot]?.[id]??(id==='zoom'?1:.5)}">
            </label>
          `).join('')}
        </div>

        <label>Judul</label>
        <input data-ct-field="title" maxlength="50"
          value="${esc(state.title)}">

        <label>Nama</label>
        <input data-ct-field="name" maxlength="50"
          ${relationship()?'readonly':''}
          value="${esc(state.name)}">

        ${['together','friendship','spark'].includes(state.template)?`
          <label>Partner</label>
          <input data-ct-field="partner"
            ${relationship()?'readonly':''}
            maxlength="50"
            value="${esc(state.partner)}">
        `:''}

        <label>Caption</label>
        <input data-ct-field="caption" maxlength="100"
          value="${esc(state.caption)}">

        <label>Footer</label>
        <input data-ct-field="subtitle" maxlength="70"
          value="${esc(state.subtitle)}">

        <div class="ct-colors">
          ${[
            ['paper','Background'],
            ['ink','Typography'],
            ['accent','Accent']
          ].map(([key,label])=>`
            <label>${label}
              <input type="color"
                data-ct-field="${key}"
                value="${state[key]}">
            </label>
          `).join('')}
        </div>

        <label class="ct-check">
          <input type="checkbox"
            data-ct-field="brand"
            ${state.brand?'checked':''}>
          Tampilkan branding Punkshit
        </label>`;

      for(let i=0;i<t.slots;i++){
        const mini=$('[data-ct-slot-preview="'+i+'"]');

        const ctx=mini.getContext('2d');

        ctx.fillStyle=state.accent;
        ctx.fillRect(0,0,96,96);

        if(images[i]){
          I.cover(ctx,images[i],0,0,96,96,positions[i]);
        }else{
          ctx.fillStyle=state.ink;
          ctx.font='24px Arial';
          ctx.textAlign='center';
          ctx.fillText('+',48,56);
        }
      }
    }


  window.PunkContentFields={render:fields};
})();
