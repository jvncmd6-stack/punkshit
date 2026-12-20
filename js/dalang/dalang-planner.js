
(function () {
  var C = window.PunkCore;
  var S = C.S;
  var draft = null;
  var $ = function(id) {
    return document.getElementById(id);
  };

  var templates = {
    agenda: 'Cek Kalender untuk jadwal acara dan informasi pendaftaran.',
    mabar: 'Cari partner di Warga atau kirim ajakan Duo lewat Arena.',
    karaoke: 'Open karaoke malam ini. Suara bagus opsional, percaya diri wajib.',
    movie: 'Movie night incoming. Siapkan cemilan dan rekomendasi film kalian.',
    challenge: 'Challenge baru dibuka! Cek ketentuan event dan ajak partner lu.',
    lapak: 'Ada karya baru di Lapak. Mampir dan dukung kreator markas.',
    briefing: 'Cek agenda dan jaga kenyamanan grup. Hormati privasi warga lain.'
  };

  function templateButtons() {
    return Object.keys(templates).map(function(key) {
      return '<button class="pill" type="button" ' +
        'data-planner="template" data-key="' + key + '">' +
        C.esc(key.charAt(0).toUpperCase()+key.slice(1)) +
        '</button>';
    }).join('');
  }

  function render() {
    var events = Array.isArray(S.events)
      ? S.events.slice(0,10) : [];

    var agenda = events.map(function(ev) {
      return '<div class="rw"><div style="min-width:0;overflow-wrap:anywhere">' +
        '<b>' + C.esc(ev.title || 'Event') + '</b>' +
        '<small>' + C.esc(ev.dateText || ev.date_text || 'Waktu belum tersedia') +
        '</small><small>' +
        C.esc(ev.rewardText || ev.reward_text || '') +
        '</small></div></div>';
    }).join('');

    return '<div class="card">' +
      '<small>MAS RAKA / CONTENT DESK</small>' +
      '<h3 style="font-size:23px;margin:8px 0">Content Planner</h3>' +
      '<p class="sub">Siapkan agenda dan pengumuman markas.</p>' +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Content Composer</h3>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0">' +
      templateButtons() + '</div>' +
      '<label>TUJUAN PENGUMUMAN</label>' +
      '<select id="dl-bc-target">' +
      '<option value="both">Grup & Channel</option>' +
      '<option value="group">Grup Markas</option>' +
      '<option value="channel">Channel Resmi</option>' +
      '</select>' +
      '<textarea id="dl-bc-text" rows="5" maxlength="4000" ' +
      'placeholder="Tulis pengumuman...">' +
      C.esc(draft && draft.owner === String(S.user.id)
        ? draft.text : '') + '</textarea>' +
      '<small id="dl-bc-count">Maksimal 4000 karakter</small>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<button class="btn b2" data-planner="draft">Simpan draft</button>' +
      '<button class="btn b2" data-planner="preview">Preview</button>' +
      '</div>' +

      '<button class="btn" data-act="dl-broadcast">Kirim pengumuman</button>' +
      '<small id="dl-draft-status" role="status"></small>' +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Event Planner</h3>' +
      '<select id="dl-event-preset">' +
      '<option value="">Pilih jenis kegiatan</option>' +
      '<option>Game Night</option>' +
      '<option>Karaoke Session</option>' +
      '<option>Movie Night</option>' +
      '<option>Creative Challenge</option>' +
      '<option>Late Night Talks</option>' +
      '<option>Photobooth Day</option>' +
      '</select>' +
      '<label>JUDUL EVENT</label>' +
      '<input id="dl-ev-title" maxlength="80" placeholder="Nama kegiatan">' +
      '<label>JADWAL</label>' +
      '<input id="dl-ev-date" maxlength="100" placeholder="Sabtu, 20.00 WIB">' +
      '<label>APRESIASI</label>' +
      '<input id="dl-ev-reward" maxlength="150" placeholder="Opsional">' +
      '<button class="btn b2" data-planner="event-preview">Preview event</button>' +
      '<button class="btn" data-act="dl-create-event">Terbitkan event</button>' +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Buka Sidang warga</h3>' +
      '<input id="dl-pl-q" maxlength="200" placeholder="Pertanyaan voting">' +
      '<textarea id="dl-pl-opts" rows="3" maxlength="500" ' +
      'placeholder="Pisahkan pilihan dengan koma"></textarea>' +
      '<small id="dl-poll-count">2–10 pilihan unik</small><label for="duration45">Durasi voting</label><select id="duration45"><option value="6">6 jam</option><option selected value="24">24 jam</option><option value="72">3 hari</option><option value="168">7 hari</option></select><p class="sub">Saat diterbitkan, bot mencoba mengumumkan voting ke grup. Tutup lebih awal lewat Sidang warga.</p>' +
      '<button class="btn b2" data-planner="poll-preview">Pratinjau voting</button>' +
      '<button class="btn" data-act="dl-create-poll">Buka voting</button>' +
      '</div>' +

      '<div class="card" style="margin-top:12px">' +
      '<h3>Agenda termuat</h3><div class="grp">' +
      (agenda || '<p class="sub">Belum ada agenda termuat.</p>') +
      '</div></div>';
  }

  function value(id) {
    return $(id) ? $(id).value.trim() : '';
  }

  function manager() {
    return S.user && ['owner','admin'].includes(S.user.role);
  }

  function notify(title,text) {
    C.notify('Mas Raka',title,text);
  }

  function preview(title,text) {
    C.sheet(
      '<h2>' + C.esc(title) + '</h2>' +
      '<div style="white-space:pre-wrap;overflow-wrap:anywhere;' +
      'font-size:15px;line-height:1.6;padding:14px;' +
      'background:rgba(128,128,128,.09);border-radius:14px">' +
      C.esc(text) + '</div>' +
      '<button class="btn b2" data-act="shut">Kembali</button>'
    );
  }

  function options() {
    return value('dl-pl-opts').split(',')
      .map(function(v) {
        return v.trim();
      }).filter(Boolean);
  }

  function validPoll(opts) {
    return opts.length >= 2 && opts.length <= 10 &&
      new Set(opts.map(function(v) {
        return v.toLowerCase();
      })).size === opts.length &&
      opts.every(function(v) {
        return v.length <= 100;
      });
  }

  function updateCount() {
    if ($('dl-bc-count')) {
      $('dl-bc-count').textContent =
        $('dl-bc-text').value.length + '/4000 karakter';
    }

    if ($('dl-poll-count')) {
      $('dl-poll-count').textContent =
        options().length + ' pilihan · 2–10 pilihan unik';
    }
  }

  document.addEventListener('input',function(e) {
    if (['dl-bc-text','dl-pl-opts'].includes(e.target.id)) {
      updateCount();
    }
  });

  document.addEventListener('change',function(e) {
    if (!manager()) return;

    if (e.target.id === 'dl-event-preset' &&
        e.target.value && $('dl-ev-title')) {
      $('dl-ev-title').value = e.target.value;
    }
  });

  document.addEventListener('click',function(e) {
    var btn = e.target.closest('[data-planner]');

    if (!btn || !manager()) return;

    var action = btn.dataset.planner;

    if (action === 'template') {
      var text = templates[btn.dataset.key];

      if (!text || !$('dl-bc-text')) return;

      if (value('dl-bc-text') &&
          !confirm('Ganti isi pengumuman dengan template?')) return;

      $('dl-bc-text').value = text;
      updateCount();

    } else if (action === 'draft') {
      draft = {
        owner:String(S.user.id),
        text:value('dl-bc-text')
      };

      $('dl-draft-status').textContent =
        'Draft tersimpan selama OS masih terbuka.';

    } else if (action === 'preview') {
      var content = value('dl-bc-text');

      if (!content) {
        return notify('Preview','Isi pengumuman dulu.');
      }

      var target = $('dl-bc-target');

      preview(
        'Preview pengumuman',
        'Tujuan: ' +
        target.options[target.selectedIndex].text +
        '\n\n' + content
      );

    } else if (action === 'event-preview') {
      var title = value('dl-ev-title');
      var date = value('dl-ev-date');

      if (!title || !date) {
        return notify('Event','Isi judul dan jadwal dulu.');
      }

      preview(
        'Preview event',
        title + '\n\nJadwal: ' + date +
        '\nApresiasi: ' +
        (value('dl-ev-reward') || 'Tidak ditentukan')
      );

    } else if (action === 'poll-preview') {
      var question = value('dl-pl-q');
      var opts = options();

      if (!question || !validPoll(opts)) {
        return notify(
          'Polling',
          'Isi pertanyaan dan 2–10 pilihan unik.'
        );
      }

      preview(
        'Preview voting',
        question + '\n\n' +
        opts.map(function(v,i) {
          return (i+1) + '. ' + v;
        }).join('\n')
      );
    }
  });

  window.PunkDalangPlanner = {
    render:render,
    validPoll:validPoll,
    clearDraft:function() {
      draft = null;
    }
  };
})();
