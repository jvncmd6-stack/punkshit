(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var profileRequest = 0;

  function resolvePublicTitle(u) {
    return window.PunkIDMod.resolveProfileTitle(u);
  }

  function renderPublicCard(u, itemCount) {
    var dg = (u.memberNo || 'ID belum tersedia').replace('PSK-', '');
    var rk = resolvePublicTitle(u);
    var skinItem = u.equippedSkinId ? C.findItem(u.equippedSkinId) : null;
    var skinCls = skinItem && skinItem.skinClass ? ' ' + skinItem.skinClass : '';

    return (
      '<div class="flip" data-act="pid-flip" role="button" tabindex="0" style="margin:12px 0">' +
        '<div class="cd">' +
          '<div class="fc' + skinCls + '">' +
            '<div class="cr"><b class="br">PUNKSHIT.OS</b><span>' + C.esc(rk.display) + '</span></div>' +
            '<div class="cr">' +
              '<div style="display:flex;align-items:center;gap:10px">' +
                C.renderAvatar(u, 'mini') +
                '<div style="text-align:left"><div style="font-weight:700;font-size:15px">' + C.esc(u.name) + '</div><small style="opacity:.8">' + (u.username ? '@' + C.esc(u.username) : C.esc(u.memberNo)) + '</small></div>' +
              '</div>' +
              '<span style="font-size:20px;opacity:.85">)))</span>' +
            '</div>' +
            '<div>' +
              '<div class="cn">PSK ' + C.esc(dg) + ' •••• ••••</div>' +
              '<div class="cr"><b>' + C.esc(u.presence || '☕ Nongki Dulu') + '</b><small>WARGA MARKAS</small></div>' +
            '</div>' +
          '</div>' +
          '<div class="fc fb">' +
            '<div class="mag"></div>' +
            '<div class="sig">' + C.esc(u.name) + '</div>' +
            '<div class="stt">' +
              '<div><b>' + (u.cred || 0) + '</b>Cred</div>' +
              '<div><b>' + (itemCount || 0) + '</b>Item</div>' +
            '</div>' +
            '<div class="tn">Kartu warga · Ketuk untuk membalik</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openTransferPscSheet(targetUid, targetName) {
    var myBal = S.user ? (S.user.psc || 0) : 0;
    C.sheet(
      '<h2>Transfer PSC</h2>' +
      '<p class="sub">Kirim saldo PSC ke <b>' + C.esc(targetName) + '</b> (Saldo kamu: <b>' + myBal + ' PSC</b>).</p>' +
      '<label>NOMINAL PSC (MIN. 10)</label>' +
      '<input id="tf-amt" type="number" min="10" max="5000" value="50">' +
      '<label>PESAN / CATATAN (OPSIONAL)</label>' +
      '<input id="tf-note" maxlength="60" placeholder="Buat jajan di Lapak Rongsok...">' +
      '<button class="btn" data-act="wg-tf-submit" data-uid="' + C.esc(targetUid) + '">KIRIM PSC SEKARANG</button>'
    );
  }

  function openSendGiftSheet(targetUid, targetName) {
    // Legacy inventory gift transfer remains available.
    var inv = S.inv || [];
    if (!inv.length) {
      return C.sheet(
        '<h2>Kirim hadiah</h2>' +
        '<p class="sub">Gudang barang kamu masih kosong. Beli item dulu di Lapak Rongsok!</p>' +
        '<button class="btn b2" data-act="shut">TUTUP</button>'
      );
    }

    var optionsHtml = inv.map(function (entry) {
      var it = C.findItem(entry.itemId);
      var label = it ? (it.name + ' [' + (it.rarity || 'Rare') + ']') : entry.itemId;
      return '<option value="' + entry.id + '">' + C.esc(label) + '</option>';
    }).join('');

    C.sheet(
      '<h2>Kirim hadiah ke ' + C.esc(targetName) + '</h2>' +
      '<p class="sub">Pilih item dari gudang kamu untuk dihadiahkan (dapat +2 Street Cred!).</p>' +
      '<label>PILIH ITEM DARI GUDANG</label>' +
      '<select id="gf-inv-id">' + optionsHtml + '</select>' +
      '<label>UCAPAN HADIAH (OPSIONAL)</label>' +
      '<input id="gf-note" maxlength="60" placeholder="Hadiah spesial buat lo...">' +
      '<label style="display:flex;align-items:center;gap:9px;cursor:pointer;margin:6px 0 10px;text-transform:none;letter-spacing:0;font-size:13px;color:var(--ink)">' +
        '<input type="checkbox" id="gf-anon" style="width:18px;height:18px;min-height:auto;margin:0;accent-color:var(--yel)">' +
        '<span>🕵️ Kirim sebagai Anonim (Sembunyikan nama gue)</span>' +
      '</label>' +
      '<button class="btn" data-act="wg-gift-submit" data-uid="' + C.esc(targetUid) + '">KIRIM HADIAH</button>'
    );
  }

  window.openWargaProfile = async function (targetIdOrUsn) {
    if (!targetIdOrUsn) return;
    if (S.user && (String(S.user.id) === String(targetIdOrUsn) || (S.user.username && S.user.username.toLowerCase() === String(targetIdOrUsn).toLowerCase()))) {
      C.shut();
      C.openApp('gue');
      return;
    }

    var request = ++profileRequest;
    var owner = String(S.user?.id || '');

    C.sheet('<div data-lp-request="' + request +
      '" style="padding:28px;text-align:center;color:var(--mut)">Memuat profil warga...</div>');

    function current() {
      return request === profileRequest &&
        owner === String(S.user?.id || '') &&
        Boolean(document.querySelector(
          '#sh.open [data-lp-request="' + request + '"]'
        ));
    }

    try {
      var res = await API.get('/api/users/profile/' + encodeURIComponent(targetIdOrUsn));
      if (!current()) return;
      var u = res.user;
      if (!u || !u.id) throw new Error('Profil tidak tersedia.');
      const uid=C.esc(u.id), name=C.esc(u.name);
      const actions='<div class="pid62-public-action">'+
        '<button class="btn b2" data-open-post-office data-peer="'+uid+'">Kirim surat</button>'+
        '<button class="btn b2" data-act="wg-gift-open" data-uid="'+uid+'" data-name="'+name+'">Kirim hadiah</button></div>';
      const menu='<details class="pid65-more"><summary aria-label="Aksi lain" title="Aksi lain"><span aria-hidden="true">•••</span></summary>'+
        '<div class="pid65-menu">'+
        '<button data-open-showcase data-author="'+uid+'">Portofolio</button>'+
        '<button data-open-connections data-peer="'+uid+'">Relasi</button>'+
        (u.username?'<button data-duo55="'+C.esc(u.username)+'">Ajak main</button>':'')+
        '<button data-act="wg-sapa" data-uid="'+uid+'" data-name="'+name+'">Sapa</button>'+
        '<button data-act="wg-tf-open" data-uid="'+uid+'" data-name="'+name+'">Transfer PSC</button>'+
        '<details><summary>Kartu PunkID</summary>'+renderPublicCard(u,res.itemCount)+'</details>'+
        '</div></details>';
      C.sheet('<div class="pid62 pid62-public">'+window.PunkIDMod.hero62(u,false,actions,menu)+
        window.PunkIDMod.publicBody64(u)+
        '<div class="lp-public-companion" data-lp-companion hidden data-companion-owner="'+uid+'"></div></div>');

    } catch (err) {
      if (!current()) return;
      C.sheet(
        '<h2>Profil tidak tersedia</h2>' +
        '<p class="sub">' + C.esc(err.message) + '</p>' +
        '<button class="btn b2" data-act="shut">TUTUP</button>'
      );
    }
  };

  window.addEventListener?.('keydown',function(e){
    if(e.key!=='Escape')return;
    const menu=e.target.closest?.('.pid65-more[open]');
    if(!menu)return;
    e.stopPropagation();e.preventDefault();menu.open=false;menu.querySelector('summary')?.focus();
  },true);
  document.addEventListener('click',function(e){
    if(!e.target.closest('.pid65-more'))document.querySelectorAll('.pid65-more[open]').forEach(menu=>menu.open=false);
  });

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');

    if (act === 'wg-tf-open') {
      openTransferPscSheet(t.getAttribute('data-uid'), t.getAttribute('data-name'));
    } else if (act === 'wg-tf-submit') {
      var uid = t.getAttribute('data-uid');
      var amt = Number(document.getElementById('tf-amt').value) || 0;
      var note = (document.getElementById('tf-note').value || '').trim();
      if(!Number.isSafeInteger(amt)||amt<=0)return C.notify('PUNKSHIT','Transfer','Masukkan jumlah PSC yang valid.');
      if(!confirm('Transfer '+amt+' PSC ke ID '+uid+'?'))return;
      t.disabled = true;
      try {
        var res = await API.post('/api/social/transfer-psc', { targetUserId: uid, amount: amt, note: note });
        if (res.user) S.user = res.user;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Transfer Berhasil', res.message);
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Gagal Transfer', err.message);
      }
    } else if (act === 'wg-gift-open') {
      openSendGiftSheet(t.getAttribute('data-uid'), t.getAttribute('data-name'));
    } else if (act === 'wg-gift-submit') {
      var gUid = t.getAttribute('data-uid');
      var invId = Number(document.getElementById('gf-inv-id').value);
      var gNote = (document.getElementById('gf-note').value || '').trim();
      var anonEl = document.getElementById('gf-anon');
      var isAnon = !!(anonEl && anonEl.checked);
      const item=document.getElementById('gf-inv-id').selectedOptions[0];
      if(!item||!invId)return C.notify('PUNKSHIT','Hadiah','Pilih hadiah terlebih dahulu.');
      if(!confirm('Kirim '+item.textContent.trim()+' dari koleksimu ke ID '+gUid+'?'))return;
      t.disabled = true;
      try {
        var gRes = await API.post('/api/social/send-gift', {
          targetUserId: gUid,
          invId: invId,
          note: gNote,
          anonymous: isAnon
        });
        if (gRes.user) S.user = gRes.user;
        if (gRes.inv) S.inv = gRes.inv;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Hadiah terkirim', gRes.message);
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Gagal Kirim', err.message);
      }
    }
  });
})();
