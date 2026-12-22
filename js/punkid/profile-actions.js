(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var CFG = window.PUNK_CONFIG;
  var S = C.S;
  var M = window.PunkIDMod;
  var A = M.profileActions;
  var pendingBannerFile = null;
  var previewUrl = '';

  var compressBannerIfNeeded = A.compressBannerIfNeeded;
  var openTitlesSheet = A.openTitlesSheet;
  var syncTitleStateToUser = A.syncTitleStateToUser;
  var renderTitlesSheetHTML = A.renderTitlesSheetHTML;

  function openEditProfileSheet() {
    var u = S.user;
    pendingBannerFile = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    var curBanner = u.bannerUrl ? API.assetUrl(u.bannerUrl) : '';
    var ringNames = CFG.RING_NAMES || ['Biru Neon', 'Emas', 'Hijau Toxic', 'Ungu Cyber'];

    C.sheet(
      '<section class="pid-edit691" aria-labelledby="pid-edit-title691"><h2 id="pid-edit-title691">Edit profil</h2>' +
      '<div class="preview42" aria-label="Pratinjau nama dan bio"><b></b><span></span><small class="meter49"></small></div>' +

      '<label for="ed-name">Nama panggilan</label>' +
      '<input id="ed-name" maxlength="24" value="' + C.esc(u.name) + '">' +

      '<label for="ed-bio">Bio</label>' +
      '<textarea rows="2" id="ed-bio" maxlength="90" placeholder="Tulis bio karakter…">' + C.esc(u.bio || '') + '</textarea>' +

      '<label for="ed-sp">Tautan Spotify <small>(opsional)</small></label>' +
      '<input id="ed-sp" inputmode="url" value="' + C.esc(u.spotifyUrl || '') + '" placeholder="https://open.spotify.com/track/...">' +

      '<div class="pid-banner691" id="bn-drop">' +
        '<input type="file" id="bn-file" accept="image/*" hidden>' +
        '<button type="button" id="bn-pick" class="pid67-edit-entry"><span>Foto sampul</span><b>Pilih gambar</b></button>' +
        '<small>JPG, PNG, WebP, atau GIF · maksimal 5 MB</small>' +
        (curBanner ? '<img id="bn-prev" class="up-prev" src="' + C.esc(curBanner) + '" alt="Pratinjau foto sampul">' : '<img id="bn-prev" class="up-prev" style="display:none" alt="Pratinjau foto sampul">') +
      '</div>' +

      '<fieldset><legend>Warna lingkar avatar</legend><div class="chips" id="ed-rings">' +
        ringNames.map(function (n, idx) {
          const active=Number(u.ringStyle) === idx;
          return '<button type="button" class="chip' + (active ? ' on' : '') + '" aria-pressed="'+active+'" data-act="pid-pick-ring" data-idx="' + idx + '">' + C.esc(n) + '</button>';
        }).join('') +
      '</div></fieldset>' +
      (M.editLayout67 ? '<button type="button" class="pid67-edit-entry" data-edit-cover67>Atur letak di sampul <span aria-hidden="true">›</span></button>' : '') +
      '<button type="button" class="btn" data-act="pid-save-profile">Simpan perubahan</button></section>'
    );

    const preview=document.querySelector('#sh .preview42');
    const name=document.getElementById('ed-name'),bio=document.getElementById('ed-bio');
    function updatePreview(){
      preview.querySelector('small').textContent='Nama '+name.value.length+'/24 · Bio '+bio.value.length+'/90';
      preview.querySelector('b').textContent=name.value||'Nama karakter';
      preview.querySelector('span').textContent=bio.value||'Bio karakter';
    }
    name.addEventListener('input',updatePreview);
    bio.addEventListener('input',updatePreview);
    updatePreview();
    const coverEdit=document.querySelector('#sh [data-edit-cover67]');
    if(coverEdit)coverEdit.onclick=async()=>{
      const ring=document.querySelector('#ed-rings .on')?.dataset.idx;
      const changed=name.value!==(u.name||'')||bio.value!==(u.bio||'')||
        document.getElementById('ed-sp').value!==(u.spotifyUrl||'')||
        ring!==String(u.ringStyle)&&ring!==undefined||Boolean(pendingBannerFile);
      if(changed&&!(await window.ask49?.('Buka susunan sampul?','Perubahan Edit profil yang belum disimpan akan hilang.','Buka susunan')))return;
      if(!coverEdit.isConnected||String(S.user?.id)!==String(u.id))return;
      pendingBannerFile=null;
      if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl='';}
      M.editLayout67();
    };
    var picker = document.getElementById('bn-pick');
    var inp = document.getElementById('bn-file');
    var prev = document.getElementById('bn-prev');

    picker.onclick = function () { inp.click(); };
    inp.onchange = function () {
      var file = inp.files && inp.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        C.notify('PUNKSHIT', 'Ukuran File', 'Maksimal ukuran banner 5MB ya cuy.');
        return;
      }
      pendingBannerFile = file;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      prev.src = previewUrl;
      prev.style.display = 'block';
    };
  }

  function openPresenceSheet() {
    var cur = S.user.presence || '';
    var list = CFG.PRESENCE_LIST || [
      '☕ Nongki Santai',
      '🔥 On Fire',
      '🎮 Push Arena',
      '🎨 Lagi Berkarya',
      '🎧 Dengerin Lagu',
      '🛌 Mode Rebahan'
    ];

    C.sheet(
      '<h2>Status aktivitas</h2>' +
      '<p class="sub">Lagi ngapain sekarang?</p>' +
      '<div class="chips" style="justify-content:center">' +
        list.map(function (p) {
          var label = (typeof p === 'string') ? p : ((p.e || '') + ' ' + (p.t || '')).trim();
          return '<button class="chip' + (cur === label ? ' on' : '') + '" data-act="pid-set-presence" data-val="' + C.esc(label) + '">' + C.esc(label) + '</button>';
        }).join('') +
      '</div>'
    );
  }

  if (window.__punkIdBound) return;
  window.__punkIdBound = true;

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'pid-flip') {
      t.classList.toggle('on');
    } else if (act === 'pid-titles-sheet') {
      openTitlesSheet();
    } else if (act === 'pid-title-act') {
      var actionType = t.getAttribute('data-type');
      var titleId = t.getAttribute('data-id') || '';
      t.disabled = true;
      try {
        var res = await API.post('/api/titles/action', { type: actionType, titleId: titleId });
        if (res && res.ok) {
          syncTitleStateToUser(res);
          C.sheet(renderTitlesSheetHTML());
          C.refresh();
          C.notify('PUNKSHIT', 'Label profil', res.message || 'Label lu udah diperbarui.');
        } else {
          t.disabled = false;
          C.notify('PUNKSHIT', 'Belum Bisa Cuy', (res && res.message) || 'Gagal memproses gelar.');
        }
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'pid-customize') {
      document.querySelector('#bd [data-pid38="items"]')?.click();
      const panel=document.querySelector('#bd details.lp-collection');
      if(panel){panel.open=true;panel.querySelector('summary')?.focus();panel.scrollIntoView({block:'start'})}
    } else if (act === 'pid-copy-id') {
      var u = S.user || {};
      if(!u.memberNo)return C.notify('PUNKSHIT','PunkID','ID belum tersedia.');
      var txt=String(u.memberNo);
      try {
        await navigator.clipboard.writeText(txt);
        C.notify('PUNKSHIT', 'Punk ID', 'ID lu udah disalin.');
      } catch (err) {
        C.notify('PUNKSHIT', 'Punk ID', 'Belum bisa salin ID. Coba lagi.');
      }
    } else if (act === 'pid-edit') {
      openEditProfileSheet();
    } else if (act === 'pid-tune-border') {
      if (M.openBorderTuneSheet) M.openBorderTuneSheet(t.getAttribute('data-id'));
    } else if (act === 'pid-tune-gift') {
      if (M.openGiftTuneSheet) M.openGiftTuneSheet(t.getAttribute('data-id') || '');
    } else if (act === 'pid-pick-ring') {
      document.querySelectorAll('#ed-rings .chip').forEach(function (c) { c.classList.toggle('on',c===t); c.setAttribute('aria-pressed',String(c===t)); });
    } else if (act === 'pid-save-profile') {
      var name = (document.getElementById('ed-name').value || '').trim();
      var bio = (document.getElementById('ed-bio').value || '').trim();
      var rawSp = (document.getElementById('ed-sp').value || '').trim();
      var sp = M.normalizeSpotifyUrl ? M.normalizeSpotifyUrl(rawSp) : rawSp;
      if (rawSp && !sp) {
        C.notify('Spotify', 'Link tidak valid',
          'Gunakan link resmi track, album, playlist atau artist Spotify.');
        return;
      }

      var activeRing = document.querySelector('#ed-rings .chip.on');
      var ringStyle = activeRing ? Number(activeRing.getAttribute('data-idx')) : 0;

      if (name.length < 2) {
        C.notify('PUNKSHIT', 'Cek Nama', 'Nama panggilan minimal 2 huruf ya cuy.');
        return;
      }

      t.disabled = true;
      t.textContent = 'Menyimpan...';
      try {
        if (pendingBannerFile) {
          var readyFile = await compressBannerIfNeeded(pendingBannerFile);
          var fd = new FormData();
          fd.append('banner', readyFile);
          var upRes = await API.upload('/api/profile/banner', fd);
          if (upRes.user) S.user = upRes.user;
        }
        var res = await API.post('/api/profile', { name: name, bio: bio, spotifyUrl: sp, ringStyle: ringStyle });
        if (res.user) S.user = res.user;
        pendingBannerFile = null;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = '';
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Profil', 'Udah gua simpan profil baru lu.');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'Simpan perubahan';
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      }
    } else if (act === 'pid-photo55') {
      const uid=String(S.user?.id||'');
      if(!uid||t.disabled||!window.ask49)return;
      t.disabled=true;
      try{
        const confirmed=await window.ask49('Pakai foto Telegram?', 'Foto aktif bisa terganti. Nama IC, bio dan sampul tetap sama.', 'Sinkron foto');
        if(!confirmed||uid!==String(S.user?.id||''))return;
        const res=await API.post('/api/profile/sync-telegram',{photoOnly:true});
        if(uid!==String(S.user?.id||'')||uid!==String(res.user?.id||''))return;
        S.user=res.user;
        C.refresh();
        window.reload41?.();
        C.notify('PUNKSHIT','Foto Telegram',String(res.user.photoUrl||'').includes('/pfp-')?'Foto Telegram sekarang dipakai.':'Foto Telegram belum tersedia; foto sebelumnya tetap dipakai.');
      }catch(err){
        if(uid===String(S.user?.id||''))C.notify('PUNKSHIT','Foto belum diperbarui',err.message);
      }finally{t.disabled=false}
    } else if (act === 'pid-sync-tele') {
      t.disabled = true;
      try {
        var res = await API.post('/api/profile/sync-telegram', {});
        if (res.user) S.user = res.user;
        C.refresh();
        C.notify('PUNKSHIT', 'Sinkron Telegram', 'Info Telegram lu udah diperbarui.');
      } catch (err) {
        C.notify('PUNKSHIT', 'Gagal Sinkron', err.message);
      } finally {
        t.disabled = false;
      }
    } else if (act === 'pid-presence-sheet') {
      openPresenceSheet();
    } else if (act === 'pid-set-presence') {
      var val = t.getAttribute('data-val');
      try {
        var res = await API.post('/api/presence', { status: val });
        if (res.user) S.user = res.user;
        if (res.onlineUsers) S.onlineUsers = res.onlineUsers;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Status aktivitas', 'Status lu sekarang: ' + val);
      } catch (err) {
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'pid-equip-skin') {
      var rawSkinId = t.getAttribute('data-id') || '';
      var nextSkin = (!rawSkinId || S.user.equippedSkinId === rawSkinId) ? null : rawSkinId;
      try {
        var res = await API.post('/api/profile/equip', { type: 'skin', itemId: nextSkin });
        if (res.user) S.user = res.user;
        C.refresh();
        C.notify('PUNKSHIT', 'Card Skin', nextSkin ? 'Card Skin berhasil dipasang ke kartu PunkID!' : 'Card Skin dilepas (kembali default).');
      } catch (err) {
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'pid-equip-border') {
      var rawBorderId = t.getAttribute('data-id') || '';
      var nextBorder = (!rawBorderId || S.user.equippedBorderId === rawBorderId) ? null : rawBorderId;
      try {
        var res = await API.post('/api/profile/equip', { type: 'border', itemId: nextBorder });
        if (res.user) S.user = res.user;
        C.refresh();
        C.notify('PUNKSHIT', 'Avatar Border', nextBorder ? 'Border terpasang! Tap "🎯 Atur Posisi" kalau mau geser/zoom.' : 'Border dilepas.');
      } catch (err) {
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'pid-pin-gift') {
      var rawGiftId = t.getAttribute('data-id') || '';
      var beforeList = M.getPinnedList ? M.getPinnedList(S.user) : [];
      var wasPinned = rawGiftId && beforeList.indexOf(rawGiftId) !== -1;
      try {
        var res = await API.post('/api/profile/equip', { type: 'pin', itemId: rawGiftId || null });
        if (res.user) S.user = res.user;
        C.refresh();
        var afterList = M.getPinnedList ? M.getPinnedList(S.user) : [];
        var msg = !rawGiftId
          ? 'Pin gift di-reset.'
          : (wasPinned ? 'Gift dilepas dari pin utama.' : 'Gift dipasang! Tap "🎯 Atur Gift" buat atur besar kecil & posisinya (' + afterList.length + '/6).');
        C.notify('PUNKSHIT', 'Orbit Gift Profil', msg);
      } catch (err) {
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    }
  });
})();
