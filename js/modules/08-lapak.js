(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;
  var L = window.PunkLapak = window.PunkLapak || {};

  function formatCreatorsLabel(it) {
    if (Array.isArray(it.creators) && it.creators.length > 1) {
      return '🤝 ' + it.creators.map(function (c) {
        return c.username ? ('@' + c.username) : (c.name || 'Warga');
      }).join(' × ');
    }
    if (it.creatorName) return 'by ' + it.creatorName;
    return '';
  }

  let warga62={owner:'',items:[],state:'idle'};
  const sourceOf62=i=>i.isCollab||i.is_collab||i.creatorName||(Array.isArray(i.creators)&&i.creators.length)?'collab':'official';
  const sourceNames62={official:'Official',collab:'Collab',warga:'Karya Warga'};
  async function loadWarga62(force=false){
    const owner=String(S.user?.id||'');
    if(!owner)return;
    if(warga62.owner!==owner)warga62={owner,items:[],state:'idle'};
    if(!force&&warga62.state!=='idle'||warga62.state==='loading')return;
    const request=warga62;request.state='loading';
    try{
      const r=await API.get('/api/shop');
      if(warga62!==request||owner!==String(S.user?.id||''))return;
      request.items=Array.isArray(r.items)?r.items:[];request.state='ready';
    }catch{request.state='error';}
    if(warga62===request&&owner===String(S.user?.id||'')&&S.curApp==='lapak')C.refresh();
  }
  function defaultRenderLapak(){
    const esc=C.esc,owned=L.extractInvMap(),mine=S.curTab.lapak==='lemari';
    const tab=S.curTab.lpType||'all',source=S.curTab.lpSource62||'all';
    const catalog=mine?owned.order.map(id=>L.resolveCatalogItem(id,owned.map[id].meta)).filter(Boolean):
      L.getMergedCatalogWithThemes().filter(x=>!x.isArchived&&x.id);
    if(!mine&&['all','warga'].includes(source)&&S.user?.id)loadWarga62();
    const label={warga:'Karya',gift:'Hadiah',theme:'Tema',skin:'Kartu',border:'Bingkai'};
    const tabs=(entries,key,act,prop)=>'<div class="vbar">'+entries.map(([id,name])=>
      '<button data-act="'+act+'" data-'+prop+'="'+esc(id)+'" aria-pressed="'+(key===id)+'">'+esc(name)+'</button>').join('')+'</div>';
    const warga=!mine&&['all','warga'].includes(source)&&warga62.owner===String(S.user?.id)?warga62.items.filter(i=>i?.id&&i.status==='open'&&Number(i.stock)!==0):[];
    const kinds=[...new Set([...catalog.map(i=>i.type),...(warga.length||source==='warga'?['warga']:[])].filter(Boolean))];
    const filter=!kinds.includes(tab)?'all':tab;
    const cards=catalog.filter(i=>(mine||source==='all'||source===sourceOf62(i))&&(filter==='all'||i.type===filter)).map(i=>{
      const stock=L.getStockNum(i),qty=owned.map[String(i.id)]?.qty||0;
      const status=mine?(L.isItemEquipped(S.user,i)?'Terpasang':'Dimiliki × '+qty):
        (stock===0?'Habis':Number(i.price||0).toLocaleString('id-ID')+' PSC');
      return '<button data-act="lp-detail" data-price="'+Number(i.price||0)+'" data-available="'+(mine?!!L.isItemEquipped(S.user,i):stock!==0)+'" data-id="'+esc(i.id)+'" data-keyword="'+esc([i.name,i.creatorName,label[i.type]||i.type].join(' ').toLowerCase())+'">'+
        '<div class="vart">'+C.renderItemVisual(i,76,false)+'</div><b>'+esc(i.name)+'</b><small>'+esc(sourceNames62[sourceOf62(i)]+' · '+(label[i.type]||i.type||'Koleksi')+(formatCreatorsLabel(i)?' · '+formatCreatorsLabel(i):''))+
        (mine?'':stock>0?' · Sisa '+stock:'')+'</small><strong>'+esc(status)+'</strong></button>';
    }).join('')+((filter==='all'||filter==='warga')?warga.map(i=>{
      const media=String(i.image_url||i.imageUrl||'');
      return '<button data-act="lw-detail" data-id="'+esc(i.id)+'" data-price="'+Number(i.price||0)+'" data-available="true" data-keyword="'+esc([i.title,i.seller_name,i.category,'karya warga'].join(' ').toLowerCase())+'"><div class="vart">'+(media&&!/\.webm(?:$|\?)/i.test(media)?'<img loading="lazy" alt="" src="'+esc(API.assetUrl(media))+'">':'<span>Preview</span>')+'</div><b>'+esc(i.title)+'</b><small>Karya Warga · '+esc(i.seller_name||'Kreator')+' · '+esc(i.category||'Karya')+'</small><strong>'+Number(i.price||0).toLocaleString('id-ID')+' PSC</strong></button>';
    }).join(''):'');
    const wargaState=!mine&&['all','warga'].includes(source)?warga62.state:'';
    return '<section class="vshop"><div class="shop42"><small>DOMPET</small><h3>'+Number(S.user?.psc||0).toLocaleString('id-ID')+' PSC</h3><button data-act="app" data-id="kas">Riwayat ↗</button></div>'+
      tabs([['katalog','Katalog'],['lemari','Koleksiku · '+owned.totalCount]],mine?'lemari':'katalog','lp-tab','tab')+
      (mine?'<div class="economyRongsok55"><strong>Benda milik lu</strong><small>Buka detail untuk cek pajangan atau sumber barang. Hadiah eksklusif terpisah.</small><button data-w41="bag">Koleksi permanen &amp; eksklusif ›</button></div>':'<div class="economyRongsok55"><strong>Rongsok resmi</strong><small>Lihat detail dulu: fungsi, seri, ketersediaan, dan total PSC.</small><button data-open-gift-studio>Hadiah &amp; kemasan ›</button></div>')+
      (mine?'':tabs([['all','Semua'],...Object.entries(sourceNames62)],source,'lp-source62','source')+
        '<div class="economyRongsok55"><strong>Kreator</strong><button data-act="lp-collab-sheet">Ajukan collectible ›</button><button data-act="lp-submissions62">Status kurasi ›</button></div>')+
      (wargaState==='loading'?'<p role="status">Memuat Karya Warga…</p>':wargaState==='error'?'<button data-act="lp-retry62">Karya Warga belum termuat · Coba lagi</button>':'')+
      '<input type="search" data-find-item aria-label="Cari benda" placeholder="Cari barang atau kreator">'+
      '<div class="stock4"><label><input type="checkbox" data-stock4> '+(mine?'Terpasang':'Tersedia')+'</label><select aria-label="Urutkan benda" data-sort4><option value="base">Urutkan</option><option value="az">Nama A–Z</option><option value="low">Harga terendah</option><option value="high">Harga tertinggi</option></select></div>'+
      tabs([['all','Semua jenis'],...kinds.map(k=>[k,label[k]||k])],filter,'lp-type','type')+
      '<div class="vshelf">'+cards+'</div><p data-empty-item '+(cards?'hidden':'')+'>Belum ada benda yang cocok.</p></section>';
  }
  function refine(e){
    if(!e.target.matches('[data-find-item],[data-stock4],[data-sort4]'))return;
    const root=e.target.closest('.vshop'),q=root.querySelector('[data-find-item]').value.trim().toLowerCase();
    const only=root.querySelector('[data-stock4]').checked,sort=root.querySelector('[data-sort4]').value;
    const cards=[...root.querySelectorAll('[data-keyword]')];
    cards.forEach((b,i)=>{b.dataset.pos??=String(i);b.hidden=!b.dataset.keyword.includes(q)||(only&&b.dataset.available!=='true')});
    cards.sort((a,b)=>sort==='az'?a.dataset.keyword.localeCompare(b.dataset.keyword,'id'):
      sort==='base'?a.dataset.pos-b.dataset.pos:(sort==='low'?1:-1)*(a.dataset.price-b.dataset.price));
    root.querySelector('.vshelf').append(...cards);
    root.querySelector('[data-empty-item]').hidden=cards.some(b=>!b.hidden);
  }
  document.addEventListener('input',refine);
  document.addEventListener('change',refine);
  C.Views.lapak = (typeof L.renderLapak === 'function') ? L.renderLapak : defaultRenderLapak;
  if (typeof L.renderLapakWarga === 'function') {
    C.Views.lapakwarga = L.renderLapakWarga;
  }

  if (window.__punkLapakBound) return;
  window.__punkLapakBound = true;

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'lp-tab') {
      S.curTab.lapak = t.getAttribute('data-tab');
      C.refresh();
    } else if (act === 'lp-source62') {
      S.curTab.lpSource62=t.dataset.source;S.curTab.lpType='all';C.refresh();
    } else if (act === 'lp-retry62') {
      await loadWarga62(true);
    } else if (act === 'lp-submissions62') {
      const uid=String(S.user?.id||'');
      try{
        const r=await API.get('/api/shop/collab-submissions');
        if(uid!==String(S.user?.id||'')||!t.isConnected)return;
        C.sheet('<h2>Status kurasi</h2>'+(r.items||[]).map(i=>'<div class="grp"><b>'+C.esc(i.name)+'</b><small> · '+C.esc(({pending:'Menunggu staf',approved:'Disetujui',rejected:'Ditolak'})[i.status]||'Status belum tersedia')+' · '+C.esc(i.id)+'</small></div>').join('')+((r.items||[]).length?'':'<p>Belum ada collectible yang diajukan.</p>'));
      }catch(err){if(uid===String(S.user?.id||''))C.notify('PUNKSHIT','Status kurasi',err.message);}
    } else if (act === 'lp-type') {
      S.curTab.lpType = t.getAttribute('data-type');
      C.refresh();
    } else if (act === 'lw-tab') {
      S.curTab.lapakwarga = t.getAttribute('data-tab');
      C.refresh();
    } else if (act === 'lw-cat') {
      S.curTab.lwCat = t.getAttribute('data-cat');
      C.refresh();
    } else if (act === 'lw-new-sheet') {
      L.openNewShopItemSheet();
    } else if (act === 'lp-collab-sheet') {
      L.openCollabSubmitSheet();
    } else if (act === 'lw-detail') {
      var sid = t.getAttribute('data-id');
      var found = [...(S.market || []),...(warga62.owner===String(S.user?.id)?warga62.items:[])].find(function (x) { return String(x.id) === String(sid); });
      L.openShopItemDetail(found);
    } else if (act === 'lw-buy') {
      var buyer62=String(S.user?.id||'');
      var buyId = t.getAttribute('data-id');
      var noteEl = document.getElementById('lw-buy-note');
      var buyNote = noteEl ? noteEl.value.trim() : '';
      var boughtItem = [...(S.market || []),...(warga62.owner===String(S.user?.id)?warga62.items:[])].find(function (x) { return String(x.id) === String(buyId); }) || {};
      t.disabled = true;
      t.textContent = 'Memproses Transaksi...';
      try {
        var bRes = await API.post('/api/warga-shop/buy', { itemId: buyId, note: buyNote });
        if(buyer62!==String(S.user?.id||''))return;
        if (bRes.user) S.user = bRes.user;
        if (bRes.items) { S.market = bRes.items; if(warga62.owner===buyer62)warga62.items=bRes.items; }
        if (bRes.orders) S.marketOrders = bRes.orders;
        C.shut();
        C.refresh();

        var sellerUsn = (bRes.sellerUsername || boughtItem.seller_username || boughtItem.sellerUsername || '').replace(/^@/, '');
        var sellerLabel = sellerUsn ? ('@' + sellerUsn) : (boughtItem.seller_name || 'Pelapak');

        if (sellerUsn) {
          C.sheet(
            '<h2>✅ Pembelian Berhasil!</h2>' +
            '<p class="sub">Detail transaksi sudah dikirim ke <b>PM Bot</b>. Silakan hubungi penjual <b>@' + C.esc(sellerUsn) + '</b> untuk serah-terima item/jasa.</p>' +
            '<button class="btn" onclick="if(window.Telegram&&window.Telegram.WebApp){window.Telegram.WebApp.openTelegramLink(\'https://t.me/' + C.esc(sellerUsn) + '\')}else{window.open(\'https://t.me/' + C.esc(sellerUsn) + '\',\'_blank\')}">💬 CHAT PENJUAL (@' + C.esc(sellerUsn).toUpperCase() + ')</button>' +
            '<button class="btn b2" data-act="shut">TUTUP</button>'
          );
        } else {
          C.notify('PUNKSHIT', 'Lapak Warga', bRes.message || ('Transaksi berhasil! Cek PM Bot untuk kontak ' + sellerLabel + '.'));
        }
      } catch (err) {
        t.disabled = false;
        t.textContent = 'COBA BELI LAGI';
        C.notify('PUNKSHIT', 'Gagal Beli', err.message);
      }
    } else if (act === 'lw-edit-save') {
      var edId = t.getAttribute('data-id');
      var edTitle = (document.getElementById('lw-ed-title').value || '').trim();
      var edPrice = Number(document.getElementById('lw-ed-price').value) || 1;
      var edStock = parseInt(document.getElementById('lw-ed-stock').value, 10);
      var edDesc = (document.getElementById('lw-ed-desc').value || '').trim();

      t.disabled = true;
      t.textContent = 'Menyimpan...';
      try {
        var eRes = await API.post('/api/warga-shop/edit', {
          itemId: edId,
          title: edTitle,
          price: edPrice,
          stock: Number.isNaN(edStock) ? 1 : edStock,
          description: edDesc
        });
        if (eRes.items) S.market = eRes.items;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Toko Diperbarui', 'Info & stok produk berhasil di-update!');
      } catch (err) {
        t.disabled = false;
        t.textContent = '💾 SIMPAN PERUBAHAN / RESTOCK';
        C.notify('PUNKSHIT', 'Gagal Update', err.message);
      }
    } else if (act === 'lw-boost') {
      var bstId = t.getAttribute('data-id');
      t.disabled = true;
      t.textContent = 'Menyundul...';
      try {
        var bstRes = await API.post('/api/warga-shop/boost', { itemId: bstId });
        if (bstRes.user) S.user = bstRes.user;
        if (bstRes.items) S.market = bstRes.items;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Sundul Berhasil ⚡', 'Produk lo sekarang naik ke urutan paling atas etalase selama 12 jam!');
      } catch (err) {
        t.disabled = false;
        t.textContent = '⚡ SUNDUL KE ATAS ETALASE (15 PSC)';
        C.notify('PUNKSHIT', 'Gagal Sundul', err.message);
      }
    } else if (act === 'lw-delete') {
      var delId = t.getAttribute('data-id');
      t.disabled = true;
      t.textContent = 'Menghapus...';
      try {
        var dRes = await API.post('/api/warga-shop/delete', { itemId: delId });
        if (dRes.items) S.market = dRes.items;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Lapak Warga', 'Dagangan berhasil dihapus dari etalase.');
      } catch (err) {
        t.disabled = false;
        t.textContent = '🗑️ HAPUS DARI ETALASE';
        C.notify('PUNKSHIT', 'Gagal Hapus', err.message);
      }
    } else if (act === 'lw-save') {
      var title = (document.getElementById('lw-title').value || '').trim();
      var price = Number(document.getElementById('lw-price').value) || 0;
      var stock = parseInt(document.getElementById('lw-stock').value, 10);
      var category = document.getElementById('lw-cat').value;
      var description = (document.getElementById('lw-desc').value || '').trim();

      if (title.length < 3) {
        C.notify('PUNKSHIT', 'Validasi', 'Nama produk minimal 3 karakter cuy.');
        return;
      }

      t.disabled = true;
      t.textContent = 'Mengunggah ke Etalase...';
      try {
        var fd = new FormData();
        fd.append('title', title);
        fd.append('price', String(price));
        fd.append('stock', String(Number.isNaN(stock) ? 1 : stock));
        fd.append('category', category);
        fd.append('description', description);
        if (L.pendingShopFile) fd.append('media', L.pendingShopFile);

        var upRes = await API.upload('/api/shop', fd);
        L.pendingShopFile = null;
        if (upRes && upRes.items) {
          S.market = upRes.items;
          S.marketOrders = upRes.orders || S.marketOrders;
        } else {
          var listRes = await API.get('/api/shop');
          S.market = listRes.items || [];
          S.marketOrders = listRes.orders || [];
        }
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Lapak Warga', 'Produk "' + title + '" resmi masuk etalase!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'PAJANG DI ETALASE SEKARANG';
        C.notify('PUNKSHIT', 'Gagal Upload', err.message);
      }
    } else if (act === 'lp-collab-send') {
      var cType = document.getElementById('col-type').value;
      var cPrice = Number(document.getElementById('col-price').value) || 150;
      var cName = (document.getElementById('col-name').value || '').trim();
      var cDesc = (document.getElementById('col-desc').value || '').trim();
      var p1 = (document.getElementById('col-partner-1') && document.getElementById('col-partner-1').value || '').trim();
      var p2 = (document.getElementById('col-partner-2') && document.getElementById('col-partner-2').value || '').trim();
      var partners = [p1, p2].filter(Boolean);

      if (cName.length < 3 || !L.pendingCollabFile) {
        C.notify('PUNKSHIT', 'Validasi', 'Isi nama item (min 3 huruf) dan pilih file desainnya dulu!');
        return;
      }

      var submitting62=String(S.user?.id||'');
      t.disabled = true;
      t.textContent = 'Mengirim Pengajuan...';
      try {
        var cfd = new FormData();
        cfd.append('type', cType);
        cfd.append('price', String(cPrice));
        cfd.append('name', cName);
        cfd.append('desc', cDesc);
        cfd.append('partners', JSON.stringify(partners));
        cfd.append('media', L.pendingCollabFile);

        var submitted = await API.upload('/api/shop/collab-submit', cfd);
        if(submitting62!==String(S.user?.id||'')||!t.isConnected)return;
        L.pendingCollabFile = null;
        C.shut();
        C.notify('PUNKSHIT', 'Collab Diajukan! 🎨', 'Karya "' + cName + '"' + (partners.length ? ' (tim ' + (partners.length + 1) + ' kreator)' : '') + ' menunggu kurasi staf. Ref: ' + (submitted.id||'cek Status kurasi'));
      } catch (err) {
        t.disabled = false;
        t.textContent = '🚀 KIRIM PENGAJUAN KE ADMIN';
        C.notify('PUNKSHIT', 'Gagal Ajukan', err.message);
      }
    } else if (act === 'lp-detail') {
      var itemId = t.getAttribute('data-id');
      var invInfo = L.extractInvMap();
      var entry = invInfo.map[String(itemId)];
      L.openItemDetail(L.resolveCatalogItem(itemId, entry && entry.meta));
    } else if (act === 'lp-equip-toggle') {
      var eqId = t.getAttribute('data-id');
      var eqItem = L.resolveCatalogItem(eqId);
      if (!eqItem) return;
      var currentlyEquipped = L.isItemEquipped(S.user, eqItem);
      var eqType = eqItem.type === 'gift' ? 'pin' : eqItem.type;
      var payloadItemId = eqItem.type === 'gift' ? eqItem.id : (currentlyEquipped ? null : eqItem.id);

      t.disabled = true;
      try {
        if (eqItem.type === 'theme') {
          var nextThemeId = currentlyEquipped ? '' : eqItem.id;
          var thRes = await API.post('/api/profile/equip', {
            type: 'theme',
            itemId: nextThemeId || null
          });

          if (!thRes || !thRes.user) {
            throw new Error('Tema belum terkonfirmasi oleh server.');
          }

          S.user = thRes.user;

          try {
            if (S.user.id) {
              var key = 'punk_os_theme_' + String(S.user.id);

              if (nextThemeId) {
                localStorage.setItem(key, nextThemeId);
              } else {
                localStorage.removeItem(key);
              }
            }
          } catch (_) {}

          L.applyActiveOsTheme();
          C.shut();
          C.refresh();
          C.notify('PUNKSHIT', 'Tema OS', nextThemeId ? (eqItem.name + ' diterapkan ke layar!') : 'Tema dikembalikan ke default.');
          return;
        }

        var eqRes = await API.post('/api/profile/equip', { type: eqType, itemId: payloadItemId });
        if (eqRes.user) S.user = eqRes.user;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Profil Updated', currentlyEquipped ? (eqItem.name + ' dilepas.') : (eqItem.name + ' dipasang!'));
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Error', err.message);
      }
    } else if (act === 'lp-toggle-send') {
      var box = document.getElementById('lp-send-box');
      if (box) box.hidden = !box.hidden;
    } else if (act === 'lp-buy') {
      var id = t.getAttribute('data-id');
      var it = L.resolveCatalogItem(id);
      var qtyEl = document.getElementById('lp-qty-val');
      var buyQty = qtyEl ? Math.max(1, Number(qtyEl.textContent) || 1) : 1;
      var totalCost = (Number(it.price) || 0) * buyQty;

      if ((S.user.psc || 0) < totalCost) {
        C.notify('PUNKSHIT', 'Saldo Kurang', 'Saldo PSC belum cukup untuk jumlah ini.');
        return;
      }
      if(!await window.ask49('Beli '+it.name+'?',buyQty+' × '+Number(it.price)+' PSC\nTotal · '+totalCost+' PSC\nSisa saldo · '+(Number(S.user.psc||0)-totalCost)+' PSC','Beli')||!t.isConnected)return;
      t.disabled = true;
      t.textContent = 'Memproses (' + buyQty + 'x)...';
      try {
        var res = await API.post('/api/shop/buy', { requestId:C.checkoutId(t,[id,buyQty]), itemId: id, qty: buyQty });
        if (res.user) S.user = res.user;
        if (res.inv) S.inv = res.inv;
        if (res.catalog) S.catalog = res.catalog;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Lapak Rongsok', it.name + ' (' + buyQty + 'x) berhasil dibeli!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'Beli Sekarang (' + buyQty + 'x) · ' + totalCost + ' PSC';
        C.notify('PUNKSHIT', 'Gagal Beli', err.message);
      }
    } else if (act === 'lp-send-gift') {
      var gid = t.getAttribute('data-id');
      var git = L.resolveCatalogItem(gid);
      var to = (document.getElementById('lp-to').value || '').trim().replace(/^@?/, '@');
      var msg = (document.getElementById('lp-msg').value || '').trim();
      var anonEl = document.getElementById('lp-anon');
      var isAnon = !!(anonEl && anonEl.checked);

      if (to.length < 3) return C.notify('PUNKSHIT', 'Validasi', 'Masukkan @username penerima.');
      if ((S.user.psc || 0) < git.price) return C.notify('PUNKSHIT', 'Saldo Kurang', 'Saldo PSC lu belum cukup.');

      if(!await window.ask49('Kirim '+git.name+'?',to+'\n'+(isAnon?'Anonim':'Dengan nama')+' · '+git.price+' PSC','Kirim')||!t.isConnected)return;
      t.disabled = true;
      t.textContent = 'Mengirim...';
      try {
        var gRes = await API.post('/api/gift/send', { requestId:C.checkoutId(t,[gid,to,msg,isAnon]), itemId: gid, toUsername: to, message: msg, anonymous: isAnon });
        S.user = gRes.user;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Gift Terkirim!', git.name + ' terkirim ke ' + to + '!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'Kirim Gift · ' + git.price + ' PSC';
        C.notify('PUNKSHIT', 'Gagal Kirim', err.message);
      }
    }
  });
})();
