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
      var it = C.findItem(typeof x==='string'?x:x.itemId||x.item_id||x.id);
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

  function ids62(u) {
    return Array.isArray(u.pinnedGifts) ? u.pinnedGifts : (u.pinnedGiftId ? [u.pinnedGiftId] : []);
  }

  function items62(u) {
    const stored=Array.isArray(u.pinnedGiftItems)?u.pinnedGiftItems:[];
    const list=[...new Set(ids62(u).map(String))].map(id=>C.findItem(id)||stored.find(it=>String(it.id)===id)).filter(Boolean);
    const lead=list.findIndex(it=>String(it.id)===u.showcase62?.featured);
    if(lead>0)list.unshift(...list.splice(lead,1));
    return list;
  }

  M.hero62=(u,owner=false)=>{
    const title=M.resolveProfileTitle(u).display;
    const cover=u.bannerUrl ? '<img class="pid62-cover" src="'+C.esc(API.assetUrl(u.bannerUrl))+'" alt="">' : '';
    const pins=items62(u).slice(0,3);
    const avatar=C.renderAvatar({...u,pinnedGifts:[],pinnedGiftId:''},'full');
    return '<header class="pid62-hero">'+cover+
      (u.memberNo?'<span class="pid64-id">'+C.esc(u.memberNo)+'</span>':'')+
      (pins.length?'<div class="pid64-pins" role="group" aria-label="Hadiah yang dipajang">'+pins.map(it=>
        '<button type="button" data-pid-gift64="'+C.esc(it.id)+'" aria-label="Lihat '+C.esc(it.name)+'" title="'+C.esc(it.name)+'">'+C.renderItemVisual(it,35,false)+'</button>').join('')+'</div>':'')+
      '<div class="pid62-identity">'+avatar+'<div><h2>'+C.esc(u.name||'Warga')+'</h2>'+
      '<p>'+(u.username?'@'+C.esc(u.username):C.esc(title))+'</p></div></div></header>'+
      (u.spotifyUrl&&M.renderSpotifyCard?M.renderSpotifyCard(u.spotifyUrl):'')+
      (owner?'<div class="pid62-owner-actions"><button type="button" data-act="pid-edit">Edit profil</button><button type="button" data-new36>Story baru</button><button type="button" data-act="pid-pin63">Pajang item</button></div>':'');
  };

  function profileNav64(tabs,active){
    return '<nav class="pid64-tabs" aria-label="Bagian PunkID">'+tabs.map(([key,label])=>
      '<button type="button" data-pid38="'+key+'" aria-pressed="'+(key===active)+'">'+label+'</button>').join('')+'</nav>';
  }
  function profilePage64(key,active){
    return '<section data-page38="'+key+'"'+(active===key?'':' hidden')+'>';
  }

  M.shelf62=(u,owner=false)=>{
    const show=u.showcase62||{};
    return (u.bio?'<p class="pid62-bio">'+C.esc(u.bio)+'</p>':'')+
      (show.chapter?'<section class="pid62-chapter"><small>Chapter</small><h3>'+C.esc(show.chapter)+'</h3>'+
        (show.note?'<p>'+C.esc(show.note)+'</p>':'')+'</section>':'')+
      (owner?'<button type="button" class="pid64-text-action" data-act="pid-display62">Atur etalase & chapter</button>':'');
  };

  M.gifts64=(u,owner=false)=>{
    const show=u.showcase62||{},items=items62(u);
    return '<section class="pid64-gifts" aria-label="Pajangan profil">'+
      (items.length?'<div class="pid64-gift-list">'+items.map((it,i)=>
        '<details data-pid-item64="'+C.esc(it.id)+'"><summary>'+C.renderItemVisual(it,40,false)+'<strong>'+C.esc(it.name)+'</strong><span aria-hidden="true">›</span></summary>'+
        '<div class="pid64-gift-info">'+(i<3?'Tersemat di sampul':'Dipajang di profil')+
        (show.caption&&show.featured===String(it.id)?'<p>'+C.esc(show.caption)+'</p>':'')+'</div></details>').join('')+'</div>':
        '<p>'+ (owner?'Pilih hadiah dari koleksi buat dipajang di sini.':'Belum ada hadiah yang dipajang.')+'</p>')+
      (owner?'<button type="button" class="pid64-text-action" data-act="'+(items.length?'pid-display62':'pid-pin63')+'">'+
        (items.length?'Atur etalase':'Pilih hadiah')+'</button>':'')+'</section>';
  };

  M.publicBody64=u=>profileNav64([['profile','Tentang'],['gifts','Hadiah']],'profile')+
    profilePage64('profile','profile')+M.shelf62(u)+'</section>'+
    profilePage64('gifts','profile')+M.gifts64(u)+'</section>';

  function choosePin63(){
    const uid=String(S.user?.id||'');
    if(!uid)return;
    const owned=groupInventoryByType('gift').map(({item})=>item),shown=ids62(S.user).map(String);
    C.sheet('<form class="pid62-form pid63-pin"><h2>Pajang item</h2><p>'+shown.length+'/6 slot etalase terpakai · terlihat oleh warga.</p>'+
      (!owned.length?'<p>Belum ada Gift Pin di koleksi lu.</p><button type="button" data-act="app" data-id="lapak">Buka Lapak</button>':
        '<div class="pid63-list">'+owned.map(item=>'<label><input type="radio" name="pin" value="'+C.esc(item.id)+'" required>'+C.renderItemVisual(item,42,false)+'<span>'+C.esc(item.name)+(shown.includes(String(item.id))?' <small>Sudah dipajang</small>':'')+'</span></label>').join('')+'</div>'+
        '<label><input type="checkbox" name="lead" checked> Jadikan pajangan pertama di sampul</label><button type="submit">Simpan pajangan</button><p role="status"></p>')+'</form>');
    const form=document.querySelector('.pid63-pin');
    if(!form||!owned.length)return;
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('[type=submit]'),fields=new FormData(form),id=String(fields.get('pin')||'');
      if(button.disabled||String(S.user?.id)!==uid||!owned.some(item=>String(item.id)===id))return;
      button.disabled=true;
      try{
        const result=await API.post('/api/profile/showcase62',{pinItem:id,lead:fields.has('lead')});
        if(!form.isConnected||uid!==String(S.user?.id))return;
        if(uid!==String(result?.user?.id))throw Error('Pajangan belum tersimpan.');
        S.user=result.user;C.shut();C.refresh();C.notify('PUNKSHIT','Etalase','Benda tersimpan di profil.');
      }catch(err){if(form.isConnected&&uid===String(S.user?.id))form.querySelector('[role=status]').textContent=err.message}
      finally{button.disabled=false}
    };
  }

  function editDisplay62(){
    const u=S.user||{},show=u.showcase62||{},items=items62(u);
    C.sheet('<form class="pid62-form"><h2>Atur etalase</h2><p>Isian ini bisa dilihat warga. Chapter privat tetap di riwayat lu.</p>'+
      '<label>Chapter aktif<input name="chapter" maxlength="52" value="'+C.esc(show.chapter||'')+'" placeholder="Contoh: STATION 192X"></label>'+
      '<label>Satu kalimat<textarea name="note" maxlength="96" rows="2">'+C.esc(show.note||'')+'</textarea></label>'+
      '<label>Benda andalan<select name="featured"><option value="">Ikuti urutan pajangan</option>'+items.map(it=>'<option value="'+C.esc(it.id)+'"'+(show.featured===String(it.id)?' selected':'')+'>'+C.esc(it.name)+'</option>').join('')+'</select></label>'+
      '<label>Caption benda<textarea name="caption" maxlength="100" rows="2">'+C.esc(show.caption||'')+'</textarea></label>'+
      '<button class="btn" type="submit">Simpan etalase</button><p role="status"></p></form>');
    const form=document.querySelector('.pid62-form'),uid=String(u.id||'');
    if(!form)return;
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('button[type=submit]');
      if(button.disabled||String(S.user?.id||'')!==uid)return;
      button.disabled=true;
      try{
        const fields=Object.fromEntries(new FormData(form));
        const result=await API.post('/api/profile/showcase62',fields);
        if(String(S.user?.id||'')!==uid || !form.isConnected)return;
        if(String(result?.user?.id||'')!==uid)throw Error('Profil belum tersimpan.');
        S.user=result.user; C.shut();C.refresh();C.notify('PUNKSHIT','Etalase','Pajangan profil tersimpan.');
      }catch(err){if(form.isConnected)form.querySelector('[role=status]').textContent=err.message}
      finally{button.disabled=false}
    };
    const featured=form.querySelector('[name=featured]'), caption=form.querySelector('[name=caption]');
    const sync=()=>{caption.disabled=!featured.value; if(!featured.value)caption.value=''};
    featured.addEventListener('change',()=>{caption.value='';sync()});sync();
  }

  document.addEventListener('click',e=>{if(e.target.closest('[data-act="pid-display62"]'))editDisplay62();else if(e.target.closest('[data-act="pid-pin63"]'))choosePin63()});

  let profileTab='profile', profileOwner;
  function selectProfile64(box,key){
    if(box.classList.contains('pid38'))profileTab=key;
    box.querySelectorAll('[data-pid38]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pid38===key)));
    box.querySelectorAll('[data-page38]').forEach(page=>page.hidden=page.dataset.page38!==key);
  }
  document.addEventListener('click',e=>{
    const pin=e.target.closest('[data-pid-gift64]');
    const tab=e.target.closest('[data-pid38]');
    const box=(pin||tab)?.closest('.pid62');
    if(!box)return;
    selectProfile64(box,pin?'gifts':tab.dataset.pid38);
    if(!pin)return;
    box.querySelectorAll('[data-pid-item64]').forEach(item=>{
      item.open=item.dataset.pidItem64===pin.dataset.pidGift64;
      if(item.open){
        const summary=item.querySelector('summary');
        if(summary)summary.focus();
      }
    });
  });
  function renderGue() {
    var u = S.user || {};
    var tier = getTongkronganTier(u);

    var gifts = groupInventoryByType('gift');
    var borders = groupInventoryByType('border');
    var skins = groupInventoryByType('skin');
    var pinnedIds = M.getPinnedList ? M.getPinnedList(u) : ids62(u);
    if(profileOwner!==u.id){profileOwner=u.id;profileTab='profile'}
    const page=k=>profilePage64(k,profileTab);
    return (
      '<section class="pid38 pid62">'+M.hero62(u,true)+
      profileNav64([['profile','Tentang'],['gifts','Hadiah'],['card','Kartu'],['items','Koleksi']],profileTab)+
      page('profile')+
      M.shelf62(u,true)+
      '<details class="pid62-settings"><summary>Ruang pribadi & pengaturan</summary>'+
      '<div class="private42" data-owner42="'+C.esc(u.id)+'"><div><h3>Ruang pribadi</h3><small>Hanya lu</small></div>'+
      '<button data-w41="profile"><small>Chapter terbaru</small><b data-ch42>Riwayat identitas ›</b></button>'+
      '<button data-w41="profile"><small>Primary Spark</small><b data-sp42>Pilih partner ›</b></button>'+
      '<button data-w41="bag"><small>Koleksi permanen</small><b data-bag42>Lihat koleksi ›</b></button>'+
      '<button data-archive36><small>Story</small><b>Buka arsip ›</b></button></div>'+
      '<div class="settings42"><button data-act="pid-presence-sheet">Status <strong>'+C.esc(u.presence||'Atur status')+' ›</strong></button>'+
      '<button data-act="pid-titles-sheet">Gelar <strong>'+C.esc(tier.title)+' ›</strong></button>'+
      '<button data-act="app" data-id="spark">Spark <strong>Buka relasi ›</strong></button>'+
      '<button data-open-memory-box>Trace <strong>Kenangan ›</strong></button>'+
      '<button data-act="pid-photo55">Foto profil <strong>Pakai foto Telegram ›</strong></button>'+
      '<button data-act="pid-copy-id">ID <strong>Salin ›</strong></button></div></details>'+

      '</section>'+page('gifts')+M.gifts64(u,true)+'</section>'+page('card')+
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
