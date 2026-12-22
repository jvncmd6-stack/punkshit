(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  function isWebmUrl(url) {
    return /\\.(webm|mp4)(\\?.*)?$/i.test(
      String(url || '').trim()
    );
  }


  // Batch 23.3 - Moderasi warga

  function renderSecurityTab(data,accounts) {
    var users = data.users || [];
    var messages = [...(data.pendingMenfess || [])].sort((a,b)=>(Number(a.created_at)||Infinity)-(Number(b.created_at)||Infinity));
    function queueTime(item) {
      var ms=Number(item.created_at), date=new Date(ms);
      return ms>0&&!Number.isNaN(date.getTime())?'<time datetime="'+date.toISOString()+'">'+date.toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' WIB</time>':'Waktu masuk tidak tersedia';
    }

    var categories = Array.from(new Set(
      messages.map(function(m) {
        return String(m.category || 'Umum');
      })
    ));

    var userRows = users.map(function(u) {
      var locked = Number(u.isFrozen) === 1;

      var search = [
        u.name,u.username,u.id
      ].join(' ').toLowerCase();

      return '<div class="rw dl-user-row" ' +
        'data-search="' + C.esc(search) + '" ' +
        'data-status="' + (locked?'frozen':'active') + '">' +
        '<div style="min-width:0;flex:1;overflow-wrap:anywhere">' +
        '<b>' + C.esc(u.name || 'Member') + '</b>' +
        '<small>' + C.esc(u.username?'@'+u.username:u.id) +
        ' · ' + C.esc(u.role || 'member') + '</small>' +
        '<small style="color:' +
        (locked?'#fca5a5':'#86efac') + '">' +
        (locked?'Dibekukan':'Aktif') + '</small></div>' +
        (locked
          ? '<button class="pill" data-act="dl-unfreeze-quick" data-target="' +
            C.esc(u.id) + '">Pulihkan</button>'
          : '<button class="pill" data-act="dl-select-user" data-target="' +
            C.esc(u.id) + '">Pilih</button>') +
        '</div>';
    }).join('');

    var mfRows = messages.map(function(item,i) {
      return '<article class="card dl-mf-row" ' +
        'data-category="' + C.esc(item.category || 'Umum') +
        '" style="padding:14px;margin-top:8px">' +
        '<small>' + (i===0?'Paling lama · ':'') + C.esc(item.category || 'Umum') + ' · ' + queueTime(item) + '</small>' +
        '<p style="font-size:15px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere">' +
        C.esc(item.text || '') + '</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<button class="btn" style="margin:0" data-act="dl-mf-approve" data-id="' +
        C.esc(item.id) + '">Tayangkan</button>' +
        '<button class="btn b2" style="margin:0;color:#fca5a5" data-act="dl-mf-reject" data-id="' +
        C.esc(item.id) + '">Tolak</button>' +
        '</div></article>';
    }).join('');

    if(accounts)return       '<div class="card" style="margin-top:12px">' +
      '<h3>Direktori warga</h3>' +
      '<input type="search" id="dl-user-search" placeholder="Cari nama, username atau ID">' +
      '<select id="dl-user-filter">' +
      '<option value="all">Semua akun</option>' +
      '<option value="active">Aktif</option>' +
      '<option value="frozen">Dibekukan</option>' +
      '</select>' +
      '<small id="dl-user-count">' + users.length +
      ' akun ditampilkan</small>' +
      '<div class="grp" style="max-height:340px;overflow-y:auto">' +
      userRows + '</div></div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Penertiban akun</h3>' +
      '<input id="dl-frz-user" placeholder="Telegram ID atau @username">' +
      '<input id="dl-frz-reason" maxlength="200" placeholder="Alasan penertiban">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<button class="btn b2" style="color:#fca5a5" data-act="dl-freeze" data-mode="freeze">Bekukan</button>' +
      '<button class="btn b2" data-act="dl-freeze" data-mode="unfreeze">Pulihkan</button>' +
      '</div></div>' ;
    return       '<div class="card" style="margin-top:12px">' +
      '<h3>Menfess menunggu keputusan</h3>' + '<p class="sub">Maksimal 30 pengajuan paling lama. Filter hanya menyaring daftar ini. Laporan konten Galeri dan Pesan Anonim ada di jalur terpisah.</p>' +
      '<select id="dl-mf-filter">' +
      '<option value="">Semua kategori</option>' +
      categories.map(function(c) {
        return '<option value="' + C.esc(c) + '">' +
          C.esc(c) + '</option>';
      }).join('') +
      '</select>' +
      '<small id="dl-mf-count">' + messages.length +
      ' pesan menunggu moderasi</small>' +
      (mfRows || '<p class="sub">Belum ada Menfess yang perlu ditinjau.</p>') +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Ajakan main</h3>' +
      '<p class="sub">Untuk hapus satu ajakan, pilih Ajakan di atas. Tombol ini menghapus seluruh papan.</p>' +
      '<button class="btn b2" data-act="dl-clear-wanted">Hapus semua ajakan</button>' +
      '</div>';
  }

  function renderCatalogTab(adminData) {
    var colHtml = adminData.pendingCollabs.map(function (c) {
      var mediaHtml = '';
      if (c.image_url) {
        var resolved = C.esc(API.assetUrl(c.image_url));
        mediaHtml = isWebmUrl(c.image_url)
          ? '<video src="' + resolved + '" autoplay loop muted playsinline style="width:52px;height:52px;border-radius:10px;object-fit:cover;background:#0f172a"></video>'
          : '<img src="' + resolved + '" style="width:52px;height:52px;border-radius:10px;object-fit:cover;background:#0f172a">';
      }
      var teamLabel = 'oleh ' + C.esc(c.creator_name || 'Warga');
      if (c.creators_json) {
        try {
          var arr = typeof c.creators_json === 'string' ? JSON.parse(c.creators_json) : c.creators_json;
          if (Array.isArray(arr) && arr.length > 1) {
            teamLabel = '🤝 Tim (' + arr.length + '): ' + arr.map(function (m) {
              return C.esc(m.username ? ('@' + m.username) : m.name);
            }).join(' × ');
          }
        } catch (_) {}
      }
      return '<div class="card" style="padding:12px;margin-bottom:8px">' +
        '<div style="display:flex;gap:10px;align-items:center">' +
          mediaHtml +
          '<div style="flex:1">' +
            '<span class="pill">' + C.esc((c.type || 'item').toUpperCase()) + '</span> <b>' + C.esc(c.name) + '</b>' +
            '<div style="font-size:12px;color:#FFD633">' + c.price + ' PSC · ' + teamLabel + '</div>' +
            '<small style="opacity:.75">' + C.esc(c.desc || '') + '</small>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
          '<button class="btn" style="padding:8px;font-size:12px" data-act="dl-collab-acc" data-id="' + C.esc(c.id) + '">✅ ACC & Rilis</button>' +
          '<button class="btn b2" style="padding:8px;font-size:12px;color:#FCA5A5" data-act="dl-collab-rej" data-id="' + C.esc(c.id) + '">❌ Tolak</button>' +
        '</div>' +
      '</div>';
    }).join('') || '<div class="rw"><small>Belum ada pengajuan item collab baru.</small></div>';

    var catalogRows = (S.catalog || []).map(function (it) {
      var isArchived = Boolean(it.isArchived);
      return '<div class="rw" style="gap:8px">' +
        '<div style="min-width:0;flex:1">' +
          '<b>' + C.esc(it.name) + '</b>' +
          (isArchived ? ' <span class="lim-tag">ARSIP</span>' : '') +
          '<small>' + C.esc(it.type) + ' · ' + it.price + ' PSC (' + C.esc(it.rarity || 'Rare') + ')</small>' +
        '</div>' +
        '<div style="display:flex;gap:5px;flex-shrink:0">' +
          (!isArchived
            ? '<button class="pill" style="color:#FDE047;font-size:11px" title="Tarik dari toko & jadikan Limited (koleksi warga aman)" data-act="dl-archive-item" data-id="' + C.esc(it.id) + '">📦 Limited</button>'
            : '') +
        '</div>' +
      '</div>';
    }).join('') || '<div class="rw"><small>Katalog kosong.</small></div>';

    return (
      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
          '<div><h3>🏪 Lapak Rongsok Resmi</h3><p class="sub">Tambah atau kelola item eksklusif markas.</p></div>' +
          '<button class="pill" style="background:#2563EB;color:#fff;font-weight:800" data-act="dl-new-item-sheet">+ Item</button>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><h3>🎨 Kurasi Collab Warga (' + adminData.pendingCollabs.length + ')</h3>' + colHtml + '</div>' +
      '<div class="card" style="margin-top:12px"><h3>📦 Daftar Item Katalog (' + (S.catalog || []).length + ')</h3><p class="sub" style="margin-bottom:8px"><b>📦 Limited</b> = tarik dari toko (koleksi warga tetap aman). Koleksi yang sudah dimiliki member tetap aman.</p><div class="grp">' + catalogRows + '</div></div>'
    );
  }


  function renderAssistantTab() {
    return window.PunkDalangPlanner.render();
  }

  function renderVaultTab(adminData, ownerMode) {
    var reqHtml = adminData.pscRequests.map(function (r) {
      var btns = ownerMode
        ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
            '<button class="btn" style="padding:7px;font-size:12px" data-act="dl-req-approve" data-id="' + C.esc(r.id) + '">✅ ACC Cairkan</button>' +
            '<button class="btn b2" style="padding:7px;font-size:12px;color:#FCA5A5" data-act="dl-req-reject" data-id="' + C.esc(r.id) + '">❌ Tolak</button>' +
          '</div>'
        : '<div style="font-size:11px;color:#FACC15;margin-top:4px">⏳ Menunggu ACC Owner</div>';

      return '<div class="card" style="padding:10px;margin-bottom:8px">' +
        '<div><b>+' + r.amount + ' PSC</b> untuk <b>' + C.esc(r.target_name) + '</b></div>' +
        '<small>Diajukan: ' + C.esc(r.requester_name) + ' · Alasan: "' + C.esc(r.reason) + '"</small>' +
        btns +
      '</div>';
    }).join('') || '<div class="rw"><small>Tidak ada antrean pengajuan PSC.</small></div>';

    var logRows = adminData.logs.slice(0, 12).map(function (l) {
      return '<div class="rw"><div><b>' + C.esc(l.action) + '</b><small>' + C.esc(l.detail) + '</small></div></div>';
    }).join('') || '<div class="rw"><small>Belum ada catatan audit.</small></div>';

    var userListHtml = adminData.users.slice(0, 30).map(function (usr) {
      return '<div class="rw">' +
        '<div><b>' + C.esc(usr.name) + '</b> <small>(' + C.esc(usr.role || 'member') + ')</small>' +
        '<small style="color:#FFD633">💰 ' + (usr.psc || 0) + ' PSC · ⭐ ' + (usr.cred || 0) + ' Cred · ID: ' + C.esc(usr.id) + '</small></div>' +
      '</div>';
    }).join('');

    var topForm = ownerMode
      ? '<div class="card">' +
          '<h3>👑 Brankas PSC Langsung (Khusus Owner)</h3>' +
          '<input id="dl-psc-user" placeholder="Target (@username atau ID)">' +
          '<input id="dl-psc-amt" type="number" placeholder="Nominal PSC (mis. 500 atau -200)">' +
          '<input id="dl-psc-reason" placeholder="Catatan audit...">' +
          '<button class="btn" data-act="dl-adjust-psc">EKSEKUSI SALDO PSC</button>' +
        '</div>' +
        '<div class="card" style="margin-top:12px">' +
          '<h3>🛡️ Atur Jabatan Pengurus</h3>' +
          '<input id="dl-rl-user" placeholder="Target (@username atau ID)">' +
          '<select id="dl-rl-role"><option value="member">Member Biasa</option><option value="moderator">Moderator</option><option value="admin">Admin Markas</option></select>' +
          '<button class="btn b2" data-act="dl-set-role">SIMPAN JABATAN</button>' +
        '</div>'
      : '<div class="card">' +
          '<h3>💰 Ajukan Hadiah / Pencairan PSC</h3>' +
          '<p class="sub">Pengajuan dari Admin wajib mendapat persetujuan Owner sebelum saldo cair ke warga.</p>' +
          '<input id="dl-req-user" placeholder="Target penerima (@username atau ID)">' +
          '<input id="dl-req-amt" type="number" min="1" max="5000" placeholder="Nominal PSC (1 - 5000)">' +
          '<input id="dl-req-reason" placeholder="Alasan pemberian (mis. Juara Event Mabar)">' +
          '<button class="btn" data-act="dl-req-psc">KIRIM PENGAJUAN KE OWNER</button>' +
        '</div>';

    return (
      (ownerMode ? window.PunkDalangEconomy.render(adminData) : '') +
      topForm +
      '<div class="card" style="margin-top:12px"><h3>🔐 Antrean Izin Pencairan PSC (' + adminData.pscRequests.length + ')</h3>' + reqHtml + '</div>' +
      '<div class="card" style="margin-top:12px"><h3>📜 Audit Log Pengurus</h3><div class="grp">' + logRows + '</div></div>' +
      '<div class="card" style="margin-top:12px"><h3>👥 Data Warga (' + adminData.users.length + ')</h3><div class="grp">' + userListHtml + '</div></div>'
    );
  }



  // Batch 23.2 - Management Overview

  function renderOverview(data, role, loading, error) {
    if (loading) {
      return '<div class="card"><h3>Memuat dashboard...</h3>' +
        '<p class="sub">Mas Raka lagi cek data markas.</p></div>';
    }

    if (error) {
      return '<div class="card"><h3>Data belum tersedia</h3>' +
        '<p class="sub">Tekan Refresh untuk mencoba lagi.</p></div>';
    }

    var users = data.users || [];
    var menfess = (data.pendingMenfess || []).length;
    var collabs = (data.pendingCollabs || []).length;
    var requests = (data.pscRequests || []).length;
    var frozen = users.filter(function(u) {
      return Number(u.isFrozen) === 1;
    }).length;

    var manager = role === 'owner' || role === 'admin';

    var tasks = [
      ['Moderasi menfess', menfess, 'mod']
    ];

    if (manager) {
      tasks.push(
        ['Kurasi collab', collabs, 'lapak'],
        ['Pengajuan PSC', requests, 'owner']
      );
    }

    var total = tasks.reduce(function(n,t) {
      return n + t[1];
    },0);

    var hour = Number(new Intl.DateTimeFormat('en-GB',{
      timeZone:'Asia/Jakarta',
      hour:'2-digit',
      hourCycle:'h23'
    }).format(new Date()));

    var greeting = hour < 11 ? 'Pagi' :
      hour < 15 ? 'Siang' :
      hour < 18 ? 'Sore' : 'Malam';

    var briefing = total
      ? 'Ada ' + total + ' antrean yang perlu lu cek.'
      : 'Antrean yang terlihat lagi bersih cuy.';

    function metric(label,value) {
      return '<div style="padding:14px;background:rgba(128,128,128,.09);border-radius:14px">' +
        '<b style="display:block;font-size:28px;letter-spacing:-1px">' +
        C.esc(String(value)) + '</b>' +
        '<small style="font-size:13px">' +
        C.esc(label) + '</small></div>';
    }

    var metrics = metric('Member termuat',users.length) +
      metric('Akun dibekukan',frozen) +
      metric('Menfess tertunda',menfess);

    if (manager) {
      metrics += metric('Collab pending',collabs) +
        metric('Pengajuan PSC',requests);
    }

    var taskRows = tasks.map(function(t) {
      return '<div class="rw" style="gap:12px">' +
        '<div><b>' + C.esc(t[0]) + '</b>' +
        '<small>' + t[1] + ' dalam antrean</small></div>' +
        '<button class="pill" data-act="dl-tab" data-tab="' +
        t[2] + '">Buka</button></div>';
    }).join('');

    var quick = manager
      ? '<button class="btn b2" data-act="dl-tab" data-tab="event">Buat pengumuman / event</button>' +
        '<button class="btn b2" data-act="dl-tab" data-tab="lapak">Kelola katalog</button>'
      : '';

    var audit = '';

    if (role === 'owner') {
      var logs = (data.logs || []).slice(0,5);

      audit = '<div class="card" style="margin-top:12px">' +
        '<h3>Riwayat tindakan pengurus</h3><div class="grp">' +
        (logs.map(function(l) {
          return '<div class="rw"><div style="min-width:0;overflow-wrap:anywhere">' +
            '<b>' + C.esc(l.action || '') + '</b>' +
            '<small>' + C.esc(l.detail || '') + '</small>' +
            '</div></div>';
        }).join('') || '<p class="sub">Belum ada aktivitas termuat.</p>') +
        '</div></div>';
    }

    return '<div class="card">' +
      '<small style="font-size:12px;opacity:.75">MAS RAKA / BRIEFING</small>' +
      '<h3 style="font-size:23px;margin:8px 0">' +
      greeting + ', pengurus.</h3>' +
      '<p style="font-size:15px;line-height:1.5">' +
      C.esc(briefing) + '</p>' +
      '<small>Akses: ' + C.esc(role.toUpperCase()) + '</small>' +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Ringkasan Markas</h3>' +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px">' +
      metrics + '</div>' +
      '<p class="sub" style="margin-top:10px">Berdasarkan data panel yang terakhir dimuat.</p>' +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Perlu ditinjau</h3><p class="sub">Angka di bawah berasal dari antrean yang sudah dimuat.</p>' +
      '<div class="grp">' + taskRows +
      '<div class="rw"><div><b>Laporan Galeri</b><small>Buka daftar kiriman yang dilaporkan.</small></div><button class="pill" data-gallery53="review">Buka</button></div></div></div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Tindak lanjuti</h3>' +
      '<button class="btn b2" data-act="dl-tab" data-tab="mod">Moderasi warga</button>' +
      quick + '</div>' + audit +
      window.PunkRaka.render(data,role);
  }


  function filterModeration() {
    var search = document.getElementById('dl-user-search');
    var filter = document.getElementById('dl-user-filter');
    var category = document.getElementById('dl-mf-filter');

    if (search && filter) {
      var q = search.value.trim().toLowerCase();
      var count = 0;

      document.querySelectorAll('.dl-user-row')
        .forEach(function(row) {
          var visible =
            row.dataset.search.includes(q) &&
            (filter.value === 'all' ||
             row.dataset.status === filter.value);

          row.style.display = visible ? '' : 'none';

          if (visible) count++;
        });

      document.getElementById('dl-user-count')
        .textContent = count + ' akun ditampilkan';
    }

    if (category) {
      var messages = 0;

      document.querySelectorAll('.dl-mf-row')
        .forEach(function(row) {
          var visible = !category.value ||
            row.dataset.category === category.value;

          row.style.display = visible ? '' : 'none';

          if (visible) messages++;
        });

      document.getElementById('dl-mf-count')
        .textContent = messages + ' pesan ditampilkan';
    }
  }

  ['input','change'].forEach(function(eventName) {
    document.addEventListener(eventName,function(e) {
      if ([
        'dl-user-search',
        'dl-user-filter',
        'dl-mf-filter'
      ].includes(e.target.id)) {
        filterModeration();
      }
    });
  });

  window.PunkDalang = {
    renderOverview: renderOverview,
    renderSecurityTab: renderSecurityTab,
    renderCatalogTab: renderCatalogTab,
    renderAssistantTab: renderAssistantTab,
    renderVaultTab: renderVaultTab
  };
})();
