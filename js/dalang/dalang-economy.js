
(function () {
  var C = window.PunkCore;
  var S = C.S;

  var latest = null;

  function owner() {
    return S.user && S.user.role === 'owner';
  }

  function number(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function fmt(value) {
    return number(value).toLocaleString('id-ID');
  }

  function metric(label,value,unit) {
    return '<div class="eco-metric">' +
      '<small>'+C.esc(label)+'</small>' +
      '<strong>'+fmt(value)+'</strong>' +
      '<small>'+C.esc(unit || '')+'</small></div>';
  }

  function render(data) {
    if (!owner()) {
      latest = null;
      return '';
    }

    latest = {
      ownerId:String(S.user.id),
      users:Array.isArray(data.users) ? data.users.slice() : [],
      logs:Array.isArray(data.logs) ? data.logs.slice() : []
    };

    var users = latest.users;

    var requests = Array.isArray(data.pscRequests)
      ? data.pscRequests : [];

    var totalPSC = users.reduce(function(sum,u) {
      return sum + number(u.psc);
    },0);

    var totalCred = users.reduce(function(sum,u) {
      return sum + number(u.cred);
    },0);

    var pending = requests.reduce(function(sum,r) {
      return sum + Math.max(0,number(r.amount));
    },0);

    return '<section class="card eco-center">' +
      '<small>PUNKSHIT.OS / FINANCE DESK</small>' +
      '<h3 style="font-size:23px;margin:8px 0">Economy Center</h3>' +
      '<p class="sub">Pantau distribusi ekonomi markas.</p>' +

      '<div class="eco-grid">' +
      metric('Saldo beredar',totalPSC,'PSC termuat') +
      metric('Total Street Cred',totalCred,'Cred termuat') +
      metric('Menunggu izin',pending,'PSC diajukan') +
      metric('Pengajuan',requests.length,'Antrean') +
      '</div>' +

      '<p class="sub">Statistik berdasarkan ' +
      users.length+' akun yang dimuat API, bukan laporan kas lengkap.</p>' +
      '</section>' +

      '<section class="card eco-center">' +
      '<h3>Member Ledger</h3>' +
      '<input type="search" id="eco-search" ' +
      'placeholder="Cari nama, username atau ID">' +
      '<select id="eco-sort">' +
      '<option value="psc-desc">PSC tertinggi</option>' +
      '<option value="psc-asc">PSC terendah</option>' +
      '<option value="cred-desc">Cred tertinggi</option>' +
      '<option value="name">Nama A–Z</option>' +
      '</select>' +
      '<small id="eco-user-count">'+users.length+' akun</small>' +
      '<div class="eco-scroll" id="eco-users">' +
      userRows(users.slice().sort(function(a,b) {
        return number(b.psc)-number(a.psc);
      }))+
      '</div></section>' +

      '<section class="card eco-center">' +
      '<h3>Audit Explorer</h3>' +
      '<input type="search" id="eco-audit-search" ' +
      'placeholder="Cari tindakan atau catatan audit">' +
      '<small id="eco-log-count">'+latest.logs.length+' catatan</small>' +
      '<div class="eco-scroll" id="eco-logs">' +
      logRows(latest.logs)+
      '</div></section>';
  }

  function userRows(users) {
    return users.map(function(u) {
      return '<article class="eco-row">' +
        '<div class="eco-person">' +
        '<b>'+C.esc(u.name || 'Member')+'</b>' +
        '<small>'+C.esc(u.username ? '@'+u.username : u.id)+'</small>' +
        '<small>'+C.esc(u.role || 'member')+'</small>' +
        '</div>' +
        '<div class="eco-balance">' +
        '<b>'+fmt(u.psc)+' PSC</b>' +
        '<small>'+fmt(u.cred)+' Cred</small>' +
        '</div></article>';
    }).join('') ||
      '<p class="sub">Akun tidak ditemukan.</p>';
  }

  function logRows(logs) {
    return logs.map(function(l) {
      var timestamp = Number(l.created_at || l.createdAt);
      var date = '';

      if (Number.isFinite(timestamp) && timestamp > 0) {
        var d = new Date(timestamp);

        if (!isNaN(d.getTime())) {
          date = new Intl.DateTimeFormat('id-ID',{
            dateStyle:'medium',
            timeStyle:'short',
            timeZone:'Asia/Jakarta'
          }).format(d)+' WIB';
        }
      }

      return '<article class="eco-log">' +
        '<b>'+C.esc(l.action || 'Aktivitas')+'</b>' +
        '<p>'+C.esc(l.detail || '')+'</p>' +
        (date ? '<small>'+C.esc(date)+'</small>' : '') +
        '</article>';
    }).join('') ||
      '<p class="sub">Catatan tidak ditemukan.</p>';
  }

  function searchText(value) {
    return String(value || '').toLowerCase().trim();
  }

  function update() {
    if (!owner() || !latest ||
        latest.ownerId !== String(S.user.id)) {
      latest = null;
      return;
    }

    var input = document.getElementById('eco-search');
    var sort = document.getElementById('eco-sort');
    var logInput = document.getElementById('eco-audit-search');

    if (input && sort) {
      var q = searchText(input.value);

      var users = latest.users.filter(function(u) {
        return searchText([
          u.name,u.username,u.id
        ].join(' ')).includes(q);
      });

      users.sort(function(a,b) {
        if (sort.value === 'psc-asc') {
          return number(a.psc)-number(b.psc);
        }

        if (sort.value === 'cred-desc') {
          return number(b.cred)-number(a.cred);
        }

        if (sort.value === 'name') {
          return String(a.name || '').localeCompare(
            String(b.name || ''),'id'
          );
        }

        return number(b.psc)-number(a.psc);
      });

      document.getElementById('eco-users').innerHTML =
        userRows(users);

      document.getElementById('eco-user-count').textContent =
        users.length+' akun ditampilkan';
    }

    if (logInput) {
      var query = searchText(logInput.value);

      var logs = latest.logs.filter(function(l) {
        return searchText([
          l.action,l.detail
        ].join(' ')).includes(query);
      });

      document.getElementById('eco-logs').innerHTML =
        logRows(logs);

      document.getElementById('eco-log-count').textContent =
        logs.length+' catatan ditampilkan';
    }
  }

  ['input','change'].forEach(function(event) {
    document.addEventListener(event,function(e) {
      if ([
        'eco-search','eco-sort','eco-audit-search'
      ].includes(e.target.id)) update();
    });
  });

  window.PunkDalangEconomy = {render:render};

  var style = document.createElement('style');

  style.textContent = `
    .eco-center {
      margin-top:12px;
    }

    .eco-grid {
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:8px;
      margin:14px 0;
    }

    .eco-metric {
      min-width:0;
      padding:14px;
      border-radius:14px;
      background:rgba(128,128,128,.10);
    }

    .eco-metric strong {
      display:block;
      font-size:clamp(20px,6vw,28px);
      letter-spacing:-.7px;
      font-variant-numeric:tabular-nums;
      overflow-wrap:anywhere;
      margin:4px 0;
    }

    .eco-metric small {
      display:block;
      font-size:12px;
    }

    .eco-scroll {
      max-height:420px;
      overflow-y:auto;
      scrollbar-width:thin;
      margin-top:10px;
    }

    .eco-row {
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      padding:14px 0;
    }

    .eco-person {
      min-width:0;
      overflow-wrap:anywhere;
    }

    .eco-person small,
    .eco-balance small {
      display:block;
      font-size:12px;
      margin-top:3px;
      opacity:.75;
    }

    .eco-balance {
      text-align:right;
      flex-shrink:0;
      font-variant-numeric:tabular-nums;
    }

    .eco-log {
      padding:12px;
      margin-bottom:8px;
      border-radius:12px;
      background:rgba(128,128,128,.08);
      overflow-wrap:anywhere;
    }

    .eco-log p {
      font-size:14px;
      line-height:1.5;
      white-space:pre-wrap;
      margin:6px 0;
    }
  `;

  document.head.appendChild(style);
})();
