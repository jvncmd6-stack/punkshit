(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  // Batch 23.1
  var pendingItemFile = null;
  var previewUrl = '';

  function releasePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
  }

  var previewObserver = new MutationObserver(function () {
    if (previewUrl && !document.getElementById('ni-prev-slot')) {
      releasePreview();
      pendingItemFile = null;
    }
  });

  previewObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
  var adminData = {
    pendingMenfess: [],
    pendingCollabs: [],
    pscRequests: [],
    users: [],
    logs: [],
    loaded: false
  };

  function isOwner() { return S.user && S.user.role === 'owner'; }
  function isAdminOrOwner() { return S.user && (S.user.role === 'owner' || S.user.role === 'admin'); }
  function isWebmUrl(url) { return /\.(webm|mp4)(\?.*)?$/i.test(String(url || '').trim()); }

  var panelLoading = false;
  var panelError = '';

  let staffKey45='',generation45=0;
  function staff45(){
    const key=String(S.user?.id)+'/'+S.user?.role;
    if(key!==staffKey45){
      staffKey45=key;generation45++;panelLoading=false;panelError='';
      adminData={pendingMenfess:[],pendingCollabs:[],pscRequests:[],users:[],logs:[],loaded:false};
    }
    return generation45;
  }
  async function fetchAdminPanel() {
    const token=staff45();
    if (panelLoading) return;
    panelLoading = true;
    panelError = '';
    adminData.loaded = true;
    try {
      var res = await API.get('/api/admin/overview');
      if(token!==staff45())return;
      adminData.pendingMenfess = res.pendingMenfess || [];
      adminData.pendingCollabs = res.pendingCollabs || [];
      adminData.pscRequests = res.pscRequests || [];
      adminData.users = res.users || [];
      adminData.logs = res.logs || [];
      panelError = '';
    } catch (e) {
      if(token!==staff45())return;
      panelError = e.message || 'Gagal memuat data.';
      C.notify('Mas Raka', 'Ruang Dalang', panelError);
    } finally {
      if(token!==staff45())return;
      panelLoading = false;
      if (S.curApp === 'dalang') C.refresh();
    }
  }

  function renderDalang() {
    var u = S.user;
    if (!u || (u.role !== 'owner' && u.role !== 'admin' && u.role !== 'moderator')) {
      return '<div class="emp">⛔ Akses khusus pengurus PUNKSHIT.OS ya cuy.</div>';
    }

    staff45();
    const notice=window.queueFocus63;
    if(notice){
      window.queueFocus63=null;
      if(notice.owner===String(u.id)){
        fetchAdminPanel().then(()=>{
          if(S.curApp==='dalang'&&S.curTab.dalang==='mod'&&notice.owner===String(S.user?.id)&&!panelLoading&&!panelError&&adminData.pendingMenfess.length)notice.opened();
        });
      }
    }
    if (!adminData.loaded) fetchAdminPanel();

    var tab = S.curTab.dalang || 'overview';

    if (!isAdminOrOwner() &&
        !['overview','accounts','mod'].includes(tab)) {
      tab = 'overview';
    }
    var badgeMod = !panelLoading&&!panelError ? adminData.pendingMenfess.length : 0;
    var badgeCol = adminData.pendingCollabs.length;
    var badgeReq = adminData.pscRequests.length;

    const tips45={overview:'Mulai dari antrean. Pilih pekerjaan untuk membuka panel terkait.',accounts:'Cari di antara maksimal 100 akun yang dimuat. Periksa identitas sebelum membekukan atau memulihkan akses.',mod:'Periksa hingga 30 Menfess tertua. Persetujuan dapat menerbitkan pesan di grup dan channel Telegram.',lapak:'Terbitkan barang resmi, tinjau usulan kreator dan cek katalog.',event:'Kirim pengumuman, buat agenda atau buka voting. Gunakan pratinjau sebelum menerbitkan.',owner:isOwner()?'Kelola jabatan, permintaan PSC dan riwayat tindakan pengurus.':'Ajukan PSC dengan alasan dan periksa status permintaan.'};
    var tabsHtml =
      '<div class="tools43"><div>' +
          (isAdminOrOwner()?'<button data-w41="book">Redaksi Chronicle ↗</button>':'<b>Moderasi</b>') +
          '<button class="pill" data-act="dl-refresh"' +
          (panelLoading ? ' disabled' : '') + '>' +
          (panelLoading ? 'Memuat...' : 'Muat ulang') +
          '</button>' +
        '</div>' +
        (panelError ? '<p class="sub">' + C.esc(panelError) + '</p>' : '') +
      '</div><div class="tabs">';
    tabsHtml += '<button class="tab' +
      (tab === 'overview' ? ' on' : '') +
      '" data-act="dl-tab" data-tab="overview">Ringkasan</button>';

    tabsHtml += '<button class="tab'+(tab==='accounts'?' on':'')+'" data-act="dl-tab" data-tab="accounts">Warga</button>';
    tabsHtml += '<button class="tab' + (tab === 'mod' ? ' on' : '') + '" data-act="dl-tab" data-tab="mod">Moderasi' + (badgeMod ? ' (' + badgeMod + ')' : '') + '</button>';
    if (isAdminOrOwner()) {
      tabsHtml += '<button class="tab' + (tab === 'lapak' ? ' on' : '') + '" data-act="dl-tab" data-tab="lapak">Lapak' + (badgeCol ? ' (' + badgeCol + ')' : '') + '</button>';
      tabsHtml += '<button class="tab' + (tab === 'event' ? ' on' : '') + '" data-act="dl-tab" data-tab="event">Event &amp; Sidang</button>';
      tabsHtml += '<button class="tab' + (tab === 'owner' ? ' on' : '') + '" data-act="dl-tab" data-tab="owner">' + (isOwner() ? 'Brankas' : '💰 Izin PSC') + (badgeReq ? ' (' + badgeReq + ')' : '') + '</button>';
    }
    tabsHtml += '</div><p class="hint45">'+tips45[tab]+'</p>';
    if(tab==='mod')tabsHtml+='<div class="links44 mod45"><button data-gallery53="review">Laporan galeri</button><button data-queue45>Menfess masuk'+(badgeMod?' · '+badgeMod:'')+'</button>'+(isAdminOrOwner()?'<button data-replies45>Balasan</button><button data-secret45>Anonim &amp; laporan</button>':'')+'<button data-act="app" data-id="wanted">Ajakan</button></div>';
    if(tab==='event')tabsHtml+='<div class="links44"><button data-open-event-center>Kelola event &amp; RSVP</button><button data-builder45>Buat voting</button><button data-act="app" data-id="sidang">Hasil</button><button data-act="app" data-id="event">Kalender</button></div>';

    if (tab === 'overview') {
      const desk='<header class="communityHead55"><small>RUANG DALANG / '+C.esc(u.role.toUpperCase())+'</small><h2>Meja Kerja</h2><p>Pilih pekerjaan sesuai akses lu. Antrean berubah setelah data dari server masuk.</p></header>';
      return '<div class="staffDesk55">'+desk+tabsHtml + (isOwner()?'<div class="staffSystem55"><button class="monitor47" data-admin50>December Afterglow <small>Atur papan ↗</small></button><button class="monitor47" data-health47>Kondisi server <small>API · SQLite · Memori ↗</small></button></div>':'') + window.PunkDalang.renderOverview(
        adminData,u.role,panelLoading,panelError
      )+'</div>';
    }

    if (tab === 'accounts') return tabsHtml + window.PunkDalang.renderSecurityTab(adminData,true);
    if (tab === 'mod') return tabsHtml + (panelLoading||panelError ? '<p id="dl-mf-filter" class="hint45" role="status">'+(panelLoading?'Memeriksa antrean Menfess…':'Antrean Menfess belum bisa dipastikan. Pilih Muat ulang sebelum mengambil keputusan.')+'</p>' : window.PunkDalang.renderSecurityTab(adminData));
    if (tab === 'lapak' && isAdminOrOwner()) return tabsHtml + window.PunkDalang.renderCatalogTab(adminData);
    if (tab === 'event' && isAdminOrOwner()) return tabsHtml + window.PunkDalang.renderAssistantTab();
    if (tab === 'owner' && isAdminOrOwner()) return tabsHtml + window.PunkDalang.renderVaultTab(adminData, isOwner());
    return tabsHtml + window.PunkDalang.renderSecurityTab(adminData);
  }

  function openNewItemSheet() {
    releasePreview();
    pendingItemFile = null;
    var u = S.user || {};
    var initial = C.esc((u.name || '?')[0].toUpperCase());
    var pfp = u.photoUrl
      ? '<img class="pfp" src="' + C.esc(API.assetUrl(u.photoUrl)) + '" alt="">'
      : '<span>' + initial + '</span>';

    C.sheet(
      '<h2>+ Tambah Item Lapak Resmi</h2>' +
      '<p class="sub">Upload aset <i>PNG / GIF / WEBP / WEBM</i> transparan buat dijadiin Gift, Border, atau Skin.</p>' +
      '<label>TIPE ITEM</label>' +
      '<select id="ni-type">' +
        '<option value="border">🖼️ Avatar Border</option>' +
        '<option value="gift">🎁 Gift Koleksi</option>' +
        '<option value="skin">🪪 PunkID Card Skin</option>' +
      '</select>' +
      '<label>FILE VISUAL (PNG / GIF / WEBP / WEBM)</label>' +
      '<div class="up-box" id="ni-drop">' +
        '<input type="file" id="ni-file" accept="image/png,image/webp,image/gif,video/webm,.webm" hidden>' +
        '<div id="ni-file-lbl" style="font-size:13px;font-weight:600;color:var(--gblue)">📁 Pilih File Item (Maks. 10MB)</div>' +
      '</div>' +
      '<div id="ni-preview-area" style="display:none;margin:10px 0">' +
        '<div class="try-box" id="ni-try-box">' + pfp + '<div id="ni-prev-slot"></div></div>' +
      '</div>' +
      '<label>NAMA ITEM</label><input id="ni-name" maxlength="32" placeholder="mis. Crimson Aura Border">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<input id="ni-price" type="number" min="1" value="150" placeholder="Harga PSC">' +
        '<select id="ni-rarity"><option>Common</option><option selected>Rare</option><option>Epic</option><option>Legendary</option><option>Limited</option></select>' +
      '</div>' +
      '<input id="ni-stock" type="number" min="1" placeholder="Stok terbatas (kosongkan = unlimited)">' +
      '<input id="ni-desc" maxlength="80" placeholder="Deskripsi singkat item...">' +
      '<button class="btn" data-act="dl-save-item">PUBLISH KE LAPAK RONGSOK</button>'
    );

    var drop = document.getElementById('ni-drop');
    var inp = document.getElementById('ni-file');
    var lbl = document.getElementById('ni-file-lbl');
    var prevArea = document.getElementById('ni-preview-area');
    var prevSlot = document.getElementById('ni-prev-slot');
    var typeSel = document.getElementById('ni-type');

    drop.onclick = function (e) {
      if (e.target !== inp) inp.click();
    };
    inp.onchange = function () {
      var file = inp.files && inp.files[0];
      if (!file) return;

      var valid = [
        'image/png',
        'image/webp',
        'image/gif',
        'video/webm'
      ].includes(file.type);

      if (!valid || file.size > 10 * 1024 * 1024) {
        inp.value = '';
        pendingItemFile = null;
        releasePreview();
        prevSlot.replaceChildren();
        prevArea.style.display = 'none';
        lbl.textContent = 'Pilih ulang file visual';
        return C.notify(
          'Mas Raka', 'File tidak valid',
          'Gunakan PNG, GIF, WebP atau WebM maksimal 10 MB.'
        );
      }

      releasePreview();
      pendingItemFile = file;
      lbl.innerHTML = '✅ File siap: <b>' + C.esc(file.name) + '</b>';
      lbl.style.color = '#34C759';
      previewUrl = URL.createObjectURL(file);
      var objUrl = previewUrl;
      var isVid = /\.webm$/i.test(file.name) || file.type === 'video/webm';
      var isBorder = typeSel.value === 'border';
      var clsAttr = isBorder ? ' class="dc-border"' : '';
      var styAttr = !isBorder ? ' style="width:96px;height:96px;object-fit:contain;position:relative;z-index:8"' : '';
      prevSlot.innerHTML = isVid
        ? '<video src="' + objUrl + '" autoplay loop muted playsinline' + clsAttr + styAttr + '></video>'
        : '<img src="' + objUrl + '"' + clsAttr + styAttr + ' alt="">';
      prevArea.style.display = 'block';
    };
  }
  // Batch 23.7
  C.Views.dalang = function () {
    return '<section class="dalang-os">' + renderDalang() + '</section>';
  };
  if (window.__punkDalangBound) return;
  window.__punkDalangBound = true;
  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');
    if (!act || act.indexOf('dl-') !== 0) return;
    var role = S.user && S.user.role;
    if (['owner','admin','moderator'].indexOf(role) < 0) return;
    var ownerActions = [
      'dl-req-approve',
      'dl-req-reject',
      'dl-adjust-psc',
      'dl-set-role'
    ];
    var moderatorActions = [
      'dl-tab',
      'dl-refresh',
      'dl-select-user',
      'dl-mf-approve',
      'dl-mf-reject',
      'dl-freeze',
      'dl-unfreeze-quick',
      'dl-clear-wanted'
    ];
    if (ownerActions.includes(act) && role !== 'owner') return;
    if (role === 'moderator' && !moderatorActions.includes(act)) return;
    if (act === 'dl-refresh') {
      t.disabled = true;
      await fetchAdminPanel();
      t.disabled = false;
    } else if (act === 'dl-tab') {
      var nextTab = t.getAttribute('data-tab');
      var allowedTabs = isAdminOrOwner()
        ? ['overview','accounts','mod','lapak','event','owner']
        : ['overview','accounts','mod'];
      if (!allowedTabs.includes(nextTab)) return;
      S.curTab.dalang = nextTab;
      C.refresh();
    } else if (act === 'dl-tpl') {
      var tpl = t.getAttribute('data-tpl');
      var box = document.getElementById('dl-bc-text');
      if (!box) return;
      if (tpl === 'event') box.value = '🎮 Warga tongkrongan merapat! Agenda mabar & nongkrong bareng sebentar lagi mulai. Cek detailnya di menu Event ya!';
      else if (tpl === 'lapak') box.value = '🛍️ Etalase Lapak Warga & Lapak Rongsok lagi rame karya baru nih! Yuk mampir dan dukung kreator markas.';
    } else if (act === 'dl-new-item-sheet') {
      openNewItemSheet();
    } else if (act === 'dl-save-item') {
      var name = (document.getElementById('ni-name').value || '').trim();
      var price = Number(document.getElementById('ni-price').value);
      if (name.length < 2 || !Number.isSafeInteger(price) || price < 1 || !pendingItemFile) {
        return C.notify('Mas Raka', 'Cek Isian', 'Pastikan nama, harga, dan file visual sudah diisi ya cuy.');
      }
      t.disabled = true;
      try {
        var fd = new FormData();
        fd.append('asset', pendingItemFile);
        fd.append('type', document.getElementById('ni-type').value);
        fd.append('name', name);
        fd.append('price', String(price));
        fd.append('rarity', document.getElementById('ni-rarity').value);
        var stk = document.getElementById('ni-stock').value.trim();
        if (stk !== '') fd.append('stock', stk);
        fd.append('desc', (document.getElementById('ni-desc').value || '').trim());
        var res = await API.upload('/api/admin/items', fd);
        if (res.catalog) S.catalog = res.catalog;
        pendingItemFile = null;
        C.shut();
        C.refresh();
        C.notify('Mas Raka', 'Lapak Rongsok', 'Mantap! Item "' + name + '" resmi dirilis ke katalog.');
      } catch (err) {
        t.disabled = false;
        C.notify('Mas Raka', 'Belum Berhasil', err.message);
      }
    } else if (act === 'dl-archive-item') {
      if (!confirm('Tarik item dari toko dan jadikan Limited?')) return;
      t.disabled = true;
      try {
        var aRes = await API.del('/api/admin/items/' + encodeURIComponent(t.getAttribute('data-id')));
        if (aRes.catalog) S.catalog = aRes.catalog;
        C.refresh();
        C.notify('Mas Raka', 'Arsip Limited', aRes.message || 'Item ditarik & dijadikan Limited.');
      } catch (err) { t.disabled = false; C.notify('Mas Raka', 'Info', err.message); }
    } else if (act === 'dl-collab-acc' || act === 'dl-collab-rej') {
      t.disabled = true;
      try {
        var cRes = await API.post('/api/admin/collab/review', { id: t.getAttribute('data-id'), decision: act === 'dl-collab-acc' ? 'approve' : 'reject' });
        if (cRes.catalog) S.catalog = cRes.catalog;
        fetchAdminPanel();
        C.notify('Mas Raka', 'Kurasi Collab', act === 'dl-collab-acc' ? 'Item collab resmi rilis di Lapak Rongsok!' : 'Pengajuan collab ditolak.');
      } catch (err) { t.disabled = false; C.notify('Mas Raka', 'Info', err.message); }
    } else if (act === 'dl-select-user') {
      var input = document.getElementById('dl-frz-user');
      if (input) {
        input.value = t.getAttribute('data-target');
        input.scrollIntoView({block:'center'});
        input.focus();
      }
    } else if (act === 'dl-freeze') {
      var fUser = (document.getElementById('dl-frz-user').value || '').trim();
      var fReason = (document.getElementById('dl-frz-reason').value || '').trim();
      var mode = t.getAttribute('data-mode');
      if (!fUser || fReason.length < 3) {
        return C.notify(
          'Mas Raka','Cek penertiban',
          'Isi target dan alasan minimal 3 karakter.'
        );
      }
      if (!confirm(
        (mode === 'freeze' ? 'Bekukan ' : 'Pulihkan ') +
        fUser + '?\\nAlasan: ' + fReason
      )) return;
      t.disabled = true;
      try {
        await API.post('/api/admin/users/freeze', { target: fUser, mode: mode, reason: fReason });
        fetchAdminPanel();
        C.notify('Mas Raka', 'Keamanan Markas 🛡️', mode === 'freeze' ? 'Akun warga dibekukan sementara demi ketertiban.' : 'Akses akun warga sudah dipulihkan.');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-unfreeze-quick') {
      if (!confirm('Pulihkan akses akun ini?')) return;
      t.disabled = true;
      try {
        await API.post('/api/admin/users/freeze', { target: t.getAttribute('data-target'), mode: 'unfreeze', reason: 'Dipulihkan pengurus' });
        fetchAdminPanel();
        C.notify('Mas Raka', 'Keamanan Markas 🛡️', 'Akun warga berhasil dipulihkan.');
      } catch (err) { t.disabled = false; C.notify('Mas Raka', 'Info', err.message); }
    } else if (act === 'dl-clear-wanted') {
      if (!confirm('Hapus semua postingan Wanted Board?')) return;
      t.disabled = true;
      try {
        var wRes = await API.post('/api/wanted/clear', {});
        S.wanted = wRes.wanted || [];
        C.notify('Mas Raka', 'Wanted Bersih', 'Papan Wanted Board sudah dibersihkan.');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-broadcast') {
      var text = (document.getElementById('dl-bc-text').value || '').trim();
      if (text.length < 3 || text.length > 4000) {
        return C.notify('Mas Raka','Cek pengumuman','Isi 3–4000 karakter.');
      }
      if (!confirm('Kirim pengumuman ke tujuan yang dipilih?')) return;
      t.disabled = true;
      try {
        await API.post('/api/admin/broadcast', { target: document.getElementById('dl-bc-target').value, text: text });
        var composer = document.getElementById('dl-bc-text');
        if (composer && composer.value.trim() === text) {
          composer.value = '';
        }
        window.PunkDalangPlanner.clearDraft();
        var counter = document.getElementById('dl-bc-count');
        if (counter) counter.textContent = '0/4000 karakter';
        C.notify('Mas Raka', 'Pengumuman Terkirim 📢', 'Sip, pengumuman udah diteruskan!');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-create-event') {
      var title = (document.getElementById('dl-ev-title').value || '').trim();
      var dateText = (document.getElementById('dl-ev-date').value || '').trim();
      if (!title || !dateText ||
          title.length > 80 || dateText.length > 100) {
        return C.notify('Mas Raka','Cek event','Isi judul dan jadwal dengan benar.');
      }

      if (!confirm('Terbitkan event "' + title + '"?')) return;
      t.disabled = true;
      try {
        var eRes = await API.post('/api/admin/events', { title: title, dateText: dateText, rewardText: (document.getElementById('dl-ev-reward').value || '').trim() });
        if (eRes.events) S.events = eRes.events;
        document.getElementById('dl-ev-title').value = '';
        C.notify('Mas Raka', 'Event Terbit 📅', 'Jadwal event udah masuk kalender & diumumkan!');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-create-poll') {
      var q = (document.getElementById('dl-pl-q').value || '').trim();
      var opts = (document.getElementById('dl-pl-opts').value || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      if (!q || q.length > 200 ||
          !window.PunkDalangPlanner.validPoll(opts)) {
        return C.notify(
          'Mas Raka','Cek polling',
          'Isi pertanyaan dan 2–10 pilihan unik.'
        );
      }

      if (!confirm('Publikasikan polling ini?')) return;
      t.disabled = true;
      try {
        var pRes = await API.post('/api/admin/polls', { question: q, options: opts, hours:Number(document.getElementById('duration45').value) });
        if (pRes.polls) S.polls = pRes.polls;
        document.getElementById('dl-pl-q').value = '';
        document.getElementById('dl-pl-opts').value = '';
        C.notify('Mas Raka', 'Sidang Dibuka 🗳️', 'Polling udah aktif di grup!');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-mf-approve' || act === 'dl-mf-reject') {
      var mfId = t.getAttribute('data-id');
      var item = adminData.pendingMenfess.find(function(v) {
        return String(v.id) === String(mfId);
      });
      if (!item) {
        return fetchAdminPanel();
      }
      var decision = act === 'dl-mf-approve'
        ? 'Setujui dan coba kirim ke grup serta channel Telegram?'
        : 'Tolak pesan ini?';
      const epoch=staff45(),canReview=()=>epoch===staff45()&&['owner','admin','moderator'].includes(S.user?.role);
      const approve=act==='dl-mf-approve';
      const siblings=Array.from(t.closest('.dl-mf-row')?.querySelectorAll('button')||[t]);
      siblings.forEach(button=>button.disabled=true);
      try {
        if(!await window.ask49(decision,String(item.text||'').slice(0,1000),approve?'Setujui':'Tolak',!approve)||!canReview()||!t.isConnected)return;
        var mRes = await API.post('/api/admin/menfess/review', { id:mfId, decision:approve?'approve':'reject' });
        if(!canReview())return;
        adminData.pendingMenfess = mRes.pendingMenfess || [];
        C.refresh();
        C.notify('Mas Raka', 'Moderasi', approve ? 'Disetujui. Telegram '+({sent:'terkirim',partial:'terkirim sebagian',failed:'gagal dikirim',unavailable:'tidak tersedia'}[mRes.delivery]||'belum terkonfirmasi') : 'Menfess ditolak.');
      } catch (err) { if(canReview())C.notify('Mas Raka', 'Info', err.message); }
      finally { siblings.forEach(button=>button.disabled=false); }
    } else if (act === 'dl-req-psc') {
      var rqUser = (document.getElementById('dl-req-user').value || '').trim();
      var rqAmt = Number(document.getElementById('dl-req-amt').value);
      var rqReason = (document.getElementById('dl-req-reason').value || '').trim();
      if (!rqUser || !Number.isSafeInteger(rqAmt) || rqAmt < 1 || rqAmt > 5000 || rqReason.length < 3) {
        return C.notify('Mas Raka', 'Cek Pengajuan', 'Isi target warga, nominal PSC, dan alasannya dulu ya cuy.');
      }
      t.disabled = true;
      try {
        await API.post('/api/admin/economy/request', { target: rqUser, amount: rqAmt, reason: rqReason });
        document.getElementById('dl-req-amt').value = '';
        document.getElementById('dl-req-reason').value = '';
        fetchAdminPanel();
        C.notify('Mas Raka', 'Menunggu Izin Owner 🔐', 'Pengajuan ' + rqAmt + ' PSC sudah dikirim ke Owner untuk disetujui.');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-req-approve' || act === 'dl-req-reject') {
      if (!confirm(act === 'dl-req-approve'
          ? 'Setujui pencairan PSC?'
          : 'Tolak pengajuan PSC?')) return;
      t.disabled = true;
      try {
        await API.post('/api/admin/economy/review', { id: t.getAttribute('data-id'), decision: act === 'dl-req-approve' ? 'approve' : 'reject' });
        fetchAdminPanel();
        C.notify('Mas Raka', 'Brankas Owner 👑', act === 'dl-req-approve' ? 'Izin diberikan! Saldo PSC otomatis cair ke warga.' : 'Pengajuan PSC ditolak.');
      } catch (err) { t.disabled = false; C.notify('Mas Raka', 'Info', err.message); }
    } else if (act === 'dl-adjust-psc') {
      var targetUser = (document.getElementById('dl-psc-user').value || '').trim();
      var amount = Number(document.getElementById('dl-psc-amt').value);
      var reason = (document.getElementById('dl-psc-reason').value || '').trim();
      if (!targetUser || !Number.isSafeInteger(amount)
          || amount === 0 || reason.length < 3) {
        return C.notify(
          'Mas Raka','Cek transaksi',
          'Isi target, nominal bulat dan alasan transaksi.'
        );
      }
      if (!confirm(
        (amount > 0 ? 'Tambahkan ' : 'Tarik ') +
        Math.abs(amount) + ' PSC untuk ' + targetUser + '?'
      )) return;
      t.disabled = true;
      try {
        await API.post('/api/admin/economy/adjust', { target: targetUser, amount: amount, reason: reason });
        document.getElementById('dl-psc-amt').value = '';
        fetchAdminPanel();
        C.notify('Mas Raka', 'Brankas Owner 👑', 'Saldo warga berhasil diperbarui & dicatat di Audit Log.');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    } else if (act === 'dl-set-role') {
      var rUser = (document.getElementById('dl-rl-user').value || '').trim();
      var rVal = document.getElementById('dl-rl-role').value;
      if (!rUser) return;
      t.disabled = true;
      try {
        await API.post('/api/admin/roles', { target: rUser, role: rVal });
        fetchAdminPanel();
        C.notify('Mas Raka', 'Role Pengurus 🛡️', 'Hak akses pengurus berhasil diperbarui.');
      } catch (err) { C.notify('Mas Raka', 'Info', err.message); } finally { t.disabled = false; }
    }
  });
})();
