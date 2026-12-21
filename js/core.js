window.PunkCore = (function () {
  var CFG = window.PUNK_CONFIG;
  var API = window.PunkAPI;
  var ST = window.PunkCoreState;
  var FB = window.PunkCoreFallback;
  var S = ST.S;
  var Views = ST.Views;
  var esc = ST.esc;
  var ico = ST.ico;
  var bindDrag = ST.bindDrag;
  var tg = window.Telegram && window.Telegram.WebApp;
  var $ = function (id) { return document.getElementById(id); };
  var banTimer = null;
  var sessionReady = false;
  var sheetTrigger55 = null;

  function notify(who, tag, txt) {
    if (who === 'Mas Raka') who = 'PUNKSHIT';
    if(window.toast45)return window.toast45(who,tag,txt);
    window.recordCompact?.(tag);
    var b = $('ban');
    if (!b) return;
    b.innerHTML =
      '<div class="ic" style="--a:#FFD633;--b:#c28a00" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3v3M5 9h14v9a2 2 0 01-2 2H7a2 2 0 01-2-2zM9 13h.01M15 13h.01M9 16.5h6"/></svg></div>' +
      '<div><b>' + esc(who) + '<em>' + esc(tag) + '</em></b><span>' + esc(txt) + '</span></div>';
    b.classList.add('on');
    clearTimeout(banTimer);
    banTimer = setTimeout(function () { b.classList.remove('on'); }, 4200);
  }

  function sheet(html) {
    if (!$('sh').classList.contains('open')) sheetTrigger55 = document.activeElement;
    $('sh').innerHTML = '<div class="grab"></div>' +
      '<div class="ps-sheet-nav"><button type="button" data-act="shut" aria-label="Tutup panel"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' + html;
    $('sh').scrollTop=0;
    $('sh').classList.add('open');
    $('scr').classList.add('open');
    bindDrag($('sh'));
    var input = $('sh').querySelector('[data-focus55], [data-filter4], .ps-sheet-nav button');
    if (input && !input.matches('input, textarea, select')) input.focus?.({preventScroll:true});
  }

  function shut() {
    var wasOpen = $('sh').classList.contains('open');
    $('sh').classList.remove('open');
    $('scr').classList.remove('open');
    var focus = sheetTrigger55;
    sheetTrigger55 = null;
    if (wasOpen && focus?.isConnected) focus.focus?.({preventScroll:true});
  }

  function openExternalLink(url, label) {
    if (!url) return notify('PUNKSHIT', 'Belum Diatur', 'Link ' + label + ' belum tersedia.');
    if (tg && tg.openTelegramLink && url.indexOf('t.me/') !== -1) tg.openTelegramLink(url);
    else if (tg && tg.openLink) tg.openLink(url);
    else window.open(url, '_blank');
  }


  var pageKey = '';
  var pageIndex = 0;

  function renderPages(ids) {
    var track = $('launcher');
    var dots = $('page-dots');
    var grid = $('grid');
    var key = JSON.stringify(ids);

    if (key === pageKey && grid.children.length) return;

    pageKey = key;

    var pages = [];

    for (var i = 0; i < ids.length; i += 12) {
      pages.push(ids.slice(i, i + 12));
    }

    if (!pages.length) pages.push([]);

    grid.innerHTML = pages.map(function (items, index) {
      return '<section class="launcher-page" aria-label="Halaman ' +
        (index + 1) + '">' +
        items.map(function (id) {
          var label =
            (CFG.ICONS && CFG.ICONS[id] && CFG.ICONS[id][0]) || id;

          return '<button class="app" data-act="app" data-id="' +
            esc(id) + '">' + ico(id) +
            '<span>' + esc(label) + '</span></button>';
        }).join('') + '</section>';
    }).join('');

    dots.innerHTML = pages.map(function (_, index) {
      return '<button type="button" data-page="' + index +
        '" aria-label="Halaman ' + (index + 1) + '"></button>';
    }).join('');

    pageIndex = Math.min(pageIndex, pages.length - 1);

    track.scrollLeft = pageIndex * track.clientWidth;

    updatePageDots();
  }

  function updatePageDots() {
    $('page-dots').querySelectorAll('button').forEach(
      function (button, index) {
        button.setAttribute(
          'aria-current',
          index === pageIndex ? 'true' : 'false'
        );
      }
    );
  }

  $('launcher').addEventListener('scroll', function () {
    if (!this.clientWidth) return;

    pageIndex = Math.round(this.scrollLeft / this.clientWidth);

    updatePageDots();
  }, { passive: true });

  $('page-dots').addEventListener('click', function (event) {
    var button = event.target.closest('[data-page]');

    if (!button) return;

    var track = $('launcher');

    track.scrollTo({
      left: Number(button.dataset.page) * track.clientWidth,
      behavior: window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches ? 'auto' : 'smooth'
    });
  });

  window.addEventListener('resize', function () {
    $('launcher').scrollLeft =
      pageIndex * $('launcher').clientWidth;
  });

  function renderHome() {
    var gridList = (CFG.BASE_GRID || []).slice();
    var role = S.user && S.user.role;
    if ($('staff44')) $('staff44').hidden = !['owner','admin','moderator'].includes(role);
    renderPages(gridList);

    $('dock').innerHTML = (CFG.DOCK || []).map(function (id) {
      var label = (CFG.ICONS && CFG.ICONS[id] && CFG.ICONS[id][0]) || id;
      return '<button class="app" data-act="app" data-id="' + id + '" aria-label="' + esc(label) + '">' + ico(id) + '<span>' + esc(label) + '</span>' + (id==='markas'?'<i id="count" aria-hidden="true"></i>':'') + '</button>';
    }).join('');

    window.renderCompact?.();
  }

  function openApp(id, el) {
    if (['absen','radio','fame','misi','klasemen'].includes(id)) return notify('PUNKSHIT','Markas','Fitur ini sudah diarsipkan.');
    if(id==="help"||id==="pasal")id="rules";
    if (id === 'grup' || id === 'group') return openExternalLink(CFG.GROUP_URL, 'Grup Markas');
    if (id === 'channel' || id === 'ch') return openExternalLink(CFG.CHANNEL_URL, 'Channel Markas');

    if (!S.user && !sessionReady) {
      return notify(
        'PUNKSHIT',
        'Markas',
        'Koneksi belum siap. Coba lagi.'
      );
    }

    if (!S.user) {
      $('home').classList.remove('shake');
      void $('home').offsetWidth;
      $('home').classList.add('shake');
      return openWelcomeSheet();
    }

    if(id==='dalang'&&!['moderator','admin','owner'].includes(S.user.role))return;
    window.PunkNavigation?.beforeApp(id);
    if(S.curApp!==id&&window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches)
      $('bd').animate?.([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:170,easing:'ease-out'});
    S.curApp = id;
    $('av').dataset.screen=id;
    document.documentElement.classList.toggle('lg', id === 'arena');
    var av = $('av');
    if (el) {
      var a = el.getBoundingClientRect(), p = $('ph').getBoundingClientRect();
      av.style.transformOrigin = (a.left + a.width / 2 - p.left) + 'px ' + (a.top + a.height / 2 - p.top) + 'px';
    }
    var meta = (CFG.ICONS && CFG.ICONS[id]) || [id];
    $('lt').textContent = $('nt').textContent = meta[0];
    $('nav-extra').innerHTML = '<button class="menu4" aria-label="Semua menu" data-menu4>•••</button>';

    var owner55 = String(S.user.id);
    if (id === 'lapakwarga') {
      API.get('/api/shop').then(function (r) {
        if (owner55 !== String(S.user?.id)) return;
        S.market = r.items || [];
        S.marketOrders = r.orders || [];
        if (S.curApp === 'lapakwarga') refresh();
      }).catch(function () {});
    } else if (id === 'rules' || id === 'pasal' || id === 'help') {
      API.get('/api/rules-help').then(function (r) {
        if (owner55 !== String(S.user?.id)) return;
        S.rulesHelp = r || {};
        if (S.curApp === id) refresh();
      }).catch(function () {});
    } else if (id === 'dalang') {
      API.get('/api/admin/stats').then(function (r) {
        if (owner55 !== String(S.user?.id) || !['owner','admin','moderator'].includes(S.user?.role)) return;
        S.adminStats = r || { totalUsers: 0, users: [] };
        if (S.curApp === 'dalang') refresh();
      }).catch(function () {});
    }

    $('bd').dataset.room42=id;
    $('bd').innerHTML = Views[id] ? Views[id]() : FB.getFallbackView(id);
    bindDrag($('bd'));
    $('sc').scrollTop = 0;
    $('nav').classList.remove('s');
    av.classList.add('open');
    $('home').classList.add('bk');
  }

  function refresh() {
    if (S.curApp) {
      $('bd').dataset.room42=S.curApp;
      $('bd').innerHTML = Views[S.curApp] ? Views[S.curApp]() : FB.getFallbackView(S.curApp);
      bindDrag($('bd'));
    }
    renderHome();
  }

  function openWelcomeSheet() {
    var tgUser = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
    var defName = ((tgUser.first_name || '') + ' ' + (tgUser.last_name || '')).trim() || 'Warga Baru';
    sheet(
      '<h1>Selamat datang!</h1>' +
      '<p class="sub">Akun Telegram lu udah terdeteksi. Isi nama buat bikin Punk ID.</p>' +
      '<label for="nk">Nama tongkrongan</label>' +
      '<input id="nk" maxlength="24" value="' + esc(defName.slice(0, 24)) + '" autocomplete="off">' +
      '<button class="btn" data-act="core-reg">Aktifkan Punk ID</button>'
    );
  }

  // Silent Auto-Sync PP Telegram (1x per sesi buka web, tanpa menimpa bio/banner/stiker/nama)
  function autoSyncTelegramPhoto() {
    if (!S.user || !S.user.id) return;
    var sessKey = 'psk_pp_synced_' + String(S.user.id);
    try {
      if (sessionStorage.getItem(sessKey)) return;
      sessionStorage.setItem(sessKey, '1');
    } catch (e) {}

    API.post('/api/profile/sync-telegram', { photoOnly: true })
      .then(function (res) {
        if (!res || !res.user || !S.user) return;
        var newPhoto = res.user.photoUrl || '';
        var oldPhoto = S.user.photoUrl || '';
        if (newPhoto && newPhoto !== oldPhoto) {
          S.user.photoUrl = newPhoto;
          if (res.user.username) S.user.username = res.user.username;
          // Ikut perbarui avatar user di daftar onlineUsers jika ada
          if (Array.isArray(S.onlineUsers)) {
            S.onlineUsers.forEach(function (w) {
              if (String(w.id) === String(S.user.id)) w.photoUrl = newPhoto;
            });
          }
          refresh();
        }
      })
      .catch(function () {
        try { sessionStorage.removeItem(sessKey); } catch (e) {}
      });
  }

  async function syncFromServer(silent) {
    var dot = $('sync-dot');
    try {
      var data = await API.get('/api/me');
      sessionReady = true;
      if (dot) dot.style.background = '#34C759';

      if (data.config) {
        CFG.GROUP_URL = data.config.groupUrl || CFG.GROUP_URL || '';
        CFG.CHANNEL_URL = data.config.channelUrl || CFG.CHANNEL_URL || '';
      }

      if (data.user) {
        S.user = data.user;
        S.inv = data.inv || [];
        S.catalog = Array.isArray(data.catalog) ? data.catalog : [];
        S.onlineUsers = data.onlineUsers || [];
        S.feed = data.feed || [];
        S.missions = data.missions || [];
        S.events = data.events || [];
        S.wanted = data.wanted || [];
        S.polls = data.polls || [];
        refresh();
        autoSyncTelegramPhoto();

        if (!silent) {
          var startParam = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param;
          if (startParam && (Views[startParam] || (CFG.ICONS && CFG.ICONS[startParam]))) openApp(startParam);
        }
      } else {
        S.catalog = Array.isArray(data.catalog) ? data.catalog : [];
        renderHome();
        openWelcomeSheet();
      }
    } catch (err) {
      if (dot) dot.style.background = '#FF453A';
      renderHome();
      if (!silent) notify('PUNKSHIT', 'Koneksi terganggu', 'Markas lagi susah diakses. Coba buka lagi sebentar.');
    }
  }

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'app') openApp(t.getAttribute('data-id'), t);
    else if (act === 'close') {
      $('av').classList.remove('open');
      $('home').classList.remove('bk');
      document.documentElement.classList.remove('lg');
      S.curApp = '';
      window.PunkNavigation?.closeApp();
    }
    else if (act === 'shut') shut();
    else if (act === 'search') {
      openApp('warga');
      if (S.curApp === 'warga') {
        var input = $('bd').querySelector('[data-md-search]');
        if (input) { input.focus(); input.scrollIntoView({block:'center'}); }
      }
    }
    else if (act === 'core-reg') {
      var name = ($('nk').value || '').trim();
      if (name.length < 2) return;
      t.disabled = true;
      try {
        var res = await API.post('/api/register', { name: name });
        S.user = res.user; S.inv = res.inv || [];
        shut(); refresh();
        notify('PUNKSHIT', '→ Grup Punkshit', 'Selamat datang! ' + S.user.name + ' resmi jadi warga.');
        setTimeout(function () { openApp('gue'); }, 600);
      } catch (err) { t.disabled = false; notify('PUNKSHIT', 'Error', err.message); }
    } else if (act === 'core-capsule') {
      var unlockDate = ($('cap-date').value || '').trim();
      var message = ($('cap-msg').value || '').trim();
      if (!unlockDate || message.length < 5) return notify('PUNKSHIT', 'Lengkapi Data', 'Tanggal dan pesan minimal 5 karakter.');
      t.disabled = true;
      try {
        await API.post('/api/capsule', { unlockDate: unlockDate, message: message });
        $('cap-msg').value = '';
        notify('PUNKSHIT', 'Time Capsule', 'Pesan berhasil disegel sampai ' + unlockDate + '!');
      } catch (err) { notify('PUNKSHIT', 'Error', err.message); } finally { t.disabled = false; }
    } else if (act === 'core-shop-tab') {
      S.curTab.lapakwarga = t.getAttribute('data-tab');
      refresh();
    } else if (act === 'core-admin-coin-modal') {
      var uid = t.getAttribute('data-uid'), uname = t.getAttribute('data-uname');
      sheet('<h2>Atur koin PSC</h2><p class="sub">Warga: <b>' + esc(uname) + '</b></p><label>Nominal koin</label><input id="adm-coin-amt" type="number" placeholder="100 atau -50"><button class="btn" data-act="core-admin-coin-submit" data-uid="' + esc(uid) + '">Simpan</button>');
    } else if (act === 'core-admin-coin-submit') {
      var targetUid = t.getAttribute('data-uid'), amt = Number($('adm-coin-amt').value);
      if (!amt) return notify('PUNKSHIT', 'Admin', 'Masukkan nominal koin dulu.');
      t.disabled = true;
      try {
        await API.post('/api/admin/add-coin', { targetUserId: targetUid, amount: amt });
        shut();
        S.adminStats = await API.get('/api/admin/stats');
        refresh();
        notify('PUNKSHIT', 'Admin Panel', 'Saldo koin warga berhasil diperbarui!');
      } catch (err) { t.disabled = false; notify('PUNKSHIT', 'Error', err.message); }
    }
  });

  $('sc').onscroll = function () { $('nav').classList.toggle('s', $('sc').scrollTop > 34); };

  function tickClock() {
    var d = new Date();
    $('clk').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  tickClock();
  setInterval(tickClock, 20000);

  try {
    if (tg) {
      tg.ready();
      tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor('#0a0f1c');
    }
  } catch (e) {}

  renderHome();
  syncFromServer(false);

  return {
    S: S,
    Views: Views,
    esc: esc,
    ico: ico,
    rankInfo: ST.rankInfo,
    findItem: ST.findItem,
    renderItemVisual: ST.renderItemVisual,
    renderAvatar: ST.renderAvatar,
    bindDrag: bindDrag,
    notify: notify,
    sheet: sheet,
    shut: shut,
    openApp: openApp,
    refresh: refresh,
    sync: syncFromServer
  };
})();
