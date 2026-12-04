(function(){
  const C=window.PunkCore;
  const X=window.PunkCreativeExport;
  const T=window.PunkTemplateCatalog;
  const D=window.PunkContentDrafts;
  const I=window.PunkTemplateImages;
  const R=window.PunkContentRelationships;

  const esc=C.esc;

  let overlay=null;

  async function open(initial='editorial'){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell content-creator';
    root.style.zIndex='100110';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Content Creator');

    overlay=root;

    let state=D.normalize({
      template:initial,
      title:T.get(initial).title,
      name:C.S.user.name,
      brand:false
    });

    let images=[],positions=[];
    let activeSlot=0;
    let selectedPeer='';
    let detail='';
    let choices=[];
    let revision=0;
    let busy=false;
    let generation=0;

    root.innerHTML=`
      <div class="ct-wrap">
        <header class="ct-header">
          <h2>Content Creator</h2>
          <button data-ct-close aria-label="Tutup">✕</button>
        </header>

        <div class="ct-preview">
          <canvas data-ct-canvas></canvas>
        </div>

        <div class="ct-gallery">
          ${T.templates.map(t=>`
            <button data-ct-template="${t.id}">
              <canvas data-ct-thumb="${t.id}"></canvas>
              <strong>${esc(t.name)}</strong>
              <small>${esc(t.subtitle)}</small>
            </button>
          `).join('')}
        </div>

        <div data-ct-fields></div>

        <button class="ct-primary" data-ct-export>
          Export HD PNG
        </button>


        <button class="sw-secondary" data-ct-publish>
          Publish to Showcase
        </button>

        <div class="ct-actions">
          <button data-ct-draft>Simpan draft</button>
          <button data-ct-load>Buka draft</button>
          <button data-ct-clear>Reset</button>
        </div>

        <p data-ct-status role="status"></p>

        <p class="ct-note">
          Foto diproses di perangkat ini.
          Draft hanya menyimpan teks, warna dan layout.
          Pastikan lu punya izin menggunakan foto orang lain.
        </p>
      </div>`;

    document.body.appendChild(root);

    const $=s=>root.querySelector(s);
    const canvas=$('[data-ct-canvas]');

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    const relationship=()=>
      ['friendship','spark'].includes(state.template);

    function status(text){
      if(alive()){
        $('[data-ct-status]').textContent=text;
      }
    }

    function render(placeholders=true){
      if(!alive())return;

      revision++;

      window.PunkTemplateComposition.render(
        canvas,{
          ...state,
          images,positions,detail,placeholders
        }
      );

      $('[data-ct-export]').disabled=
        busy||(relationship()&&!selectedPeer);
    }

    function close(){
      generation++;
      revision++;
      images=[];
      canvas.width=1;
      canvas.height=1;

      root.remove();

      if(overlay===root)overlay=null;
    }

    function fields(){
      window.PunkContentFields.render({
        root,$,T,I,esc,state,images,positions,
        activeSlot,choices,selectedPeer,relationship
      });
    }

    async function selectTemplate(id,restored=null){
      const token=++generation;
      const t=T.get(id);

      state=D.normalize(restored||{
        template:id,
        title:t.title,
        name:C.S.user.name,
        format:state.format,
        brand:state.brand
      });

      images=[];
      positions=[];
      activeSlot=0;
      selectedPeer='';
      choices=[];
      detail='';

      if(relationship()){
        state.name=String(C.S.user.name||'Member');
        state.partner='';

        try{
          const result=await R.list(state.template);

          if(!alive()||token!==generation)return;

          choices=result;

          if(!choices.length){
            status('Belum ada hubungan terverifikasi.');
          }
        }catch(err){
          status(err.message);
        }
      }

      if(!alive()||token!==generation)return;

      fields();
      render();
    }

    root.addEventListener('input',e=>{
      if(!alive()||busy)return;

      const el=e.target;
      const key=el.dataset.ctField;
      const pos=el.dataset.ctPosition;

      if(key){
        state[key]=key==='brand'?el.checked:el.value;
        render();

      }else if(pos){
        const p=positions[activeSlot]||{
          zoom:1,x:.5,y:.5
        };

        p[pos]=Number(el.value);
        positions[activeSlot]=p;

        render();

      }else if(el.hasAttribute('data-ct-label')){
        state.labels[activeSlot]=el.value;

        const label=root.querySelector(
          '[data-ct-slot="'+activeSlot+'"] small'
        );

        if(label)label.textContent=el.value;

        render();
      }
    });

    root.addEventListener('change',async e=>{
      if(!alive()||busy)return;

      const el=e.target;

      if(!el.matches('[data-ct-upload],[data-ct-peer]')){
        return;
      }

      busy=true;
      const token=generation;

      try{
        if(el.matches('[data-ct-upload]')){
          if(!el.files?.[0])return;

          const slot=activeSlot;
          const img=await I.decode(el.files[0]);

          if(!alive()||token!==generation)return;

          images[slot]=img;

          positions[slot]={zoom:1,x:.5,y:.5};

        }else{
          selectedPeer='';
          detail='';
          state.partner='';

          if(el.value){
            const data=await R.read(
              state.template,el.value
            );

            if(!alive()||token!==generation)return;

            selectedPeer=el.value;
            Object.assign(state,data);
            detail=data.detail;
          }
        }

        status('');

      }catch(err){
        status(err.message);

      }finally{
        busy=false;

        if(alive()){
          fields();
          render();
        }
      }
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-ct-close')){
        close();
        return;
      }

      if(!alive()||busy)return;

      busy=true;
      status('');

      try{
        if(b.dataset.ctTemplate){
          await selectTemplate(b.dataset.ctTemplate);

        }else if(b.dataset.ctSlot!==undefined){
          activeSlot=Number(b.dataset.ctSlot);
          fields();

        }else if(b.hasAttribute('data-ct-remove')){
          delete images[activeSlot];
          fields();

        }else if(b.hasAttribute('data-ct-avatar')){
          const slot=activeSlot;

          const me=await window.PunkAPI.get(
            '/api/personalization/me'
          );

          const img=await X.image(
            window.PunkPersonalization.renderAvatar(
              me.avatar
            )
          );

          if(!alive())return;

          images[slot]=img;
          positions[slot]={zoom:1,x:.5,y:.5};

          fields();

        }else if(b.hasAttribute('data-ct-draft')){
          D.save(uid,state);
          status('Draft teks dan layout tersimpan.');

        }else if(b.hasAttribute('data-ct-load')){
          const saved=D.load(uid);

          if(!saved)throw new Error('Belum ada draft.');

          if(images.some(Boolean)&&
             !confirm('Buka draft? Foto sekarang akan dilepas.')){
            return;
          }

          await selectTemplate(saved.template,saved);
          status('Draft dibuka. Pilih ulang foto lu.');

        }else if(b.hasAttribute('data-ct-clear')){
          if(!confirm('Reset editor dan hapus draft lokal?')){
            return;
          }

          D.remove(uid);

          await selectTemplate(state.template);

        }else if(b.hasAttribute('data-ct-publish')){
          if(relationship()){
            throw new Error(
              'Untuk publikasi kartu hubungan, gunakan file ekspor yang sudah mendapat izin partner.'
            );
          }

          if(!images.some(Boolean)){
            throw new Error('Tambahkan foto atau avatar dahulu.');
          }

          render(false);

          const blob=await window.PunkShowcasePublish.snapshot(
            canvas
          );

          if(alive())window.PunkShowcasePublish.open(blob);

        }else if(b.hasAttribute('data-ct-export')){
          if(relationship()){
            if(!selectedPeer){
              throw new Error('Pilih partner dahulu.');
            }

            const data=await R.read(
              state.template,selectedPeer
            );

            if(!alive())return;

            state.partner=data.partner;
            detail=data.detail;
          }

          render(false);

          const current=revision;

          await X.download(
            canvas,'punkshit-'+state.template+'-'+Date.now(),
            ()=>alive()&&revision===current
          );

          status('PNG siap disimpan.');
        }

      }catch(err){
        status(err.message||'Editor belum tersedia.');

      }finally{
        busy=false;

        if(alive())render();
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    // Small previews rendered from real layout code.
    for(const t of T.templates){
      const temp=document.createElement('canvas');

      window.PunkTemplateComposition.render(temp,{
        ...D.normalize({
          template:t.id,
          title:t.title,
          name:'Member',
          partner:'Partner'
        }),
        detail:t.id==='spark'?'30 DAYS':'Shared memories',
        images:[],
        positions:[],
        placeholders:true
      });

      const thumb=$('[data-ct-thumb="'+t.id+'"]');

      thumb.width=160;
      thumb.height=200;

      thumb.getContext('2d').drawImage(
        temp,0,0,160,200
      );

      temp.width=1;
      temp.height=1;
    }

    await selectTemplate(initial);
  }

  window.PunkContentCreator={open};
})();
