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
  let markasRequest=null,markasState='idle',markasTimer=0,sessionTimer=0,pendingEntry=null;
  let bootStarted=false, firstDestinationDone=false, autoTries=0;
  const bootDelay=[1800,4500];
  const playable=key=>typeof key==='string'&&(Object.hasOwn(Views,key)||Object.hasOwn(CFG.ICONS||{},key));

  function showMarkas(state){
    markasState=state;
    const box=$('markas-connection68'), title=$('markas-msg68'), detail=$('markas-detail68'), retry=$('markas-retry68');
    if(!box||!title||!detail||!retry)return;
    const visible=state!=='idle'&&state!=='ready';
    box.hidden=!visible;
    if(!visible)return;
    let msg='',hint='';
    if(state==='joining'){msg='Menghubungkan ke Markas…';hint='Halaman pilihan lu akan dibuka setelah terhubung.';}
    if(state==='offline'){msg='Internet lagi putus';hint='Markas coba nyambung lagi saat koneksi balik.';}
    if(state==='server'){msg='Markas belum bisa dihubungi';hint='Lu bisa coba lagi tanpa menutup Mini App.';}
    if(state==='auth'){msg='Sesi Telegram belum bisa diverifikasi';hint='Tutup Mini App dan buka lagi dari Telegram.';}
    if(state==='throttle'){msg='Markas lagi ramai';hint='Tunggu sebentar, lalu coba lagi.';}
    if(title.textContent!==msg)title.textContent=msg;
    if(detail.textContent!==hint)detail.textContent=hint;
    retry.hidden=state==='auth'||state==='joining';
    retry.disabled=state==='joining';
  }

  function autoResumeMarkas(reason){
    if(sessionReady||markasRequest||markasState==='auth'||markasState==='throttle'||navigator.onLine===false||document.hidden)return;
    if(reason==='online')autoTries=0;
    syncFromServer(false);
  }

  function scheduleMarkas(){
    clearTimeout(markasTimer);
    if(markasState!=='server'||sessionReady||navigator.onLine===false||document.hidden||autoTries>=bootDelay.length)return;
    markasTimer=setTimeout(()=>{markasTimer=0;autoResumeMarkas('timer')},bootDelay[autoTries++]);
  }

  function rememberLetter69(data){
    S.firstLetter69={owner:String(data?.user?.id||''),pending:data?.firstLetter69?.pending===true};
    window.PunkWelcome69?.receive(data);
  }

  function resumeFirstDestination(){
    if(firstDestinationDone)return;
    firstDestinationDone=true;
    const requested=pendingEntry||tg?.initDataUnsafe?.start_param;
    pendingEntry=null;
    if(playable(requested))openApp(requested);
  }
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
      if(playable(id))pendingEntry=id;
      if(markasRequest||markasState==='idle')showMarkas('joining');
      $('markas-connection68')?.scrollIntoView?.({block:'nearest'});
      return;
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

  let signup68=null,signupFlight68=false;
  const telegramActor68=()=>String(tg?.initDataUnsafe?.user?.id||'');
  function signupDraft68(){
    const actor=telegramActor68();
    if(signup68?.actor!==actor)signup68={actor,name:'',uncertain:false};
    return signup68;
  }

  function openWelcomeSheet() {
    const draft=signupDraft68(),tgUser=tg?.initDataUnsafe?.user||{};
    const defName=((tgUser.first_name||'')+' '+(tgUser.last_name||'')).trim().slice(0,24);
    sheet(
      '<form id="punk-signup68"><h1>Selamat datang!</h1>' +
      '<p class="sub">Pilih nama tongkrongan buat PunkID lu.</p>' +
      '<label for="nk">Nama tongkrongan</label>' +
      '<input id="nk" name="name" minlength="2" maxlength="24" value="' + esc(draft.name||defName) + '" autocomplete="off" required>' +
      '<button type="submit" class="btn">Aktifkan Punk ID</button>' +
      '<p data-signup-note68 role="status"></p></form>'
    );
    const form=$('punk-signup68');if(form?.addEventListener){
      form.addEventListener('input',e=>{if(e.target.id==='nk')draft.name=e.target.value});
      form.addEventListener('submit',e=>{e.preventDefault();signupAction68(form,draft);});
      paintSignup68(form,draft);
    }
  }

  function paintSignup68(form,draft,msg=''){
    if(!form?.isConnected)return;
    const action=form.querySelector('button[type="submit"]'),input=form.querySelector('#nk'),note=form.querySelector('[data-signup-note68]');
    action.disabled=signupFlight68;input.readOnly=signupFlight68||draft.uncertain;
    action.textContent=signupFlight68?(draft.uncertain?'Mengecek status…':'Mendaftarkan…'):draft.uncertain?'Cek status':'Aktifkan Punk ID';
    note.textContent=msg||(draft.uncertain?'Status pendaftaran belum pasti. Cek dulu supaya lu nggak perlu daftar ulang.':'');
  }

  function signupComplete68(form,data,draft,confirmedByRead){
    if(signupDraft68()!==draft||!data?.user?.id||(draft.actor&&String(data.user.id)!==draft.actor))return false;
    // A verified user response is enough to enter even if the subsequent full refresh is slow.
    S.user=data.user;S.inv=data.inv||[];
    rememberLetter69(data);
    if(Array.isArray(data.catalog))S.catalog=data.catalog;
    signup68=null;
    if($('punk-signup68')?.isConnected&&$('sh')?.classList.contains('open'))shut();
    refresh();
    notify('PUNKSHIT','PunkID aktif',confirmedByRead?'Pendaftaran lu sudah tersimpan.': 'Selamat datang, '+S.user.name+'!');
    const start=tg?.initDataUnsafe?.start_param;
    const first=playable(pendingEntry)?pendingEntry:playable(start)?start:'';
    pendingEntry=null;firstDestinationDone=true;
    if(!first&&!start&&window.PunkWelcome69?.pending?.())window.PunkWelcome69.open();
    else if(first||!start)openApp(first||'gue');
    return true;
  }

  async function signupAction68(form,draft){
    if(signupFlight68||!form.isConnected||signupDraft68()!==draft)return;
    const checkOnly=draft.uncertain, input=form.querySelector('#nk');
    if(!checkOnly){
      draft.name=input.value.trim();
      if(draft.name.length<2){paintSignup68(form,draft,'Nama minimal 2 karakter.');input.focus();return;}
    }
    let msg='';signupFlight68=true;paintSignup68(form,draft);
    const reconcile=async()=>{
      const current=await API.get('/api/me');
      if(signupDraft68()!==draft)return true;
      if(current?.user){
        if(!signupComplete68(form,current,draft,true))throw new Error('Pendaftaran belum bisa dikonfirmasi.');
        return true;
      }
      if(current&&Object.hasOwn(current,'user')&&current.user===null){
        draft.uncertain=false;msg='Akun belum tercatat. Nama lu tetap ada, bisa coba daftar lagi.';return false;
      }
      throw new Error('Status akun belum tersedia.');
    };
    try{
      if(checkOnly){await reconcile();return;}
      try{
        const result=await API.post('/api/register',{name:draft.name});
        if(!signupComplete68(form,result,draft,false))throw new Error('Pendaftaran belum bisa dikonfirmasi.');
      }catch(err){
        if(signupDraft68()!==draft)return;
        const code=Number(err?.status);
        if(code===400||code===422){msg=err.message;return;}
        if(code===401||code===403){msg='Sesi Telegram belum bisa diverifikasi. Buka ulang dari Telegram.';return;}
        // A lost POST response may have committed; never send a second POST automatically.
        draft.uncertain=true;paintSignup68(form,draft);
        await reconcile();
      }
    }catch{
      if(signupDraft68()===draft){draft.uncertain=true;msg='Belum bisa memastikan status. Nama lu masih ada.';}
    }finally{
      signupFlight68=false;
      if(signup68===draft)paintSignup68($('punk-signup68'),draft,msg);
    }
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

  function syncFromServer(silent) {
    if(markasRequest)return markasRequest;
    if(!sessionReady){
      clearTimeout(markasTimer);
      if(navigator.onLine===false){showMarkas('offline');return Promise.resolve();}
      if(!bootStarted){
        bootStarted=true;
        sessionTimer=setTimeout(()=>{if(!sessionReady&&markasRequest)showMarkas('joining')},650);
      }else showMarkas('joining');
    }
    // Assign before reading the network. Retry, visibility and online events share one attempt.
    markasRequest=Promise.resolve().then(()=>performSync(silent)).finally(()=>{
      markasRequest=null;
      clearTimeout(sessionTimer);
      if(!sessionReady)scheduleMarkas();
    });
    return markasRequest;
  }

  async function performSync(silent) {
    var dot = $('sync-dot');
    try {
      var data = await API.get('/api/me');
      if(!data||!Object.hasOwn(data,'user')||(data.user!=null&&!data.user.id))throw new Error('Data Markas belum lengkap.');
      const opening=!sessionReady;
      sessionReady = true;
      autoTries=0;clearTimeout(sessionTimer);clearTimeout(markasTimer);
      showMarkas('ready');
      if (dot) dot.style.background = '#34C759';

      if (data.config) {
        CFG.GROUP_URL = data.config.groupUrl || CFG.GROUP_URL || '';
        CFG.CHANNEL_URL = data.config.channelUrl || CFG.CHANNEL_URL || '';
      }

      if (data.user) {
        S.user = data.user;
        rememberLetter69(data);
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

        if(opening)resumeFirstDestination();
      } else {
        S.catalog = Array.isArray(data.catalog) ? data.catalog : [];
        renderHome();
        openWelcomeSheet();
      }
    } catch (err) {
      if (dot) dot.style.background = '#FF453A';
      if(!sessionReady){
        const code=Number(err?.status);
        showMarkas([401,403].includes(code)?'auth':code===429?'throttle':navigator.onLine===false?'offline':'server');
        return;
      }
      renderHome();
      if (!silent) notify('PUNKSHIT', 'Koneksi terganggu', 'Markas lagi susah diakses. Coba lagi sebentar.');
    }
  }

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if(act==='markas-retry68'){
      autoTries=0;syncFromServer(false);
    }
    else if (act === 'app') openApp(t.getAttribute('data-id'), t);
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
    else if (act === 'core-capsule') {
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

  window.addEventListener?.('online',()=>autoResumeMarkas('online'));
  window.addEventListener?.('offline',()=>{
    if(!sessionReady){clearTimeout(markasTimer);showMarkas('offline');}
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&!sessionReady&&['server','offline'].includes(markasState)){
      clearTimeout(markasTimer);autoResumeMarkas('visible');
    }
  });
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
