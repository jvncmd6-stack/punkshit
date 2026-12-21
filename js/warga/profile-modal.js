(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var profileRequest = 0;

  function resolvePublicTitle(u) {
    return window.PunkIDMod.resolveProfileTitle(u);
  }

  function renderPublicSpotify(url) {
    return window.PunkIDMod.renderSpotifyCard(url);
  }

  function renderPublicGifts(u) {
    var ids = Array.isArray(u.pinnedGifts) ? u.pinnedGifts : (u.pinnedGiftId ? [u.pinnedGiftId] : []);
    if (!ids.length) return '';
    var badges = ids.map(function (gid) {
      var it = C.findItem(gid);
      if (!it && Array.isArray(u.pinnedGiftItems)) {
        it = u.pinnedGiftItems.find(function (x) { return String(x.id) === String(gid); });
      }
      if (!it) return '';
      var isLim = it.isLimited || it.isArchived || String(it.rarity || '').toLowerCase().indexOf('limited') !== -1;
      return (
        '<div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 5px;' +
                    'background:rgba(255,255,255,.07);border:1px solid ' + (isLim ? 'rgba(255,214,51,.38)' : 'rgba(255,255,255,.12)') + ';border-radius:999px">' +
          C.renderItemVisual(it, 18, false) +
          '<span style="font-size:11px;font-weight:600;color:#f5f5f7">' + C.esc(it.name) + '</span>' +
          (isLim ? '<span class="lim-tag">✦ LIMITED</span>' : '') +
        '</div>'
      );
    }).filter(Boolean);
    return badges.length ? '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:10px">' + badges.join('') + '</div>' : '';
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
      var rk = resolvePublicTitle(u);
      var bannerStyle = u.bannerUrl
        ? 'background-image:url(\'' + C.esc(API.assetUrl(u.bannerUrl)) + '\');background-size:cover;background-position:center'
        : 'background:radial-gradient(circle at 25% 20%,#8FC7FF,transparent 55%),linear-gradient(135deg,#176BFF,#0b2a6e)';
      var roleBadge = (u.role && u.role !== 'member') ? '<span class="role-tag">' + C.esc(u.role) + '</span>' : '';

      C.sheet(
        '<div class="pc id42 lp-profile lp-public-profile" data-living-member="' + C.esc(u.id) + '" style="margin-bottom:12px;overflow:visible">' +
          '<div class="cv" style="'+(u.bannerUrl?bannerStyle:'')+'"><span>PUNKSHIT &nbsp; / &nbsp; ID</span><span>'+C.esc(u.memberNo||'')+'</span></div>'+
          '<div class="pb"><div class="identity42"><div class="portrait43"><div class="av-slot">'+C.renderAvatar(u,'full')+'</div></div>'+
          '<div class="name42"><div class="nm">'+C.esc(u.name)+' '+roleBadge+'</div>'+
          '<div class="hd">'+(u.username?'@'+C.esc(u.username):'')+'</div><span class="title42">'+C.esc(rk.display)+'</span></div></div>'+
          (u.bio ? '<p class="bio">' + C.esc(u.bio) + '</p>' : '') +
            renderPublicGifts(u) +
            (u.spotifyUrl ? renderPublicSpotify(u.spotifyUrl) : '') +
            '<div class="lp-public-companion" data-lp-companion hidden data-companion-owner="' +
              C.esc(u.id) + '"></div>' +
          '</div>' +
        '</div>' +
        '<div class="lp-social-actions">' +
        '<button class="btn b2" data-open-showcase data-author="' + C.esc(u.id) + '">Portofolio</button>' +
        '<button class="btn b2" data-open-connections data-peer="' + C.esc(u.id) + '">Relasi</button>' +
        (String(u.id)!==String(S.user?.id)?
          '<button class="btn b2" data-open-post-office data-peer="'+C.esc(u.id)+'">Kirim surat</button>'+
          (u.username?'<button class="btn b2" data-duo55="'+C.esc(u.username)+'">Ajak main</button>':''):'') +
        '</div>' +
        '<div class="lp-social-actions">' +
          '<button class="btn" style="margin:0" data-act="wg-sapa" data-uid="' + C.esc(u.id) + '" data-name="' + C.esc(u.name) + '">Sapa</button>' +
          '<button class="btn b2" style="margin:0" data-act="wg-tf-open" data-uid="' + C.esc(u.id) + '" data-name="' + C.esc(u.name) + '">Transfer PSC</button>' +
          '<button class="btn b2" style="margin:0" data-act="wg-gift-open" data-uid="' + C.esc(u.id) + '" data-name="' + C.esc(u.name) + '">Kirim hadiah</button>' +
        '</div>' +
        '<details class="vbrief"><summary>Kartu PunkID</summary>'+renderPublicCard(u,res.itemCount)+'</details>'
      );
    } catch (err) {
      if (!current()) return;
      C.sheet(
        '<h2>Profil tidak tersedia</h2>' +
        '<p class="sub">' + C.esc(err.message) + '</p>' +
        '<button class="btn b2" data-act="shut">TUTUP</button>'
      );
    }
  };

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
