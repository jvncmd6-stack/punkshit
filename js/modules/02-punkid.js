(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var CFG = window.PUNK_CONFIG;
  var S = C.S;
  var M = window.PunkIDMod = window.PunkIDMod || {};

  var titleState = null;

  var CRED_RANKS = [
    { minCred: 600, title: 'Level 07',    badge: '' },
    { minCred: 350, title: 'Level 06', badge: '' },
    { minCred: 200, title: 'Level 05',      badge: '' },
    { minCred: 100, title: 'Level 04',  badge: '' },
    { minCred: 50,  title: 'Level 03',     badge: '' },
    { minCred: 20,  title: 'Level 02',      badge: '' },
    { minCred: 0,   title: 'Level 01',     badge: '' }
  ];

  var SHOP_TITLES = [
    { id: 'sider',   name: 'Tanpa Konteks',          price: 100, minCred: 10,  desc: 'Biar orang lain yang nebak.' },
    { id: 'yapping', name: 'Banyak Cerita',       price: 150, minCred: 20,  desc: 'Selalu ada cerita buat dibagi.' },
    { id: 'beban',   name: 'Figuran Utama',           price: 180, minCred: 25,  desc: 'Bukan pemeran utama, tapi susah dilupain.' },
    { id: 'admin',   name: 'Di Balik Layar', price: 250, minCred: 50,  desc: 'Nggak harus selalu jadi pusat perhatian.' },
    { id: 'spill',   name: 'Bukan Rahasia',         price: 300, minCred: 75,  desc: 'Ada cerita yang cukup disimpan sendiri.' },
    { id: 'kalong',  name: 'Anak Malam',      price: 350, minCred: 90,  desc: 'Punya dunianya sendiri selepas tengah malam.' },
    { id: 'fomo',    name: 'Salah Frekuensi',          price: 450, minCred: 120, desc: 'Punya cara sendiri buat menikmati hidup.' },
    { id: 'sepuh',   name: 'Muka Lama',   price: 650, minCred: 200, desc: 'Selalu punya tempat di tongkrongan.' },
    { id: 'donatur', name: 'Edisi Langka', price: 900, minCred: 300, desc: 'Nggak perlu banyak kata buat jadi berbeda.' }
  ];

  var ACHIEVEMENT_TITLES = [
    { id: 'first_fire',   name: 'Satu Frekuensi', req: 'Lencana Spark edisi lama' },
    { id: 'cctv',         name: 'Selalu Hadir',        req: 'Setor harian 14 hari berturut-turut' },
    { id: 'kang_goreng',  name: 'Banyak Aksi',      req: 'Selesaikan 10 misi atau kumpulkan 150 Cred' },
    { id: 'mak_comblang', name: 'Bawa Teman',     req: 'Miliki 5 referral yang tercatat' },
    { id: 'gak_napak',    name: 'Lingkar Dekat',  req: 'Lencana relasi edisi lama' }
  ];

  function getRankByCred(cred) {
    var c = Number(cred) || 0;
    for (var i = 0; i < CRED_RANKS.length; i++) {
      if (c >= CRED_RANKS[i].minCred) return CRED_RANKS[i];
    }
    return CRED_RANKS[CRED_RANKS.length - 1];
  }

  function parseUnlocked(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map(String);
    try {
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map(String) : [];
    } catch (_) {
      return [];
    }
  }

  function getTongkronganTier(u) {
    var cred = Number(u.cred) || 0;
    var rank = getRankByCred(cred);
    var activeId = (titleState && titleState.activeTitleId !== undefined)
      ? titleState.activeTitleId
      : (u.activeTitleId || u.active_title || '');

    if (activeId) {
      var found = SHOP_TITLES.concat(ACHIEVEMENT_TITLES).find(function (t) { return t.id === activeId; });
      if (found) return { icon: rank.badge, title: found.name, isCustom: true, rankTitle: rank.title };
    }
    return { icon: rank.badge, title: rank.title, isCustom: false, rankTitle: rank.title };
  }

  async function apiGetTitles() {
    if (API && typeof API.get === 'function') {
      return API.get('/api/titles');
    }
    var base = (CFG && CFG.API_URL) ? CFG.API_URL.replace(/\/+$/, '') : '';
    var initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
    var r = await fetch(base + '/api/titles', {
      headers: initData ? { 'x-telegram-init-data': initData } : {}
    });
    return r.json();
  }

  function syncTitleStateToUser(data) {
    if (!data || !data.ok) return;
    titleState = data;
    if (S.user) {
      S.user.psc = data.psc == null ? S.user.psc : Number(data.psc);
      S.user.cred = data.cred == null ? S.user.cred : Number(data.cred);
      S.user.active_title = data.activeTitleId || '';
      S.user.activeTitleId = data.activeTitleId || '';
      S.user.unlocked_titles = JSON.stringify(data.unlockedIds || []);
    }
  }

  function compressBannerIfNeeded(file) {
    return new Promise(function (resolve) {
      if (!file || file.type === 'image/gif' || !file.type.startsWith('image/')) {
        resolve(file);
        return;
      }
      var img = new Image();
      var objUrl = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(objUrl);
        var maxW = 1280;
        var w = img.width;
        var h = img.height;
        if (w <= maxW && file.size <= 1.2 * 1024 * 1024) {
          resolve(file);
          return;
        }
        if (w > maxW) {
          h = Math.round(h * (maxW / w));
          w = maxW;
        }
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(function (blob) {
          resolve(blob ? new File([blob], 'banner.jpg', { type: 'image/jpeg' }) : file);
        }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(objUrl); resolve(file); };
      img.src = objUrl;
    });
  }

  function renderPunkCard(u) {
    var dg = (u.memberNo || 'ID belum tersedia').replace('PSK-', '');
    var tier = getTongkronganTier(u);
    var skinItem = u.equippedSkinId ? C.findItem(u.equippedSkinId) : null;
    var skinCls = skinItem && skinItem.skinClass ? ' ' + skinItem.skinClass : '';

    return (
      '<div class="flip" data-act="pid-flip" role="button" tabindex="0" aria-label="Kartu PunkID. Tap untuk memutar">' +
        '<div class="cd">' +
          '<div class="fc' + skinCls + '">' +
            '<div class="cr"><b class="br">PUNKSHIT.OS</b><span>' + C.esc(tier.title) + '</span></div>' +
            '<div class="cr">' +
              '<div style="display:flex;align-items:center;gap:10px">' +
                C.renderAvatar(u, 'mini') +
                '<div><div style="font-weight:700;font-size:15px">' + C.esc(u.name) + '</div><small style="opacity:.8">' + (u.username ? '@' + C.esc(u.username) : C.esc(u.memberNo)) + '</small></div>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="cn">PSK ' + C.esc(dg) + ' •••• ••••</div>' +
              '<div class="cr"><b>' + C.esc(u.presence || '☕ Nongki Santai') + '</b><small>SALDO ' + (u.psc || 0) + ' PSC</small></div>' +
            '</div>' +
          '</div>' +
          '<div class="fc fb">' +
            '<div class="mag"></div>' +
            '<div class="sig">' + C.esc(u.name) + '</div>' +
            '<div class="stt">' +
              '<div><b>' + (u.cred || 0) + '</b>Cred</div>' +
              '<div><b>' + (S.inv ? S.inv.length : 0) + '</b>Item</div>' +
            '</div>' +
            '<div class="tn">Kartu member Punkshit</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function groupInventoryByType(type) {
    var map = {};
    var list = [];
    (S.inv || []).forEach(function (x) {
      var it = C.findItem(x.itemId);
      if (!it || it.type !== type) return;
      if (!map[it.id]) {
        map[it.id] = { item: it, count: 1 };
        list.push(map[it.id]);
      } else {
        map[it.id].count += 1;
      }
    });
    return list;
  }

  function limitedTag(it) {
    if (!it) return '';
    var isLim = it.isLimited || it.isArchived || String(it.rarity || '').toLowerCase().indexOf('limited') !== -1;
    return isLim ? '<span class="lim-tag">Edisi terbatas</span>' : '';
  }

  let profileTab='profile', profileOwner;
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-pid38]');
    if(!t)return;
    profileTab=t.dataset.pid38;
    const box=t.closest('.pid38');
    box.querySelectorAll('[data-pid38]').forEach(b=>b.setAttribute('aria-pressed',String(t===b)));
    box.querySelectorAll('[data-page38]').forEach(page=>page.hidden=page.dataset.page38!==profileTab);
  });
  function renderGue() {
    var u = S.user || {};
    var tier = getTongkronganTier(u);

    var bannerStyle = u.bannerUrl
      ? 'background-image:url(\'' + C.esc(API.assetUrl(u.bannerUrl)) + '\');background-size:cover;background-position:center'
      : 'background:radial-gradient(circle at 25% 20%,#8FC7FF,transparent 55%),linear-gradient(135deg,#176BFF,#0b2a6e)';

    var gifts = groupInventoryByType('gift');
    var borders = groupInventoryByType('border');
    var skins = groupInventoryByType('skin');
    var pinnedIds = M.getPinnedList ? M.getPinnedList(u) : (Array.isArray(u.pinnedGifts) ? u.pinnedGifts : []);

    var roleBadge = (u.role && u.role !== 'member')
      ? '<span class="role-tag">' + C.esc(u.role) + '</span>'
      : '';

    const currentPhoto=String(u.photoUrl||'');
    const isTele=currentPhoto.includes('/pfp-')||/^https:\/\/(?:t\.me|[^/]+\.telegram-cdn\.org)\//i.test(currentPhoto);
    const photoSource=currentPhoto?(isTele?'Telegram':'Foto profil tersimpan'):'Inisial sampai foto tersedia';
    if(profileOwner!==u.id){profileOwner=u.id;profileTab='profile'}
    const page=k=>'<section data-page38="'+k+'"'+(profileTab===k?'':' hidden')+'>';
    const display=pinnedIds.map(id=>C.findItem(id)).filter(Boolean).slice(0,6);
    const shelf=display.length?'<div class="shelf38">'+display.map(it=>
      '<div>'+C.renderItemVisual(it,42,false)+'<small>'+C.esc(it.name)+'</small></div>').join('')+'</div>':
      '<button class="empty38" data-act="pid-customize">Pilih hadiah untuk dipajang ›</button>';
    return (
      '<section class="pid38">'+
      '<div class="pc id42 lp-profile" data-living-member="' + C.esc(u.id) + '" style="margin-bottom:10px;overflow:visible">' +
        '<div class="cv" style="'+(u.bannerUrl?bannerStyle:'')+'"><span>PUNKSHIT &nbsp; / &nbsp; ID</span><span>'+C.esc(u.memberNo||'')+'</span></div>'+
          '<div class="pb"><div class="identity42"><div class="portrait43"><div class="av-slot">'+C.renderAvatar(u,'full')+'</div></div>'+
          '<div class="name42"><div class="nm">'+C.esc(u.name)+' '+roleBadge+'</div>'+
          '<div class="hd">'+(u.username?'@'+C.esc(u.username):'')+'</div><span class="title42">'+C.esc(tier.title)+'</span></div></div>'+
          (u.bio ? '<p class="bio">' + C.esc(u.bio) + '</p>' : '') +
          (u.spotifyUrl && M.renderSpotifyCard ? M.renderSpotifyCard(u.spotifyUrl) : '') +
          '<div class="quick42"><button data-new36>＋ Story</button><button data-act="pid-edit">Edit profil</button><button data-act="pid-copy-id" aria-label="Salin ID">Salin ID</button></div>'+
          '<div class="source55"><span>Foto aktif · '+photoSource+'</span><button data-act="pid-photo55">Pakai foto Telegram</button></div>'+
        '</div></div>'+

      '<nav aria-label="Bagian PunkID">'+[['profile','Profil'],['card','Kartu'],['items','Koleksi']].map(([key,label])=>
        '<button data-pid38="'+key+'" aria-pressed="'+(key===profileTab)+'">'+label+'</button>').join('')+'</nav>'+
      page('profile')+
      '<div class="tray42"><div><h3>Pajangan</h3><button data-act="pid-customize">Atur profil ›</button></div>'+shelf+'</div>'+
      '<div class="private42" data-owner42="'+C.esc(u.id)+'"><div><h3>Ruang pribadi</h3><small>Hanya lu</small></div>'+
      '<button data-w41="profile"><small>Chapter terbaru</small><b data-ch42>Riwayat identitas ›</b></button>'+
      '<button data-w41="profile"><small>Primary Spark</small><b data-sp42>Pilih partner ›</b></button>'+
      '<button data-w41="bag"><small>Koleksi permanen</small><b data-bag42>Lihat koleksi ›</b></button>'+
      '<button data-archive36><small>Story</small><b>Buka arsip ›</b></button></div>'+
      '<div class="settings42"><button data-act="pid-presence-sheet">Status <strong>'+C.esc(u.presence||'Atur status')+' ›</strong></button>'+
      '<button data-act="pid-titles-sheet">Gelar <strong>'+C.esc(tier.title)+' ›</strong></button>'+
      '<button data-act="app" data-id="spark">Spark <strong>Buka relasi ›</strong></button>'+
      '<button data-open-memory-box>Trace <strong>Kenangan ›</strong></button></div>'+

      '</section>'+page('card')+
      '<h3 class="gh">Kartu PunkID</h3>' +
      renderPunkCard(u) + '<p class="hint38">Ketuk kartu untuk melihat sisi belakang.</p></section>'+page('items')+

      '<details open class="lp-collection"><summary>Desain & koleksi profil</summary>' +
      '<h3 class="gh">Desain kartu</h3>' +
      (skins.length
        ? '<div class="hs" style="margin-bottom:14px">' +
            '<button data-act="pid-equip-skin" data-id="" class="' + (!u.equippedSkinId ? 'on' : '') + '"><div style="height:56px;display:grid;place-items:center;font-size:20px"></div>Bawaan</button>' +
            skins.map(function (entry) {
              var it = entry.item;
              var active = u.equippedSkinId === it.id;
              return '<button data-act="pid-equip-skin" data-id="' + C.esc(it.id) + '" class="' + (active ? 'on' : '') + '">' + C.renderItemVisual(it, 56, false) + '<span>' + C.esc(it.name) + '</span>' + limitedTag(it) + '</button>';
            }).join('') +
          '</div>'
        : '<div class="grp" style="margin-bottom:14px"><div class="rw"><small>Belum punya Card Skin. Mampir ke Lapak Rongsok buat cek koleksinya!</small></div></div>') +

      '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px">' +
        '<h3 class="gh" style="margin:0">Dekorasi avatar</h3>' +
        (u.equippedBorderId ? '<button class="pill" style="font-size:11px" data-act="pid-tune-border" data-id="' + C.esc(u.equippedBorderId) + '">Atur posisi</button>' : '') +
      '</div>' +
      (borders.length
        ? '<div class="hs" style="margin-bottom:14px;margin-top:8px">' +
            '<button data-act="pid-equip-border" data-id="" class="' + (!u.equippedBorderId ? 'on' : '') + '"><div style="height:56px;display:grid;place-items:center;font-size:20px"></div>Lepas</button>' +
            borders.map(function (entry) {
              var it = entry.item;
              var active = u.equippedBorderId === it.id;
              var qtyTag = entry.count > 1 ? ' (x' + entry.count + ')' : '';
              return '<button data-act="pid-equip-border" data-id="' + C.esc(it.id) + '" class="' + (active ? 'on' : '') + '">' + C.renderItemVisual(it, 56, false) + '<span>' + C.esc(it.name + qtyTag) + '</span>' + limitedTag(it) + '</button>';
            }).join('') +
          '</div>'
        : '<div class="grp" style="margin-bottom:14px;margin-top:8px"><div class="rw"><small>Belum punya Avatar Border. Cek koleksi di Lapak Rongsok yuk!</small></div></div>') +

      '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px">' +
        '<h3 class="gh" style="margin:0">Hadiah profil (' + pinnedIds.length + '/6 terpasang)</h3>' +
        (pinnedIds.length ? '<button class="pill" style="font-size:11px" data-act="pid-tune-gift">Atur hadiah</button>' : '') +
      '</div>' +
      (gifts.length
        ? '<div class="hs" style="margin-top:8px">' +
            '<button data-act="pid-pin-gift" data-id="" class="' + (!pinnedIds.length ? 'on' : '') + '"><div style="height:58px;display:grid;place-items:center;font-size:20px"></div>Lepas semua</button>' +
            gifts.map(function (entry) {
              var it = entry.item;
              var active = pinnedIds.indexOf(it.id) !== -1;
              var qtyTag = entry.count > 1 ? ' (x' + entry.count + ')' : '';
              return '<button data-act="pid-pin-gift" data-id="' + C.esc(it.id) + '" class="' + (active ? 'on' : '') + '">' + C.renderItemVisual(it, 58, false) + '<span>' + C.esc(it.name + qtyTag) + '</span>' + limitedTag(it) + '</button>';
            }).join('') +
          '</div>'
        : '<div class="grp" style="margin-top:8px"><div class="rw"><small>Belum ada hadiah yang bisa dipajang.</small></div></div>') + '</details></section></section>'
    );
  }

  M.resolveProfileTitle = function(u) {
    var rank = getRankByCred(u.cred);
    var id = u.activeTitleId || u.active_title || '';
    var item = SHOP_TITLES.concat(ACHIEVEMENT_TITLES)
      .find(function(t){ return t.id === id; });
    return {
      badge: '',
      title: item ? item.name : rank.title,
      display: item ? item.name : rank.title
    };
  };

  C.Views.gue = renderGue;
  C.renderPunkCard = renderPunkCard;

  function renderTitlesSheetHTML() {
    var u = S.user || {};
    var cred = titleState ? Number(titleState.cred) : (Number(u.cred) || 0);
    var psc = titleState ? Number(titleState.psc) : (Number(u.psc) || 0);
    var rank = titleState ? titleState.rank : getRankByCred(cred);
    var activeId = titleState ? (titleState.activeTitleId || '') : (u.activeTitleId || u.active_title || '');
    var unlockedIds = titleState ? (titleState.unlockedIds || []) : parseUnlocked(u.unlocked_titles);

    var shopList = (titleState && titleState.shopTitles) ? titleState.shopTitles : SHOP_TITLES.map(function (t) {
      return {
        id: t.id, name: t.name, price: t.price, minCred: t.minCred, desc: t.desc,
        unlocked: unlockedIds.indexOf(t.id) !== -1,
        equipped: activeId === t.id,
        canAfford: psc >= t.price,
        credMet: cred >= t.minCred
      };
    });

    var achList = (titleState && titleState.achievementTitles) ? titleState.achievementTitles : ACHIEVEMENT_TITLES.map(function (t) {
      return {
        id: t.id, name: t.name, req: t.req,
        unlocked: unlockedIds.indexOf(t.id) !== -1,
        equipped: activeId === t.id
      };
    });

    var isDefault = !activeId;

    return (
      '<h2 style="margin-bottom:4px">Koleksi label</h2>' +
      '<p class="sub">Level mengikuti Cred lu. Pilih label buat personalisasi profil.</p>' +

      '<div style="display:flex;gap:8px;margin-bottom:14px">' +
        '<div style="flex:1;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06)">' +
          '<small style="display:block;font-size:11px;opacity:.7">Pangkat Cred (' + cred + ')</small>' +
          '<b style="font-size:13.5px">' + C.esc(rank.title) + '</b>' +
        '</div>' +
        '<div style="flex:1;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06)">' +
          '<small style="display:block;font-size:11px;opacity:.7">Saldo Dompet</small>' +
          '<b style="font-size:13.5px">' + psc + ' PSC</b>' +
        '</div>' +
      '</div>' +

      '<label>Level keaktifan</label>' +
      '<div class="grp" style="margin-bottom:14px">' +
        '<div class="rw">' +
          '<div><b>' + C.esc(rank.title) + '</b><small>Otomatis berubah ngikutin total Cred lo di markas</small></div>' +
          '<button class="pill' + (isDefault ? ' on' : '') + '" data-act="pid-title-act" data-type="EQUIP_TITLE" data-id=""' + (isDefault ? ' disabled' : '') + '>' + (isDefault ? 'Dipakai' : 'Pakai') + '</button>' +
        '</div>' +
      '</div>' +

      '<label>Koleksi label</label>' +
      '<div class="grp" style="margin-bottom:14px">' +
        shopList.map(function (t) {
          var btn = '';
          if (t.equipped) {
            btn = '<button class="pill on" disabled>Dipakai</button>';
          } else if (t.unlocked) {
            btn = '<button class="pill" data-act="pid-title-act" data-type="EQUIP_TITLE" data-id="' + C.esc(t.id) + '">Pasang</button>';
          } else if (t.credMet && t.canAfford) {
            btn = '<button class="pill" style="background:var(--gblue);color:#fff" data-act="pid-title-act" data-type="BUY_TITLE" data-id="' + C.esc(t.id) + '">' + t.price + ' PSC</button>';
          } else {
            btn = '<button class="pill" style="opacity:.45" disabled>' + t.price + ' PSC</button>';
          }
          return (
            '<div class="rw">' +
              '<div style="padding-right:8px">' +
                '<b>' + C.esc(t.name) + '</b>' +
                '<small>' + C.esc(t.desc) + ' · <b>Min. ' + t.minCred + ' Cred</b></small>' +
              '</div>' +
              btn +
            '</div>'
          );
        }).join('') +
      '</div>' +

      '<label>Pencapaian</label>' +
      '<div class="grp">' +
        achList.map(function (t) {
          var btn = t.equipped
            ? '<button class="pill on" disabled>Dipakai</button>'
            : (t.unlocked
                ? '<button class="pill" data-act="pid-title-act" data-type="EQUIP_TITLE" data-id="' + C.esc(t.id) + '">Pasang</button>'
                : '<button class="pill" style="opacity:.45" disabled>Terkunci</button>');
          return (
            '<div class="rw">' +
              '<div style="padding-right:8px"><b>' + C.esc(t.name) + '</b><small>' + C.esc(t.req) + '</small></div>' +
              btn +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  async function openTitlesSheet() {
    C.sheet(renderTitlesSheetHTML());
    try {
      var res = await apiGetTitles();
      if (res && res.ok) {
        syncTitleStateToUser(res);
        C.sheet(renderTitlesSheetHTML());
      }
    } catch (_) {}
  }

  M.profileActions = {
    compressBannerIfNeeded: compressBannerIfNeeded,
    openTitlesSheet: openTitlesSheet,
    syncTitleStateToUser: syncTitleStateToUser,
    renderTitlesSheetHTML: renderTitlesSheetHTML
  };
})();
