
(function () {
  var C = window.PunkCore;
  var S = C.S;

  var activities = [
    ['Late Night Talks','Obrolan santai dengan satu topik random.'],
    ['Photobooth Day','Bikin foto bareng partner atau teman markas.'],
    ['Mystery Question','Satu pertanyaan absurd, semua wajib mikir.'],
    ['Game Night','Voting game dan bentuk tim mabar.'],
    ['Music Exchange','Tukar rekomendasi lagu sesuai mood.'],
    ['Creative Challenge','Challenge edit profil, poster atau tulisan.'],
    ['Weekend Recap','Bagikan momen paling berkesan minggu ini.']
  ];

  var responses = {
    warning: 'Cuy, tolong jaga batas bercandanya ya. Kita di sini buat nongkrong bareng, bukan bikin orang lain nggak nyaman.',
    welcome: 'Selamat datang di markas. Kenalan dulu, jangan cuma numpang lewat kayak NPC.',
    reminder: 'Yang belum absen, mampir dulu ke OS. Jangan tunggu streak berubah jadi kenangan.',
    conflict: 'Selesaikan baik-baik ya. Kalau ada masalah pribadi, jangan diperpanjang di grup.',
    event: 'Agenda markas sebentar lagi dimulai. Yang bisa ikut, merapat.',
    appreciation: 'Makasih buat yang udah ikut ngeramein markas hari ini. Kalian keren.'
  };

  function manager() {
    return S.user &&
      ['owner','admin'].includes(S.user.role);
  }

  function dailyIdea() {
    var day = new Date(
      Date.now()+7*3600000
    ).getUTCDay();

    return activities[day];
  }

  function recommendations(data,role) {
    var tasks = [];
    var menfess = (data.pendingMenfess || []).length;
    var collabs = (data.pendingCollabs || []).length;
    var requests = (data.pscRequests || []).length;

    if (menfess) {
      tasks.push({
        title:'Cek Kotak Rahasia',
        text:menfess+' pesan perlu ditinjau sebelum tayang.',
        tab:'mod'
      });
    }

    if (role === 'admin' || role === 'owner') {
      if (collabs) {
        tasks.push({
          title:'Kurasi karya member',
          text:collabs+' pengajuan collab menunggu review.',
          tab:'lapak'
        });
      }

      if (requests) {
        tasks.push({
          title:role === 'owner'
            ? 'Review pencairan PSC'
            : 'Pantau pengajuan PSC',
          text:requests+' pengajuan dalam antrean.',
          tab:'owner'
        });
      }
    }

    return tasks;
  }

  function render(data,role) {
    var tasks = recommendations(data,role);
    var idea = dailyIdea();

    var rows = tasks.map(function(t) {
      return '<div class="rw" style="gap:10px">' +
        '<div style="flex:1;min-width:0">' +
        '<b>'+C.esc(t.title)+'</b>' +
        '<small>'+C.esc(t.text)+'</small></div>' +
        '<button class="pill" data-act="dl-tab" data-tab="'+
        t.tab+'">Cek</button></div>';
    }).join('');

    var extra = manager()
      ? '<div style="margin-top:16px">' +
        '<small>IDE KEGIATAN HARI INI</small>' +
        '<h3 style="margin:6px 0">'+C.esc(idea[0])+'</h3>' +
        '<p class="sub">'+C.esc(idea[1])+'</p>' +
        '<button class="btn b2" data-raka="activity">' +
        'Siapkan agenda</button></div>'
      : '';

    return '<div class="card" style="margin-top:12px">' +
      '<small>OPERATIONAL ASSISTANT</small>' +
      '<h3 style="font-size:22px;margin:8px 0">Mas Raka</h3>' +
      '<p style="font-size:15px;line-height:1.6">' +
      (tasks.length
        ? 'Gua udah cek antrean yang termuat. Ada beberapa hal yang perlu lu urus.'
        : 'Antrean yang termuat lagi aman cuy. Bisa fokus nyiapin kegiatan.') +
      '</p><div class="grp">'+rows+'</div>'+extra+

      '<h3 style="margin-top:18px">Bantuan respons</h3>' +
      '<select id="raka-response">' +
      '<option value="warning">Teguran santai</option>' +
      '<option value="welcome">Sambutan member</option>' +
      '<option value="reminder">Pengingat absen</option>' +
      '<option value="conflict">Penanganan konflik</option>' +
      '<option value="event">Pengingat event</option>' +
      '<option value="appreciation">Apresiasi member</option>' +
      '</select>' +
      '<button class="btn b2" data-raka="response">' +
      'Siapkan respons</button></div>';
  }

  function preview(text) {
    C.sheet(
      '<h2>Catatan Mas Raka</h2>' +
      '<textarea id="raka-draft" rows="5" ' +
      'style="font-size:15px;line-height:1.6">'+
      C.esc(text)+'</textarea>' +
      '<button class="btn" data-raka="copy">Salin teks</button>' +
      '<small id="raka-copy-status" role="status"></small>' +
      '<button class="btn b2" data-act="shut">Tutup</button>'
    );
  }

  document.addEventListener('click',async function(e) {
    var btn = e.target.closest('[data-raka]');
    var role = S.user && S.user.role;

    if (!btn || S.curApp !== 'dalang' ||
        !['owner','admin','moderator'].includes(role)) return;

    var action = btn.dataset.raka;

    if (action === 'response') {
      var field = document.getElementById('raka-response');

      if (field && responses[field.value]) {
        preview(responses[field.value]);
      }

    } else if (action === 'activity') {
      if (!manager()) return;

      var idea = dailyIdea();

      S.curTab.dalang = 'event';
      C.refresh();

      var title = document.getElementById('dl-ev-title');

      if (title) {
        title.value = idea[0];
        title.focus();
      }

    } else if (action === 'copy') {
      var draft = document.getElementById('raka-draft');
      var status = document.getElementById('raka-copy-status');

      if (!draft) return;

      try {
        await navigator.clipboard.writeText(draft.value);

        if (status) status.textContent = 'Teks berhasil disalin.';
      } catch (_) {
        draft.focus();
        draft.select();

        if (status) status.textContent = 'Salin teks yang dipilih secara manual.';
      }
    }
  });

  window.PunkRaka = {
    render:render,
    dailyIdea:dailyIdea,
    recommendations:recommendations
  };
})();
