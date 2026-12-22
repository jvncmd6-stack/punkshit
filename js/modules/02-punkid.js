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
    if(Array.isArray(u.coverOrder67)&&u.coverOrder67.length){
      const order=new Set(u.coverOrder67.map(String));
      return [...Array.from(order,id=>list.find(it=>String(it.id)===id)).filter(Boolean),...list.filter(it=>!order.has(String(it.id)))];
    }
    return list;
  }

  const bounded67=(n,min,max,fallback)=>Math.max(min,Math.min(max,n!=null&&Number.isFinite(Number(n))?Number(n):fallback));
  const borderLimits671={x:[-35,35],y:[-45,45],scale:[.6,1.6]};
  function border67(u){
    const id=u.equippedBorderId, raw=u.borderAdj?.[id]||{};
    return {id,x:bounded67(raw.x,...borderLimits671.x,0),y:bounded67(raw.y,...borderLimits671.y,0),scale:bounded67(raw.scale,...borderLimits671.scale,1)};
  }

  const profile65Icon=(d)=>'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';

  function dated65(date) {
    const m=/^(\d{2})-(\d{2})$/.exec(String(date||''));
    const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    return m&&+m[2]>0&&+m[2]<=12&&+m[1]>0&&+m[1]<=[31,29,31,30,31,30,31,31,30,31,30,31][+m[2]-1] ? +m[1]+' '+months[+m[2]-1] : '';
  }

  function mediaLink65(value){
    if(typeof value!=='string'||value.length>400)return '';
    try{
      const u=new URL(value), h=u.hostname.toLowerCase(), p=u.pathname;
      if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
      const good=
        (h==='youtu.be'&&/^\/[\w-]{11}\/?$/.test(p))||
        (['youtube.com','www.youtube.com','m.youtube.com'].includes(h)&&
          ((p==='/watch'&&/^[\w-]{11}$/.test(u.searchParams.getAll('v').length===1?u.searchParams.get('v')||'':''))||/^\/(shorts|live)\/[\w-]{11}\/?$/.test(p)))||
        (['instagram.com','www.instagram.com'].includes(h)&&/^\/(reel|p)\/[\w-]{4,30}\/?$/.test(p))||
        (['tiktok.com','www.tiktok.com'].includes(h)&&/^\/@[A-Za-z0-9_.]{1,35}\/video\/\d{8,25}\/?$/.test(p))||
        (h==='vm.tiktok.com'&&/^\/[A-Za-z0-9]{4,30}\/?$/.test(p))||
        (h==='t.me'&&/^\/[A-Za-z][A-Za-z0-9_]{3,31}\/[1-9]\d{0,11}\/?$/.test(p));
      return good?u.href:'';
    }catch{return '';}
  }

  function mediaRows65(u){
    return (Array.isArray(u.profile65?.media)?u.profile65.media:[]).slice(0,3).map(row=>{
      const url=mediaLink65(row?.url),title=typeof row?.title==='string'?row.title.trim().slice(0,56):'';
      const raw=typeof row?.thumbnail==='string'?row.thumbnail:'';
      const thumbnail=/^\/uploads\/profile65\/[a-f0-9]{32}\.webp$/.test(raw)?API.assetUrl(raw):
        /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\/(hqdefault|mqdefault|sddefault|maxresdefault|default)\.jpg$/i.test(raw)?raw:'';
      return url&&title?{title,url,thumbnail,storedThumbnail:thumbnail?raw:''}:null;
    }).filter(Boolean);
  }

  const giftMark65='<svg viewBox="0 0 32 32" aria-hidden="true" fill="none"><rect x="5" y="12" width="22" height="15" rx="3" fill="#996e93"/><path d="M4 13a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v3H4z" fill="#ddadbc"/><path d="M16 27V11m0 0c-8 .3-9-6-5-6 3 0 5 6 5 6m0 0c8 .3 9-6 5-6-3 0-5 6-5 6" stroke="#f4c6ba" stroke-width="2" stroke-linecap="round"/></svg>';
  function giftVisual65(it){
    const raw=String(it.imageUrl||it.image_url||it.url||'').trim();
    const valid=/^(https?:\/\/[^\s]+|\/?(?:uploads|assets)\/[a-z\d_./%?-]+)$/i.test(raw)&&!/(?:\.|%2e)(?:\.|%2e)(?:\/|%2f)/i.test(raw);
    const path=String(it.svgPath||it.svg_path||'');
    const draw=path.length<=1800&&/^[MLHVCSQTAZmlhvcsqtaz\d.eE ,+\n\r\t-]+$/.test(path)
      ? '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+C.esc(path)+'" fill="#d5a789" stroke="#ffe1cc" stroke-width="2" stroke-linejoin="round"/></svg>' : giftMark65;
    return '<span class="pid65-item-art" aria-hidden="true">'+
      (valid&&!/\.(webm|mp4|gif|apng)(?:[?#]|$)/i.test(raw)?'<img src="'+C.esc(API.assetUrl(raw))+'" alt="" referrerpolicy="no-referrer" data-pid65-art>':'')+draw+'</span>';
  }

  function creator65(it){
    const names=Array.isArray(it.creators)?it.creators.map(c=>c?.username?'@'+String(c.username).replace(/^@/,''):c?.name).filter(Boolean):[];
    return names.length?names.slice(0,3).join(' · '):String(it.creatorName||it.creator_name||'');
  }

  function mediaPage65(u,owner){
    const items=mediaRows65(u);
    return '<section class="pid65-media" aria-label="Media profil">'+
      (items.length?'<div class="pid65-media-title"><h3>Edit pilihan</h3></div><div class="pid65-media-grid">'+items.map(({title,url,thumbnail})=>
        '<a href="'+C.esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="Buka edit: '+C.esc(title)+'">'+
        '<span class="pid65-media-frame">'+(thumbnail?'<img src="'+C.esc(thumbnail)+'" alt="" referrerpolicy="no-referrer" loading="lazy" data-pid65-art>':'')+
        '<span>'+profile65Icon('M9 5v14l11-7Z')+'</span></span><b>'+C.esc(title)+'</b></a>').join('')+'</div>':
        (owner?'<p>Belum ada edit. Tambahkan sampai tiga tautan media publik.</p>':''))+
      (owner?'<button type="button" class="pid64-text-action" data-act="pid-presentation65">Atur media profil</button>':'')+'</section>';
  }

  M.hero62=(u,owner=false,actions='',menu='')=>{
    const title=M.resolveProfileTitle(u).display;
    const cover=u.bannerUrl ? '<img class="pid62-cover" src="'+C.esc(API.assetUrl(u.bannerUrl))+'" alt="" data-pid65-art>' : '';
    const pins=items62(u).slice(0,3);
    const border=border67(u);
    const avatar=C.renderAvatar({...u,borderAdj:border.id?{[border.id]:border}:null,pinnedGifts:[],pinnedGiftId:''},'full');
    const birth=dated65(u.profile65?.birthday),location=typeof u.profile65?.location==='string'?u.profile65.location.trim().slice(0,56):'';
    return '<div class="pid651-coverbox'+(menu?' pid651-with-menu':'')+'"><header class="pid62-hero">'+cover+
      (u.memberNo?'<span class="pid64-id">'+C.esc(u.memberNo)+'</span>':'')+
      (pins.length?'<div class="pid64-pins pid65-bouquet" data-count65="'+pins.length+'" role="group" aria-label="Hadiah yang dipajang">'+pins.map(it=>
        '<button type="button" data-pid-gift64="'+C.esc(it.id)+'" aria-label="Lihat '+C.esc(it.name)+'" title="'+C.esc(it.name)+'">'+giftVisual65(it)+'</button>').join('')+'</div>':'')+
      '<div class="pid62-identity pid65-identity">'+avatar+'<div><h2>'+C.esc(u.name||'Warga')+'</h2>'+
      '<p>'+(u.username?'@'+C.esc(u.username):C.esc(title))+'</p></div></div></header>'+menu+'</div>'+
      (u.bio?'<p class="pid62-bio">'+C.esc(u.bio)+'</p>':'')+
      (birth||location?'<div class="pid65-meta">'+
        (birth?'<span>'+profile65Icon('M5 6h14v14H5zM8 4v4m8-4v4M5 11h14M9 15h2')+C.esc(birth)+'</span>':'')+
        (location?'<span>'+profile65Icon('M18 10c0 4-6 10-6 10s-6-6-6-10a6 6 0 1 1 12 0zM12 10h.01')+C.esc(location)+'</span>':'')+'</div>':'')+
      (owner?'<div class="pid62-owner-actions"><button type="button" data-act="pid-edit">Edit profil</button><button type="button" data-new36>Story baru</button><button type="button" data-act="pid-pin63">Pajang item</button></div>':actions)+
      (u.spotifyUrl&&M.renderSpotifyCard?M.renderSpotifyCard(u.spotifyUrl):'');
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
    return (show.chapter?'<section class="pid62-chapter"><small>Chapter</small><h3>'+C.esc(show.chapter)+'</h3>'+
        (show.note?'<p>'+C.esc(show.note)+'</p>':'')+'</section>':'')+
      (owner?'<div class="pid65-settings-links"><button type="button" class="pid64-text-action" data-act="pid-display62">Atur etalase & chapter</button><button type="button" class="pid64-text-action" data-act="pid-presentation65">Lokasi, ulang tahun &amp; media</button><button type="button" class="pid64-text-action" data-act="pid-layout67">Atur letak di sampul</button></div>':'');
  };

  M.gifts64=(u,owner=false)=>{
    const show=u.showcase62||{},items=items62(u);
    return '<section class="pid64-gifts" aria-label="Pajangan profil">'+
      (items.length?'<div class="pid64-gift-list">'+items.map((it,i)=>
        '<details data-pid-item64="'+C.esc(it.id)+'"><summary>'+giftVisual65(it)+'<strong>'+C.esc(it.name)+'</strong><span aria-hidden="true">›</span></summary>'+
        '<div class="pid64-gift-info">'+(i<3?'Tersemat di sampul':'Dipajang di profil')+
        (creator65(it)?'<p>Karya '+C.esc(creator65(it))+'</p>':'')+
        (show.caption&&show.featured===String(it.id)?'<p>'+C.esc(show.caption)+'</p>':'')+'</div></details>').join('')+'</div>':
        '<p>'+ (owner?'Pilih hadiah dari koleksi buat dipajang di sini.':'Belum ada hadiah yang dipajang.')+'</p>')+
      (owner?'<button type="button" class="pid64-text-action" data-act="'+(items.length?'pid-display62':'pid-pin63')+'">'+
        (items.length?'Atur etalase':'Pilih hadiah')+'</button>'+(items.length?'<button type="button" class="pid64-text-action" data-act="pid-layout67">Atur letak di sampul</button>':''):'')+'</section>';
  };

  M.publicBody64=u=>{
    const has=mediaRows65(u).length>0, tabs=[['profile','Tentang'],['gifts','Hadiah']];
    if(has)tabs.push(['media','Media']);
    return profileNav64(tabs,'profile')+
      profilePage64('profile','profile')+M.shelf62(u)+'</section>'+
      profilePage64('gifts','profile')+M.gifts64(u)+'</section>'+
      (has?profilePage64('media','profile')+mediaPage65(u,false)+'</section>':'');
  };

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

  function editLayout67(){
    const u=S.user, uid=String(u?.id||'');if(!uid)return;
    const items=items62(u), order=items.slice(0,3).map(it=>String(it.id)), initial=border67(u);
    const border=initial.id&&(u.equippedBorderUrl||C.findItem(initial.id)?.imageUrl||C.findItem(initial.id)?.image_url)?{...initial}:null;
    const names=order.length===3?['atas','kiri','kanan']:order.length===2?['atas','kanan']:['kanan'];
    const select=(id,i)=>'<label><span>Posisi '+names[i]+'</span><select data-slot67="'+i+'">'+items.map(it=>'<option value="'+C.esc(it.id)+'"'+(String(it.id)===id?' selected':'')+'>'+C.esc(it.name)+'</option>').join('')+'</select></label>';
    const range=(name,label,min,max,value)=>'<div class="pid691-range"><label for="pid67-'+name+'">'+label+'</label><output aria-hidden="true" for="pid67-'+name+'">'+value+'</output><input type="range" name="'+name+'" id="pid67-'+name+'" step="any" min="'+min+'" max="'+max+'" value="'+value+'"></div>';
    C.sheet('<form class="pid62-form pid67-layout"><h2>Atur letak di sampul</h2><div data-layout-preview67 inert></div>'+
      (border?'<fieldset class="pid67-border-controls"><legend>Border avatar</legend>'+range('y','Atas / bawah',...borderLimits671.y,border.y)+range('x','Kiri / kanan',...borderLimits671.x,border.x)+range('scale','Ukuran (%)',60,160,border.scale*100)+'<button type="button" data-layout-reset67>Kembalikan ke tengah</button></fieldset>':'')+
      (order.length?'<fieldset class="pid67-gift-controls"><legend>Hadiah di sampul</legend>'+order.map(select).join('')+'</fieldset>':!border?'<p>Pasang bingkai avatar atau hadiah dulu di Koleksi.</p>':'')+
      (order.length||border?'<button type="submit" class="btn" disabled>Simpan susunan</button><p role="status"></p>':'')+'</form>');
    const form=document.querySelector('.pid67-layout');if(!form)return;
    const preview=form.querySelector('[data-layout-preview67]'),btn=form.querySelector('[type="submit"]');
    const controls=[...form.querySelectorAll('[data-slot67]')], originalOrder=order.slice();
    const touched=new Set(), initialControl={x:border?.x,y:border?.y,scale:border?.scale*100};
    const read=()=>border?{id:border.id,...Object.fromEntries(['x','y','scale'].map(k=>{
      const val=+form.elements[k].value;
      return [k,touched.has(k)&&val!==initialControl[k]?(k==='scale'?val/100:val):border[k]];
    }))}:null;
    const changes=()=>{
      const payload={},b=read();
      if(order.some((id,i)=>id!==originalOrder[i]))payload.coverOrder=order.slice();
      if(b&&['x','y','scale'].some(k=>b[k]!==border[k]))payload.border=b;
      return payload;
    };
    let busy=false;
    const draw=()=>{
      const b=read();
      if(b) for(const n of ['x','y','scale']){
        const value=Math.round(+form.elements[n].value)+(n==='scale'?'%':' px');
        form.querySelector('output[for="pid67-'+n+'"]').value=value;
        form.elements[n].setAttribute('aria-valuetext',value);
      }
      if(btn)btn.disabled=busy||!Object.keys(changes()).length;
      const t=document.createElement('template');
      t.innerHTML=M.hero62({...u,coverOrder67:order,borderAdj:b?{[b.id]:b}:u.borderAdj});
      preview.replaceChildren(t.content.firstElementChild);
    };
    for(const [i,c] of controls.entries())c.onchange=()=>{
      const next=c.value,j=order.indexOf(next);
      if(j>=0)order[j]=order[i];
      order[i]=next; controls.forEach((field,k)=>field.value=order[k]); draw();
    };
    for(const input of form.querySelectorAll('input[type=range]')){
      input.oninput=()=>{touched.add(input.name);draw()};
      input.onkeydown=e=>{
        const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
        if(!Object.hasOwn(step,e.key))return;
        e.preventDefault();
        // 'Atas / bawah' uses negative pixels to raise the art.
        const delta=input.name==='y'&&e.key.startsWith('Arrow')&&['ArrowUp','ArrowDown'].includes(e.key)?-step[e.key]:step[e.key];
        input.value=String(bounded67(+input.value+delta*(e.shiftKey?5:1),+input.min,+input.max,0));input.oninput();
      };
    }
    const reset=form.querySelector('[data-layout-reset67]');
    if(reset)reset.onclick=()=>{for(const [k,v] of Object.entries({x:0,y:0,scale:100})){touched.add(k);form.elements[k].value=v}draw()};
    draw();
    if(!btn)return;
    const owns=()=>form.isConnected&&String(S.user?.id||'')===uid;
    form.onsubmit=async e=>{
      e.preventDefault();if(!owns()||btn.disabled)return;
      const payload=changes();if(!Object.keys(payload).length)return;
      const status=form.querySelector('[role=status]');status.textContent='Menyimpan susunan…';busy=true;btn.disabled=true;
      try{
        const result=await API.post('/api/profile/layout67',payload);
        if(!owns())return;
        if(String(result?.user?.id||'')!==uid)throw Error('Susunan belum tersimpan.');
        S.user=result.user;C.shut();C.refresh();C.notify?.('PUNKSHIT','Profil','Susunan sampul tersimpan.');
      }catch(err){if(owns())status.textContent=err?.message||'Susunan belum tersimpan.';}
      finally{busy=false;if(owns())btn.disabled=!Object.keys(changes()).length;}
    };
  }

  M.editLayout67=editLayout67;

  function editPresentation65(){
    const u=S.user||{},uid=String(u.id||''); if(!uid)return;
    const pres=u.profile65||{},media=mediaRows65(u),date=dated65(u.birthday);
    C.sheet('<form class="pid62-form pid65-form"><h2>Tampilan profil</h2><p class="sub">Yang lu isi di sini bisa dilihat warga setelah disimpan. Semua bagian opsional.</p>'+
      '<label>Wording lokasi<input name="location" maxlength="56" value="'+C.esc(pres.location||'')+'" placeholder="Contoh: Afterhours, BLK 07"></label><small>Teks bebas, bukan lokasi perangkat.</small>'+
      '<label class="pid65-check"><input name="showBirthday" type="checkbox" '+(pres.showBirthday===true&&date?'checked ':'')+(date?'':'disabled')+'> Tampilkan ulang tahun'+(date?' · '+C.esc(date):'')+'</label>'+
      (date?'<small>Hanya hari dan bulan, tanpa tahun.</small>':'<small>Atur tanggal dulu di Kalender.</small>')+
      '<h3>Media pilihan</h3><small>Maksimal 3 edit publik dari YouTube, Instagram, TikTok, atau Telegram. Tidak autoplay.</small>'+
      [0,1,2].map(i=>{const row=media[i]||{};return '<fieldset data-media-row65><legend>Edit '+(i+1)+'</legend>'+
        '<label>Judul<input name="title" maxlength="56" value="'+C.esc(row.title||'')+'"></label>'+
        '<label>Tautan publik<input name="url" type="url" maxlength="400" value="'+C.esc(row.url||'')+'" placeholder="https://..."></label>'+
        '<label>Gambar sampul (opsional)<input name="thumb" type="file" accept="image/png,image/jpeg,image/webp"></label>'+
        (row.storedThumbnail?'<label class="pid65-check"><input name="removeThumb" type="checkbox"> Lepas gambar sampul lama</label>':'')+
      '</fieldset>'}).join('')+
      '<button type="submit" class="btn">Simpan tampilan</button><p role="status" aria-live="polite"></p></form>');
    const form=document.querySelector('.pid65-form');if(!form)return;
    const button=form.querySelector('[type="submit"]'),status=form.querySelector('[role="status"]');
    const owns=()=>form.isConnected&&uid===String(S.user?.id||'');
    form.onsubmit=async e=>{
      e.preventDefault();if(!owns()||button.disabled)return;
      status.textContent='';
      const rows=[...form.querySelectorAll('[data-media-row65]')];
      const payload={location:form.elements.location.value.trim(),showBirthday:form.elements.showBirthday.checked,media:[]};
      const edits=[];
      for(const [i,f] of rows.entries()){
        const title=f.querySelector('[name="title"]').value.trim(), raw=f.querySelector('[name="url"]').value.trim();
        const file=f.querySelector('[name="thumb"]').files[0], clear=f.querySelector('[name="removeThumb"]')?.checked;
        if(!title&&!raw&&!file)continue;
        const url=mediaLink65(raw);
        if(!title||!url){status.textContent='Edit '+(i+1)+' perlu judul dan tautan publik yang didukung.';return;}
        if(file&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>4*1024*1024)){
          status.textContent='Gambar Edit '+(i+1)+' harus PNG, JPEG, atau WebP (maks. 4 MB).';return;
        }
        const old=media[i];
        edits.push({title,url,file,thumbnail:clear||old?.url!==url?'':old?.storedThumbnail||''});
      }
      button.disabled=true;status.textContent='Menyimpan tampilan…';
      try{
        for(const row of edits){
          if(row.file){
            const fd=new FormData();fd.append('media',row.file);
            const saved=await API.upload('/api/profile/media65',fd);
            if(!owns())return;
            if(typeof saved?.url!=='string'||!saved.url.startsWith('/uploads/profile65/'))throw Error('Gambar belum tersimpan.');
            row.thumbnail=saved.url;
          }
          payload.media.push({title:row.title,url:row.url,thumbnail:row.thumbnail});
        }
        if(!owns())return;
        const saved=await API.post('/api/profile/presentation65',payload);
        if(!owns())return;
        if(String(saved?.user?.id||'')!==uid)throw Error('Tampilan belum tersimpan.');
        S.user=saved.user;C.shut();C.refresh();C.notify?.('PUNKSHIT','Profil','Tampilan profil tersimpan.');
      }catch(err){if(owns())status.textContent=err?.message||'Tampilan belum tersimpan.'}
      finally{if(owns())button.disabled=false}
    };
  }

  document.addEventListener('error',e=>{
    if(e.target.matches?.('img[data-pid65-art]'))e.target.hidden=true;
  },true);
  document.addEventListener('click',e=>{if(e.target.closest('[data-act="pid-display62"]'))editDisplay62();else if(e.target.closest('[data-act="pid-presentation65"]'))editPresentation65();else if(e.target.closest('[data-act="pid-layout67"]'))editLayout67();else if(e.target.closest('[data-act="pid-pin63"]'))choosePin63()});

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
      profileNav64([['profile','Tentang'],['gifts','Hadiah'],['media','Media'],['card','Kartu'],['items','Koleksi']],profileTab)+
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

      '</section>'+page('gifts')+M.gifts64(u,true)+'</section>'+page('media')+mediaPage65(u,true)+'</section>'+page('card')+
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
