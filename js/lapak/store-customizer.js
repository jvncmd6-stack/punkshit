(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const A=window.PunkStoreAppearance;
  const esc=C.esc;

  let panel=null;
  let state=null;
  let busy=false;
  let owner='';
  let dirty=false;

  const base='/api/warga-market';

  const fields=[
    ['logo','Logo toko','1:1'],
    ['cover','Cover toko','2:1'],
    ['background','Background toko','3:4']
  ];

  function message(text){
    const el=panel?.querySelector('[data-sa-status]');
    if(el)el.textContent=text;
  }

  function close(){
    if(busy)return;

    if(dirty&&!confirm(
      'Tutup editor? Perubahan belum disimpan.'
    ))return;

    panel?.remove();
    panel=null;
    state=null;
  }

  function imageField(kind,title,ratio){
    const src=A.url(state.draft[kind]);

    return `<section class="sa-upload-field">
      <div class="sa-field-heading">
        <strong>${title}</strong>
        <small>${ratio}</small>
      </div>

      <div class="sa-upload-preview ${kind}">
        ${src?`<img src="${esc(src)}" alt="">`:
          '<span>Belum ada gambar</span>'}
      </div>

      <div class="sa-upload-actions">
        <label>
          <span>Upload foto</span>

          <input type="file"
            accept="image/jpeg,image/png,image/webp"
            data-sa-upload="${kind}">
        </label>

        ${src?`<button type="button"
          data-sa-remove="${kind}">Hapus</button>`:''}
      </div>
    </section>`;
  }

  function updatePreview(){
    if(!state||!panel)return;

    const preview=panel.querySelector('[data-sa-preview]');

    if(preview){
      preview.innerHTML=A.storefront({
        ...state.store,
        appearance:state.draft
      });
    }
  }

  function render(){
    const d=state.draft;

    panel.innerHTML=`
      <header class="sa-editor-nav">
        <strong>Edit tampilan toko</strong>
        <button data-sa="close" type="button"
          aria-label="Tutup editor">×</button>
      </header>

      <div class="sa-editor-content">
        <small class="sa-muted">Preview pembeli</small>

        <div data-sa-preview></div>

        <section class="sa-editor-section">
          <h3>Identitas visual</h3>

          ${fields.map(f=>imageField(...f)).join('')}

          <p class="sa-muted">
            JPG, PNG atau WebP. Maksimal 5 MB.
          </p>
        </section>

        <section class="sa-editor-section">
          <h3>Posisi cover</h3>

          <label>Horizontal
            <input type="range" min="0" max="100"
              value="${d.coverX}" data-sa-range="coverX">
          </label>

          <label>Vertikal
            <input type="range" min="0" max="100"
              value="${d.coverY}" data-sa-range="coverY">
          </label>

          <label class="sa-accent-field">
            Warna aksen
            <input type="color"
              value="${A.color(d.accent)}"
              data-sa-value="accent">
          </label>
        </section>

        <section class="sa-editor-section">
          <h3>Informasi tambahan</h3>

          <label>Tagline
            <input maxlength="70"
              value="${esc(d.tagline)}"
              data-sa-value="tagline"
              placeholder="Ciri khas toko lu">
          </label>

          <label>Catatan pemesanan
            <textarea maxlength="600" rows="5"
              data-sa-value="notes"
              placeholder="Aturan order, estimasi proses, custom request">${
                esc(d.notes)}</textarea>
          </label>
        </section>

        <section class="sa-editor-section">
          <h3>Produk unggulan</h3>

          <p class="sa-muted">
            Pilih maksimal 3 produk.
          </p>

          ${state.items.map(i=>`
            <label class="sa-feature-option">
              <input type="checkbox"
                data-sa-feature="${esc(i.id)}"
                ${d.featured.includes(String(i.id))
                  ?'checked':''}>
              <span>${esc(i.title)}</span>
            </label>
          `).join('')||'<p>Belum ada produk aktif.</p>'}
        </section>
      </div>

      <footer class="sa-editor-footer">
        <p data-sa-status role="status"></p>

        <button class="sa-save"
          data-sa="save" type="button">
          Simpan tampilan toko
        </button>
      </footer>`;

    updatePreview();
  }

  async function open(){
    if(panel||!C.S.user?.id)return;

    owner=String(C.S.user.id);
    dirty=false;

    const node=document.createElement('section');

    panel=node;
    panel.className='sa-editor';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label','Edit tampilan toko');

    document.getElementById('ph').appendChild(panel);

    panel.innerHTML=`
      <header class="sa-editor-nav">
        <strong>Memuat editor toko...</strong>
        <button data-sa="close">×</button>
      </header>`;

    panel.onclick=handle;
    panel.oninput=change;
    panel.onchange=changeFile;

    try{
      const result=await API.get(base+'/me');

      if(panel!==node||
         owner!==String(C.S.user?.id||''))return;

      state={
        store:result.store,
        items:result.items,
        draft:JSON.parse(JSON.stringify(
          result.store.appearance
        ))
      };

      state.draft.featured=state.draft.featured.filter(id=>
        state.items.some(i=>String(i.id)===id)
      );

      render();

    }catch(err){
      if(panel===node){
        panel.innerHTML=`
          <header class="sa-editor-nav">
            <strong>Editor belum tersedia</strong>
            <button data-sa="close">×</button>
          </header>
          <p class="sa-muted">${esc(err.message)}</p>`;
      }
    }
  }

  function change(e){
    if(!state||busy)return;

    const t=e.target;
    const key=t.dataset.saValue||t.dataset.saRange;

    if(key){
      state.draft[key]=t.dataset.saRange
        ?Number(t.value):t.value;

      dirty=true;
      updatePreview();
    }

    if(t.dataset.saFeature){
      const id=t.dataset.saFeature;
      const values=state.draft.featured;

      if(t.checked){
        if(values.length>=3&&!values.includes(id)){
          t.checked=false;
          message('Maksimal 3 produk unggulan.');
          return;
        }

        if(!values.includes(id))values.push(id);
      }else{
        state.draft.featured=values.filter(x=>x!==id);
      }

      dirty=true;
      message('');
    }
  }

  function lock(value){
    busy=value;

    panel?.querySelectorAll(
      'button,input,textarea,select'
    ).forEach(el=>el.disabled=value);
  }

  async function changeFile(e){
    const kind=e.target.dataset.saUpload;

    if(!kind||!state||busy)return;

    const file=e.target.files?.[0];
    if(!file)return;

    if(file.size>5*1024*1024){
      message('Ukuran gambar maksimal 5 MB.');
      e.target.value='';
      return;
    }

    const form=new FormData();
    form.append('kind',kind);
    form.append('image',file);

    lock(true);
    message('Memproses gambar...');

    try{
      const result=await API.upload(
        base+'/appearance/upload',form
      );

      if(owner!==String(C.S.user?.id||''))return;

      state.draft[kind]=result.url;
      dirty=true;

      const scroll=panel.querySelector(
        '.sa-editor-content'
      ).scrollTop;

      render();

      panel.querySelector(
        '.sa-editor-content'
      ).scrollTop=scroll;

      message('Gambar siap disimpan.');

    }catch(err){
      message(err.message);
    }finally{
      lock(false);
    }
  }

  async function handle(e){
    const t=e.target.closest(
      '[data-sa],[data-sa-remove]'
    );

    if(!t||busy)return;

    if(t.dataset.sa==='close')return close();

    if(!state)return;

    if(owner!==String(C.S.user?.id||'')){
      dirty=false;
      return close();
    }

    if(t.dataset.saRemove){
      state.draft[t.dataset.saRemove]='';
      dirty=true;
      return render();
    }

    if(t.dataset.sa!=='save')return;

    lock(true);
    message('Menyimpan tampilan...');

    try{
      const result=await API.post(
        base+'/appearance',state.draft
      );

      if(owner!==String(C.S.user?.id||''))return;

      state.draft=result.appearance;
      dirty=false;

      message('Tampilan toko tersimpan.');

      document.dispatchEvent(
        new CustomEvent('punk-store-appearance-saved')
      );

    }catch(err){
      message(err.message);

    }finally{
      lock(false);
    }
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-open-store-customizer]')){
      open();
    }
  });
})();
