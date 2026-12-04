(function(){
  const C=window.PunkCore;
  const P=window.PunkPersonalization;
  const API=window.PunkAPI;
  const X=window.PunkCreativeExport;
  const D=window.PunkCreativeCards;
  const esc=C.esc;

  let overlay=null;

  async function open(kind='profile'){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell creative-shell';
    root.style.zIndex='100095';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');

    root.innerHTML=`
      <div class="cr-wrap">
        <header class="cr-header">
          <h2>${kind==='room'?'Room Showcase':'Profile Card'}</h2>
          <button data-ce-close aria-label="Tutup">✕</button>
        </header>

        <div class="cr-preview">
          <canvas data-ce-canvas></canvas>
        </div>

        <label>Template</label>
        <div class="cr-template-grid">
          ${D.templates.map((t,i)=>`
            <button data-ce-template="${t.id}"
              data-active="${i===0}">
              <span class="cr-sample sample-${t.id}"></span>
              <strong>${esc(t.name)}</strong>
              <small>${esc(t.desc)}</small>
            </button>`).join('')}
        </div>

        <label>Format</label>
        <select data-ce-format>
          <option value="portrait">Portrait 4:5 · 1080 × 1350</option>
          <option value="square">Square · 1080 × 1080</option>
          <option value="story">Story 9:16 · 1080 × 1920</option>
        </select>

        <label>Caption</label>
        <input data-ce-caption maxlength="60"
          value="${kind==='room'?'My little corner':'Just another day at Punkshit.'}">

        <label class="cr-brand">
          <input type="checkbox" data-ce-brand checked>
          Tampilkan branding Punkshit
        </label>

        <button class="cr-primary" data-ce-save disabled>
          Export HD PNG
        </button>

        <p data-ce-status role="status"></p>
      </div>`;

    document.body.appendChild(root);
    overlay=root;

    const $=s=>root.querySelector(s);
    const canvas=$('[data-ce-canvas]');

    let img=null,template='signature';
    let revision=0,busy=false;

    const user={
      id:uid,
      name:String(C.S.user.name||'Member'),
      memberNo:String(C.S.user.memberNo||'')
    };

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function status(v){
      if(alive())$('[data-ce-status]').textContent=v;
    }

    function close(){
      revision++;
      root.remove();

      if(overlay===root)overlay=null;
    }

    function render(){
      if(!img||!alive())return;

      revision++;

      D.draw(
        canvas,template,img,user,
        $('[data-ce-caption]').value,
        $('[data-ce-brand]').checked,
        $('[data-ce-format]').value
      );

      $('[data-ce-save]').disabled=false;
    }

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-ce-close')){
        close();
        return;
      }

      if(!alive()||busy||!img)return;

      if(b.dataset.ceTemplate){
        template=b.dataset.ceTemplate;

        root.querySelectorAll('[data-ce-template]')
          .forEach(t=>{
            t.dataset.active=String(t===b);
          });

        render();
        return;
      }

      if(b.hasAttribute('data-ce-save')){
        busy=true;

        const current=revision;

        try{
          await X.download(
            canvas,'punkshit-'+kind+'-'+Date.now(),
            ()=>alive()&&revision===current
          );

          status('PNG siap disimpan.');

        }catch(err){
          status(err.message);
        }finally{busy=false;}
      }
    };

    root.addEventListener('input',render);
    root.addEventListener('change',render);

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape')close();
    });

    try{
      status('Memuat artwork...');

      const [me,catalog]=await Promise.all([
        API.get('/api/personalization/me'),
        API.get('/api/personalization/catalog')
      ]);

      if(!alive())return;

      const svg=kind==='room'
        ?P.roomPicture(me.room,catalog,me.avatar)
        :P.renderAvatar(me.avatar);

      img=await X.image(svg);

      if(!alive())return;

      render();
      status('');

    }catch(err){
      status(err.message||'Artwork belum tersedia.');
    }
  }

  window.PunkCardEditor={open};
})();
