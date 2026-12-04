(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;

  let overlay=null;

  const categories=[
    ['editorial','Editorial'],
    ['moodboard','Moodboard'],
    ['fashion','Fashion'],
    ['room','Room'],
    ['photobooth','Photobooth'],
    ['art','Artwork'],
    ['other','Lainnya']
  ];

  function snapshot(canvas){
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>{
        if(blob)resolve(blob);
        else reject(new Error('Gambar gagal dibuat.'));
      },'image/png');
    });
  }

  function open(initialBlob=null){
    if(overlay)return;

    const uid=String(C.S.user?.id||'');
    if(!uid)return;

    const root=document.createElement('div');

    root.className='ps-p-shell showcase-shell';
    root.style.zIndex='100130';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label','Publish artwork');

    overlay=root;

    root.innerHTML=`
      <div class="sw-wrap">
        <header class="sw-header">
          <h2>Publish artwork</h2>
          <button data-pub-close aria-label="Tutup">✕</button>
        </header>

        <div class="sw-upload-preview">
          <img data-pub-preview hidden alt="Preview karya">
          <span data-pub-empty>Pilih karya lu</span>
        </div>

        <label>Gambar</label>
        <input type="file" data-pub-file
          accept="image/png,image/jpeg,image/webp">

        <label>Judul karya</label>
        <input data-pub-title maxlength="60">

        <label>Kategori</label>
        <select data-pub-category>
          ${categories.map(([id,name])=>
            `<option value="${id}">${name}</option>`
          ).join('')}
        </select>

        <label>Deskripsi</label>
        <textarea data-pub-caption
          maxlength="300" rows="4"></textarea>

        <label class="sw-consent">
          <input type="checkbox" data-pub-consent>
          <span>
            Gua memiliki hak dan izin untuk membagikan
            seluruh gambar serta identitas dalam karya ini.
            Gua setuju karya diperiksa admin dan ditampilkan
            kepada member setelah disetujui.
          </span>
        </label>

        <button class="sw-primary" data-pub-send>
          Ajukan publikasi
        </button>

        <p data-pub-status role="status"></p>

        <p class="sw-note">
          Publikasi berbeda dari ekspor pribadi.
          Karya akan diunggah ke server dan bisa ditarik
          melalui My Works.
        </p>
      </div>`;

    document.body.appendChild(root);

    const $=s=>root.querySelector(s);

    let file=null;
    let url='';
    let busy=false;
    let requestId=crypto.randomUUID();

    const alive=()=>root.isConnected&&
      uid===String(C.S.user?.id||'');

    function status(v){
      if(alive())$('[data-pub-status]').textContent=v;
    }

    function close(){
      if(url)URL.revokeObjectURL(url);

      root.remove();

      if(overlay===root)overlay=null;
    }

    function setFile(value){
      if(!value||![
        'image/png','image/jpeg','image/webp'
      ].includes(value.type)){
        throw new Error('Gunakan JPG, PNG atau WebP.');
      }

      if(value.size>5*1024*1024){
        throw new Error('Ukuran maksimal 5 MB.');
      }

      if(url)URL.revokeObjectURL(url);

      file=value;
      url=URL.createObjectURL(file);
      requestId=crypto.randomUUID();

      $('[data-pub-preview]').src=url;
      $('[data-pub-preview]').hidden=false;
      $('[data-pub-empty]').hidden=true;
    }

    root.addEventListener('change',e=>{
      if(busy||!alive())return;

      if(e.target.matches('[data-pub-file]')){
        try{
          setFile(e.target.files?.[0]);
          status('');
        }catch(err){
          status(err.message);
        }
      }
    });

    root.onclick=async e=>{
      const b=e.target.closest('button');

      if(!b)return;

      if(b.hasAttribute('data-pub-close')){
        if(!busy)close();
        return;
      }

      if(!b.hasAttribute('data-pub-send')||
         !alive()||busy)return;

      if(!file){
        status('Pilih gambar terlebih dahulu.');
        return;
      }

      if(!$('[data-pub-consent]').checked){
        status('Persetujuan publikasi wajib diisi.');
        return;
      }

      const title=$('[data-pub-title]').value.trim();

      if(title.length<3){
        status('Judul minimal 3 karakter.');
        return;
      }

      busy=true;
      b.disabled=true;

      root.querySelectorAll('input,select,textarea')
        .forEach(el=>el.disabled=true);

      try{
        const form=new FormData();

        form.append('image',file,'artwork.png');
        form.append('title',title);
        form.append('caption',$('[data-pub-caption]').value);
        form.append('category',$('[data-pub-category]').value);
        form.append('consent','true');
        form.append('requestId',requestId);

        status('Mengirim karya...');

        await API.upload('/api/showcase/publish',form);

        if(!alive())return;

        status('Karya masuk antrean moderasi.');
        b.textContent='Berhasil diajukan';

        setTimeout(()=>{
          if(alive()){
            close();
            window.PunkShowcase.open('mine');
          }
        },700);

      }catch(err){
        busy=false;
        b.disabled=false;

        root.querySelectorAll('input,select,textarea')
          .forEach(el=>el.disabled=false);

        status(err.message||'Publikasi gagal.');
      }
    };

    root.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!busy)close();
    });

    if(initialBlob){
      try{
        setFile(initialBlob);
      }catch(err){
        status(err.message);
      }
    }
  }

  window.PunkShowcasePublish={open,snapshot};
})();
