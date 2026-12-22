(function(){
  const C=window.PunkCore;
  const API=window.PunkAPI;
  const L=window.PunkLapak;
  const base='/api/warga-market/commission';

  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;','<':'&lt;','>':'&gt;',
    '"':'&quot;',"'":'&#39;'
  })[c]);

  const labels={
    requested:'Menunggu penawaran',
    quoted:'Penawaran diterima',
    working:'Sedang dikerjakan',
    delivered:'Hasil dikirim',
    revision:'Dalam revisi',
    completed:'Selesai',
    cancelled:'Dibatalkan',
    refunded:'PSC dikembalikan',
    disputed:'Dalam sengketa'
  };

  let root=null;
  let busy=false;

  function button(name,action){
    return `<button data-com-action="${action}">
      ${esc(name)}
    </button>`;
  }

  function open(initial='list',preferredCreator=''){
    if(root)return;

    const el=document.createElement('div');
    root=el;

    el.style.cssText=`
      position:fixed;inset:0;z-index:100000;
      background:#17191f;color:#f4f4ee;
      overflow:auto;color-scheme:dark`;

    el.innerHTML=`
      <style>
        .com-wrap{
          max-width:640px;margin:auto;
          padding:20px 16px 60px
        }
        .com-card{
          background:#252a34;padding:14px;
          margin:10px 0;border-radius:14px
        }
        .com-row{
          display:flex;gap:8px;
          flex-wrap:wrap;margin:12px 0
        }
        .com-wrap button{
          border:0;padding:10px 12px;
          border-radius:9px;background:#373e49;
          color:white;font-size:12px;font-weight:600
        }
        .com-wrap input,
        .com-wrap select,
        .com-wrap textarea{
          width:100%;box-sizing:border-box;
          background:#252a34;color:white;
          border:1px solid #ffffff20;
          border-radius:9px;padding:10px;
          margin:6px 0 12px
        }
        .com-wrap small{opacity:.7}
      </style>

      <div class="com-wrap">
        <small>KARYA WARGA</small>
        <h2>Riwayat komisi</h2>

        <div class="com-row">
          ${button('Pesanan saya','list')}
          ${button('Butuh karya','create')}

          ${button('Tutup','close')}
        </div>

        <div data-com-body></div>
        <p data-com-status></p>
      </div>`;


    el.classList.add('ps-p-shell','com-dialog');
    el.setAttribute('role','dialog');
    el.setAttribute('aria-modal','true');
    el.setAttribute('aria-label','Riwayat komisi');

    document.body.appendChild(el);

    const body=el.querySelector('[data-com-body]');
    const status=el.querySelector('[data-com-status]');

    let current=null;
    let uid='';
    let isStaff=false;

    function message(t){
      status.textContent=t;
    }

    async function list(){
      current=null;
      const data=await API.get(base);

      uid=String(data.userId);
      isStaff=data.isStaff;

      body.innerHTML=`
        ${isStaff?button('Pusat sengketa','disputes'):''}

        ${data.items.map(o=>`
          <div class="com-card">
            <small>${esc(labels[o.status]||o.status)}</small>
            <h3>${esc(o.title)}</h3>

            <p>${String(o.buyer_id)===uid?'Pembeli':'Kreator'}
              · ${esc(String(o.buyer_id)===uid
                ?o.seller_name:o.buyer_name)}</p>

            <strong>${Number(o.price)} PSC</strong>

            <div class="com-row">
              <button data-com-id="${esc(o.id)}">
                Lihat detail
              </button>
            </div>
          </div>`).join('')||'<p>Belum ada pesanan.</p>'}`;
    }

    async function create(){
      const data=await API.get('/api/warga-market/stores');

      const stores=data.items.filter(
        s=>String(s.id)!==uid
      );

      body.innerHTML=`
        <h3>Butuh Karya</h3>
        <p>Ceritakan kebutuhan ke kreator pilihan lu. Ini permintaan penawaran, bukan pembelian.</p>
        ${preferredCreator&&!stores.some(s=>String(s.id)===preferredCreator)?'<p role="status">Kreator ini tidak tersedia untuk penawaran. Lu bisa memilih kreator lain.</p>':''}

        <form data-com-create>
          <label for="com-seller55">Pilih kreator</label>

          <select id="com-seller55" name="sellerId" required><option value="">Pilih toko</option>
            ${stores.map(s=>`
              <option value="${esc(s.id)}"${String(s.id)===preferredCreator?' selected':''}>
                ${esc(s.name)}
              </option>`).join('')}
          </select>

          <label for="com-title55">Judul kebutuhan</label>
          <input id="com-title55" name="title" required
            minlength="3" maxlength="80">

          <label for="com-brief55">Brief, format, hak pakai, dan tenggat</label>
          <textarea id="com-brief55" name="brief" placeholder="Contoh: poster 4:5, PNG + file edit, untuk satu channel RP" required
            minlength="10" maxlength="1000"
            rows="5"></textarea>

          <p style="font-size:12px">
            PSC belum dipotong sebelum penawaran disetujui.
          </p>

          <button type="submit" ${stores.length?'':'disabled'}>Minta penawaran</button>
        </form>`;
    }

    async function detail(id){
      const data=await API.get(
        base+'/detail/'+encodeURIComponent(id)
      );

      const o=current=data.order;
      const buyer=String(o.buyer_id)===uid;
      const seller=String(o.seller_id)===uid;

      const controls=[];

      if(seller && ['requested','quoted'].includes(o.status)){
        controls.push(button('Make Offer','quote'));
      }

      if(buyer && o.status==='quoted'){
        controls.push(button('Setujui dan bayar','accept'));
      }

      if(seller && ['working','revision'].includes(o.status)){
        controls.push(button('Deliver Result','deliver'));
      }

      if(buyer && o.status==='delivered'){
        controls.push(button('Complete Order','complete'));

        if(o.revision_count<o.revision_limit){
          controls.push(button('Request Revision','revision'));
        }
      }

      if(['requested','quoted'].includes(o.status)){
        controls.push(button('Cancel Order','cancel'));
      }

      if(['working','revision','delivered'].includes(o.status)){
        controls.push(button('Ajukan sengketa','dispute'));

        if(seller){
          controls.push(button('Refund Buyer','refund'));
        }
      }

      if(buyer && o.status==='completed'){
        controls.push(button('Write Review','review'));
      }

      if(isStaff && !buyer && !seller &&
         o.status==='disputed'){
        controls.push(button('Resolve Dispute','resolve'));
      }

      body.innerHTML=`
        <div class="com-card">
          <small>${esc(labels[o.status]||o.status)}</small>
          <h2>${esc(o.title)}</h2>
          <p style="white-space:pre-wrap">${esc(o.brief)}</p>

          <p>Price: ${Number(o.price)} PSC</p>
          <p>Escrow: ${Number(o.escrow)} PSC</p>
          <p>Revisions: ${o.revision_count}/${o.revision_limit}</p>

          <p>Deadline: ${
            o.deadline
              ?['requested','quoted'].includes(o.status)
                ?Math.round(o.deadline/86400000)+' hari'
                :new Date(o.deadline).toLocaleString('id-ID')
              :'Belum ditentukan'
          }</p>
        </div>

        ${o.delivery?`
          <div class="com-card">
            <h3>Delivery</h3>
            <p style="white-space:pre-wrap">${esc(o.delivery)}</p>
          </div>`:''}

        <div class="com-row">${controls.join('')}</div>

        <h3>Riwayat pesanan</h3>

        ${data.logs.map(l=>`
          <div class="com-card">
            <strong>${esc(l.action)}</strong>
            <p>${esc(l.note)}</p>
            <small>${
              new Date(l.created_at).toLocaleString('id-ID')
            }</small>
          </div>`).join('')}`;
    }

    async function disputes(){
      const data=await API.get(base+'/disputes');

      body.innerHTML=`
        <h3>Pusat sengketa</h3>
        ${data.items.map(o=>`
          <div class="com-card">
            <h3>${esc(o.title)}</h3>
            <p>${esc(o.dispute)}</p>
            <p>${Number(o.escrow)} PSC held</p>
            <button data-com-id="${esc(o.id)}">
              Inspect Order
            </button>
          </div>`).join('')||'<p>Tidak ada sengketa aktif.</p>'}`;
    }

    async function action(a){
      if(!current)return;

      const payload={id:current.id,action:a};

      if(a==='quote'){
        const p=prompt('Harga PSC','150');
        if(p===null)return;

        const d=prompt('Durasi pengerjaan (1-30 hari)','3');
        if(d===null)return;

        const r=prompt('Jumlah revisi (0-5)','2');
        if(r===null)return;

        payload.price=Number(p);
        payload.days=Number(d);
        payload.revisions=Number(r);

      }else if(['deliver','revision','dispute'].includes(a)){
        const note=prompt(
          a==='deliver'?'Hasil atau link penyerahan':
          a==='revision'?'Detail revisi':'Alasan sengketa'
        );

        if(note===null)return;
        payload.note=note;

      }else if(a==='accept'){
        if(!confirm(
          `Tahan ${current.price} PSC untuk pesanan ini?`
        ))return;

        payload.expectedUpdatedAt=current.updated_at;

      }else if(a==='review'){
        const rating=prompt('Rating (1-5)','5');
        if(rating===null)return;

        const comment=prompt('Review pesanan','');
        if(comment===null)return;

        await API.post(base+'/review',{
          id:current.id,
          rating:Number(rating),
          comment
        });

        message('Review dikirim.');
        return;

      }else if(a==='resolve'){
        const decision=prompt(
          'Keputusan: refund atau release'
        );

        if(!['refund','release'].includes(decision))return;

        const reason=prompt('Alasan keputusan admin');
        if(reason===null)return;

        if(!confirm('Konfirmasi penyelesaian sengketa?'))return;

        await API.post(base+'/resolve',{
          id:current.id,decision,reason
        });

        return list();

      }else if(['complete','refund','cancel'].includes(a)){
        const msg={
          complete:'Selesaikan pesanan dan bayar kreator?',
          refund:'Kembalikan seluruh escrow kepada pembeli?',
          cancel:'Batalkan pesanan ini?'
        };

        if(!confirm(msg[a]))return;
      }

      await API.post(base+'/action',payload);
      await detail(payload.id);
      message('Status pesanan diperbarui.');
    }

    async function run(fn){
      if(busy)return;

      busy=true;
      message('');

      try{
        await fn();
      }catch(e){
        message(e.message||'Operasi gagal.');
      }finally{
        busy=false;
      }
    }

    el.onclick=e=>{
      const id=e.target.closest('[data-com-id]');

      if(id)return run(()=>detail(id.dataset.comId));

      const b=e.target.closest('[data-com-action]');
      if(!b)return;

      const a=b.dataset.comAction;

      if(a==='close'){
        if(busy)return;
        el.remove();
        root=null;
        return;
      }

      run(()=>{
        if(a==='list')return list();
        if(a==='create')return create();
        if(a==='disputes')return disputes();
        return action(a);
      });
    };

    el.onsubmit=e=>{
      if(!e.target.matches('[data-com-create]'))return;

      e.preventDefault();

      const data=Object.fromEntries(new FormData(e.target));

      run(async()=>{
        const result=await API.post(base+'/create',data);
        await detail(result.id);
        message('Pesanan diajukan.');
      });
    };

    run(initial==='create'?create:list);
  }

  L.openCommissionCenter=open;

  const previous=C.Views.lapakwarga;
  const fallbackMarket=function(){
    const market=typeof previous==='function'?previous.apply(this,arguments):
      window.PunkCoreFallback?.getFallbackView('lapakwarga')||'';
    return `<section class="economyRongsok55">
      <small>JALUR KUSTOM</small><strong>Butuh karya sesuai brief?</strong>
      <small>Pilih kreator dan minta penawaran. PSC baru ditahan jika lu menyetujui penawaran.</small>
      <button type="button" data-open-commission="create">Minta penawaran ›</button>
      <button type="button" data-open-commission="list">Status pesanan ›</button>
    </section>`+market;
  };
  C.Views.lapakwarga=function(){
    return window.PunkFeature68 ? window.PunkFeature68.render('lapakwarga', fallbackMarket) : fallbackMarket();
  };

  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-open-commission]');
    if(target)open(target.dataset.openCommission,target.dataset.commissionCreator||'');
  });
})();
