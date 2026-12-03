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

  function defaultRenderLapak() {
    if (typeof L.applyActiveOsTheme === 'function') L.applyActiveOsTheme();

    var u = S.user || {};
    var tab = S.curTab.lapak || 'katalog';
    var catFilter = S.curTab.lpType || 'all';
    var allItems = typeof L.getMergedCatalogWithThemes === 'function'
      ? L.getMergedCatalogWithThemes()
      : (Array.isArray(S.catalog) ? S.catalog : []);

    var activeCatalog = allItems.filter(function (it) {
      return !it.isArchived;
    });
    var invInfo = typeof L.extractInvMap === 'function'
      ? L.extractInvMap()
      : { map: {}, order: [], totalCount: 0 };

    var header = '<section class="lp-head">' +
      '<div><span class="lp-muted">Dompet PSC</span><strong>' + C.esc(Number(u.psc || 0).toLocaleString('id-ID')) + ' PSC</strong></div>' +
      '<button type="button" class="lp-collab" data-act="lp-collab-sheet">+ Collab</button></section>' +
      '<div class="lp-tabs">' +
      '<button aria-pressed="' + (tab === 'katalog') + '" data-act="lp-tab" data-tab="katalog">Katalog (' + activeCatalog.length + ')</button>' +
      '<button aria-pressed="' + (tab === 'lemari') + '" data-act="lp-tab" data-tab="lemari">Lemari (' + invInfo.totalCount + ')</button></div>';

    var list = tab === 'lemari'
      ? invInfo.order.map(function (id) {
          var entry = invInfo.map[id];
          return L.resolveCatalogItem(id, entry && entry.meta);
        })
      : activeCatalog.filter(function (it) { return catFilter === 'all' || it.type === catFilter; });

    var filterBar = tab === 'katalog' ? '<div class="lp-filters">' +
      [['all','Semua'], ['theme','Tema'], ['border','Border'], ['skin','Skin'], ['gift','Gift']].map(function (pair) {
        return '<button aria-pressed="' + (catFilter === pair[0]) + '" data-act="lp-type" data-type="' + pair[0] + '">' + pair[1] + '</button>';
      }).join('') + '</div>' : '';

    var cards = list.map(function (it) {
      var ownedEntry = invInfo.map[String(it.id)];
      var ownedQty = ownedEntry ? ownedEntry.qty : 0;
      var owned = ownedQty > 0;
      var eq = L.isItemEquipped(u, it);
      var limited = L.isLimitedItem(it);
      var stockNum = it.isArchived ? 0 : L.getStockNum(it);
      var isOut = stockNum === 0;

      var status = it.isArchived ? 'Arsip' : (isOut ? 'Habis' : (limited ? 'Limited' : (stockNum > 0 ? 'Stok ' + stockNum : '')));
      var ownedLabel = eq ? 'Dipakai' : (owned ? 'Punya ' + ownedQty + 'x' : '');
      var typeText = {theme:'Tema OS',border:'Border',skin:'Skin',gift:'Gift'}[it.type] || it.type || 'Item';
      var creatorText = formatCreatorsLabel(it);

      return '<button type="button" class="lp-product" data-act="lp-detail" data-id="' + C.esc(it.id) + '">' +
        '<div class="lp-visual">' + C.renderItemVisual(it, 76, false) +
        (status ? '<span class="lp-stock">' + C.esc(status) + '</span>' : '') + '</div>' +
        '<div class="lp-name">' + C.esc(it.name) + '</div>' +
        '<div class="lp-muted">' + C.esc(typeText + ' · ' + (it.rarity || 'Rare')) + '</div>' +
        '<div class="lp-creator">' + C.esc(creatorText || 'Koleksi resmi') + '</div>' +
        '<div class="lp-price">' + (it.isArchived ? 'Tidak dijual' : C.esc(Number(it.price || 0).toLocaleString('id-ID')) + ' PSC') + '</div>' +
        (ownedLabel ? '<div class="lp-owned">' + C.esc(ownedLabel) + '</div>' : '') + '</button>';
    }).join('');

    return '<section class="lp-shop">' + header + filterBar + '<div class="lp-grid">' +
      (cards || '<p class="lp-empty">Belum ada item di sini.</p>') + '</div></section>';
  }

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
      var found = (S.market || []).find(function (x) { return String(x.id) === String(sid); });
      L.openShopItemDetail(found);
    } else if (act === 'lw-buy') {
      var buyId = t.getAttribute('data-id');
      var noteEl = document.getElementById('lw-buy-note');
      var buyNote = noteEl ? noteEl.value.trim() : '';
      var boughtItem = (S.market || []).find(function (x) { return String(x.id) === String(buyId); }) || {};
      t.disabled = true;
      t.textContent = 'Memproses Transaksi...';
      try {
        var bRes = await API.post('/api/warga-shop/buy', { itemId: buyId, note: buyNote });
        if (bRes.user) S.user = bRes.user;
        if (bRes.items) S.market = bRes.items;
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
          C.notify('Mas Raka', 'Lapak Warga', bRes.message || ('Transaksi berhasil! Cek PM Bot untuk kontak ' + sellerLabel + '.'));
        }
      } catch (err) {
        t.disabled = false;
        t.textContent = 'COBA BELI LAGI';
        C.notify('Mas Raka', 'Gagal Beli', err.message);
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
        C.notify('Mas Raka', 'Toko Diperbarui', 'Info & stok produk berhasil di-update!');
      } catch (err) {
        t.disabled = false;
        t.textContent = '💾 SIMPAN PERUBAHAN / RESTOCK';
        C.notify('Mas Raka', 'Gagal Update', err.message);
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
        C.notify('Mas Raka', 'Sundul Berhasil ⚡', 'Produk lo sekarang naik ke urutan paling atas etalase selama 12 jam!');
      } catch (err) {
        t.disabled = false;
        t.textContent = '⚡ SUNDUL KE ATAS ETALASE (15 PSC)';
        C.notify('Mas Raka', 'Gagal Sundul', err.message);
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
        C.notify('Mas Raka', 'Lapak Warga', 'Dagangan berhasil dihapus dari etalase.');
      } catch (err) {
        t.disabled = false;
        t.textContent = '🗑️ HAPUS DARI ETALASE';
        C.notify('Mas Raka', 'Gagal Hapus', err.message);
      }
    } else if (act === 'lw-save') {
      var title = (document.getElementById('lw-title').value || '').trim();
      var price = Number(document.getElementById('lw-price').value) || 0;
      var stock = parseInt(document.getElementById('lw-stock').value, 10);
      var category = document.getElementById('lw-cat').value;
      var description = (document.getElementById('lw-desc').value || '').trim();

      if (title.length < 3) {
        C.notify('Mas Raka', 'Validasi', 'Nama produk minimal 3 karakter cuy.');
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
        C.notify('Mas Raka', 'Lapak Warga', 'Produk "' + title + '" resmi masuk etalase!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'PAJANG DI ETALASE SEKARANG';
        C.notify('Mas Raka', 'Gagal Upload', err.message);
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
        C.notify('Mas Raka', 'Validasi', 'Isi nama item (min 3 huruf) dan pilih file desainnya dulu!');
        return;
      }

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

        await API.upload('/api/shop/collab-submit', cfd);
        L.pendingCollabFile = null;
        C.shut();
        C.notify('Mas Raka', 'Collab Diajukan! 🎨', 'Karya "' + cName + '"' + (partners.length ? ' (tim ' + (partners.length + 1) + ' kreator)' : '') + ' sudah dikirim ke Admin!');
      } catch (err) {
        t.disabled = false;
        t.textContent = '🚀 KIRIM PENGAJUAN KE ADMIN';
        C.notify('Mas Raka', 'Gagal Ajukan', err.message);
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
          C.notify('Mas Raka', 'Tema OS', nextThemeId ? (eqItem.name + ' diterapkan ke layar!') : 'Tema dikembalikan ke default.');
          return;
        }

        var eqRes = await API.post('/api/profile/equip', { type: eqType, itemId: payloadItemId });
        if (eqRes.user) S.user = eqRes.user;
        C.shut();
        C.refresh();
        C.notify('Mas Raka', 'Profil Updated', currentlyEquipped ? (eqItem.name + ' dilepas.') : (eqItem.name + ' dipasang!'));
      } catch (err) {
        t.disabled = false;
        C.notify('Mas Raka', 'Error', err.message);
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
        C.notify('Mas Raka', 'Saldo Kurang', 'Dompet lu lagi cosplay gurun Sahara.');
        return;
      }
      t.disabled = true;
      t.textContent = 'Memproses (' + buyQty + 'x)...';
      try {
        var res = await API.post('/api/shop/buy', { itemId: id, qty: buyQty });
        if (res.user) S.user = res.user;
        if (res.inv) S.inv = res.inv;
        if (res.catalog) S.catalog = res.catalog;
        C.shut();
        C.refresh();
        C.notify('Mas Raka', 'Lapak Rongsok', it.name + ' (' + buyQty + 'x) berhasil dibeli!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'Beli Sekarang (' + buyQty + 'x) · ' + totalCost + ' PSC';
        C.notify('Mas Raka', 'Gagal Beli', err.message);
      }
    } else if (act === 'lp-send-gift') {
      var gid = t.getAttribute('data-id');
      var git = L.resolveCatalogItem(gid);
      var to = (document.getElementById('lp-to').value || '').trim().replace(/^@?/, '@');
      var msg = (document.getElementById('lp-msg').value || '').trim();
      var anonEl = document.getElementById('lp-anon');
      var isAnon = !!(anonEl && anonEl.checked);

      if (to.length < 3) return C.notify('Mas Raka', 'Validasi', 'Masukkan @username penerima.');
      if ((S.user.psc || 0) < git.price) return C.notify('Mas Raka', 'Saldo Kurang', 'Saldo PSC lu belum cukup.');

      t.disabled = true;
      t.textContent = 'Mengirim...';
      try {
        var gRes = await API.post('/api/gift/send', { itemId: gid, toUsername: to, message: msg, anonymous: isAnon });
        S.user = gRes.user;
        C.shut();
        C.refresh();
        C.notify('Mas Raka', 'Gift Terkirim!', git.name + ' terkirim ke ' + to + '!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'Kirim Gift · ' + git.price + ' PSC';
        C.notify('Mas Raka', 'Gagal Kirim', err.message);
      }
    }
  });
})();
