(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var searchQuery = '';
  var moodFilter = 'ALL';


  // 1. Halaman Utama Warga ("Siapa yang Masih Hidup?")

  var wantedFilter='ALL';

  function renderIcebreaker(){
    var questions=[
      'Kalau hidup lu punya soundtrack, lagunya apa?',
      'Siapa yang paling cocok jadi ketua geng di film?',
      'Apa unpopular opinion lu yang sebenarnya masuk akal?',
      'Kalau dikasih libur seminggu, lu mau ngapain?',
      'Apa skill random yang ternyata lu kuasai?',
      'Lagu apa yang nggak pernah lu skip?',
      'Kalau tongkrongan kita jadi film, judulnya apa?',
      'Apa hal kecil yang bikin mood lu balik?',
      'Karakter fiksi mana yang paling mirip lu?',
      'Apa pembelian terbaik lu tahun ini?',
      'Kalau bisa teleport sekarang, mau ke mana?',
      'Apa makanan yang sanggup lu makan tiap hari?',
      'Apa kebiasaan absurd yang masih lu pertahankan?',
      'Siapa yang paling susah diajak serius di markas?',
      'Kalau punya band, apa nama band lu?',
      'Apa game yang bikin lu lupa waktu?',
      'Apa nasihat terbaik yang pernah lu dapet?',
      'Kalau punya satu superpower, pilih apa?',
      'Apa hal yang lagi pengen lu pelajari?',
      'Kalau hari ini jadi judul novel, judulnya apa?'
    ];

    var day=Math.floor(
      (Date.now()+7*3600000)/86400000
    );

    return '<div class="grp" style="padding:16px;margin-bottom:14px">'+
      '<small style="color:var(--yel);font-weight:700">OBROLAN HARI INI</small>'+
      '<h3 style="line-height:1.5;margin:10px 0">'+
      C.esc(questions[day%questions.length])+'</h3>'+
      '<small>Pakai pertanyaan ini buat mulai obrolan.</small>'+
      '<button class="btn b2" data-act="app" data-id="kotak">Buka Kotak untuk mengirim surat</button>'+
      '</div>';
  }

  function renderWarga() {
    var bdayBanner = typeof window.renderBirthdayBannerSlot === 'function'
      ? window.renderBirthdayBannerSlot()
      : '';

    return window.PunkMemberDirectory.render()+bdayBanner+'<div class="hub45"><button data-act="app" data-id="tongkrongan"><b>Tongkrongan ↗</b><small>Menfess, voting, ajakan main dan papan warga</small></button></div>';
  }
  C.Views.tongkrongan=function(){
    const cards=[
      ['menfess','01 · Titip pesan','Menfess','Pesan publik tanpa nama. Cek status dan balasan di Kiriman gua.'],
      ['sidang','02 · Ikut putuskan','Sidang Warga','Beri satu suara pada voting aktif atau baca hasil keputusan.'],
      ['wanted','03 · Cari barengan','Cari Teman Main','Buka ajakan yang masih ada slot atau buat ajakan ke grup.'],
      ['meme','04 · Bagikan karya','Papan Warga','Pilih Galeri di Mini App atau kiriman ke Telegram. Tujuannya terpisah.']
    ];
    return '<section class="community55"><header class="communityHead55"><small>RUANG WARGA</small><h2>Tongkrongan</h2><p>Tempat ngobrol, main bareng dan ikut ambil keputusan.</p></header><div class="hub45 communityDoors55">'+cards.map(([id,k,t,d])=>'<button data-act="app" data-id="'+id+'"><span>'+k+'</span><b>'+t+'</b><small>'+d+'</small></button>').join('')+'</div></section>'+renderIcebreaker();
  };
  C.Views.menfess=function(){return '<div class="mf45 community55"><header class="communityHead55"><small>TONGKRONGAN / PESAN KOMUNITAS</small><h2>Menfess</h2><p>Titip pesan publik tanpa nama. Semua kiriman ditinjau, bukan langsung tayang.</p></header>'+renderKotak()+'</div>'};

  // 2. Halaman Wanted Board (Cari Komplotan -> Auto-Post ke Grup, Auto-Expired 24 Jam)
  function renderWanted() {

    var allPosts=(S.wanted||[]).filter(p=>!p.expires||p.expires>Date.now());

    var posts=allPosts.filter(function(p){
      return wantedFilter==='ALL' ||
        p.category===wantedFilter;
    });

    var categories=['ALL'].concat(
      Array.from(new Set(allPosts.map(p=>p.category)))
    );

    var wantedFilters='<div style="display:flex;gap:6px;overflow-x:auto;margin:12px 0">'+
      categories.map(function(cat){
        return '<button class="pill" data-act="wg-wanted-filter" data-val="'+
          C.esc(cat)+'" style="flex-shrink:0;'+
          (cat===wantedFilter?'background:var(--yel);color:#111':'')+
          '">'+C.esc(cat==='ALL'?'Semua':cat)+'</button>';
      }).join('')+'</div>';

    var myId = S.user ? String(S.user.id) : '';
    var isStaff = ['owner','admin','moderator'].includes(S.user?.role);

    var clearBtn = isStaff
      ? '<button class="btn b2" style="margin-top:0;margin-bottom:16px" data-act="wg-wanted-clear">🧹 Hapus semua ajakan</button>'
      : '';

    return (
      '<button class="btn" style="margin-top:0;margin-bottom:10px" data-act="wg-wanted-new">+ Buat ajakan ke grup</button>' +
      clearBtn + wantedFilters +
      '<p class="bal" style="margin-bottom:12px">Papan cari partner mabar, voice, atau karya (aktif 24 jam)</p>' +
      '<div class="grp">' +
        (posts.length
          ? posts.map(function (p) {
              var hosting=myId&&String(p.authorId)===myId,joined=hosting||p.mine;
              var full=Number(p.joined||1)>=Number(p.slots);
              var closes=p.expires?new Date(p.expires).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':'';
              var canDel = isStaff || hosting;
              var delBtn = canDel
                ? '<button class="pill" style="background:#ef444426;color:#f87171" data-act="wg-wanted-del" data-id="' + C.esc(p.id) + '">🗑️ Hapus</button>'
                : '';

              return (
                '<div class="rw" style="flex-direction:column;align-items:flex-start">' +
                  '<div style="display:flex;justify-content:space-between;width:100%">' +
                    '<b style="color:var(--yel)">🔎 ' + C.esc(p.category) + '</b>' +
                    '<small>Slot: ' + (p.joined || 1) + '/' + p.slots + '</small>' +
                  '</div>' +
                  '<div style="font-size:14px;margin:4px 0">' + C.esc(p.note) + '</div>' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:4px">' +
                    '<small>Oleh: ' + C.esc(p.authorName) + (closes?' · Tutup '+C.esc(closes):'') + '</small>' +
                    '<div style="display:flex;gap:6px">' +
                      delBtn +
                      '<button class="pill" data-act="wg-wanted-join" data-id="' +
C.esc(p.id) + '"' +
(joined||full?' disabled':'') +
'>' + (hosting?'Ajakan lu':joined?'Sudah ikut':full?'Penuh':'Ikut main') +
'</button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('')
          : '<div class="rw"><small>Belum ada ajakan. Tulis aktivitas dan jumlah teman yang lu cari.</small></div>') +
      '</div>'
    );
  }

  // 3. Halaman Kotak (Menfess -> Moderasi Dalang -> Channel)
  function renderKotak() {
    var archiveSection = typeof window.renderKotakArchiveSection === 'function'
      ? window.renderKotakArchiveSection()
      : '';

    return '<details class="compose45"><summary><span class="eyebrow46">POS WARGA</span><b>Pesan tanpa nama</b><span>Terbuka untuk semua warga.</span><strong>＋ Tulis Menfess</strong></summary>' + (
      '<div class="grp" style="margin-bottom:16px">' +
        '<div class="rw"><div><b>Titip pesan publik</b><small>Setelah disetujui, pesan bisa tampil di Mini App, grup dan channel Telegram. Nama disembunyikan dari warga. Sistem menyimpan ID pengirim.</small></div></div>' +
      '</div>' +
      '<label>KATEGORI PESAN</label>' +
      '<select id="mf-cat">' +
        '<option value="Confession">💌 Confession</option>' +
        '<option value="Titip Pesan">📨 Titip Pesan</option>' +
        '<option value="Cerita Random">🌀 Cerita Random</option>' +
        '<option value="Apresiasi">🙌 Apresiasi Warga</option>' +
      '</select>' +
      '<label>Isi pesan · minimal 5 karakter <span id="counter46">0 / 280</span></label>' +
      '<textarea id="mf-txt" aria-label="Pesan publik 5 sampai 280 karakter" maxlength="280" placeholder="Tulis pesan atau apresiasi lo di sini..."></textarea>' +
      '<button class="btn" data-act="wg-menfess-send">Pratinjau &amp; ajukan</button><p class="submissionNote55" role="status"></p>' +
      '</details>'+archiveSection
    );
  }

  // 4. Halaman Sidang Warga (Polling Komunitas)

  function renderSidang(){
    if(window.ballot45)return '<section class="community55"><header class="communityHead55"><small>TONGKRONGAN / KEPUTUSAN BERSAMA</small><h2>Sidang Warga</h2><p>Satu suara per sidang. Buka hasil lama tanpa mengubah pilihan yang sudah masuk.</p></header>'+window.ballot45()+'</section>';
    var polls=S.polls||[];

    return '<p class="bal">COMMUNITY POLL · Suara lu berarti.</p>'+
      (polls.length?polls.map(function(pl){
        var total=Number(pl.totalVotes)||0;

        return '<div class="grp" style="padding:16px;margin-bottom:12px">'+
          '<small style="color:var(--yel)">SIDANG WARGA</small>'+
          '<h3 style="line-height:1.5">'+C.esc(pl.question)+'</h3>'+
          (pl.options||[]).map(function(opt,idx){
            var votes=Number(opt.votes)||0;
            var pct=total?Math.min(100,Math.round(votes/total*100)):0;

            return '<div style="margin:12px 0">'+
              '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px">'+
              '<b>'+C.esc(opt.label)+'</b>'+
              '<small>'+pct+'%</small></div>'+
              '<div style="height:7px;background:rgba(127,127,127,.15);border-radius:8px;overflow:hidden">'+
              '<div style="height:100%;width:'+pct+'%;background:var(--yel);border-radius:8px"></div></div>'+
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">'+
              '<small>'+votes+' suara</small>'+
              '<button class="pill" data-act="wg-vote" data-pid="'+
              C.esc(pl.id)+'" data-idx="'+idx+'">Pilih</button>'+
              '</div></div>';
          }).join('')+
          '<small>Total '+total+' suara</small></div>';
      }).join(''):
        '<div class="grp"><div class="rw"><small>Belum ada polling komunitas.</small></div></div>');
  }

  C.Views.warga = renderWarga;
  C.Views.wanted = renderWanted;
  C.Views.kotak = function () {
    const row=(attr,icon,title,hint)=>'<button type="button" class="door65-row" '+attr+'><svg width="31" height="31" viewBox="0 0 32 32" focusable="false" aria-hidden="true"><use href="./assets/doors65.svg?v=6501#'+icon+'"/></svg><span class="door65-copy"><b>'+title+'</b><small>'+hint+'</small></span><span class="door65-next" aria-hidden="true">›</span></button>';
    return '<div class="doors65 kotak65"><div data-inbox44="mail" aria-live="polite"></div>'+
      '<section aria-labelledby="kotak-private65"><h3 id="kotak-private65">Pribadi</h3>'+
        row('data-open-post-office','letter','Surat pribadi','Tulis atau baca surat lu.')+
        row('data-open-gift-studio','gift','Hadiah','Kirim atau buka kado.')+
        row('data-act="app" data-id="rahasia"','anon','Pesan anonim','Untuk satu warga, lewat moderasi.')+
      '</section><section aria-labelledby="kotak-public65"><h3 id="kotak-public65">Publik</h3>'+
        row('data-act="app" data-id="menfess"','menfess','Menfess publik','Baca pesan warga atau cek kiriman lu.')+
      '</section><nav class="door65-links" aria-label="Arsip pribadi">'+
      '<button type="button" data-open-memory-box>Trace privat</button><button type="button" data-archive36>Arsip Story</button></nav></div>';
  };
  C.Views.rahasia=()=>window.renderSocialHub();
  C.Views.sidang = renderSidang;

  if (window.__punkWargaBound) return;
  window.__punkWargaBound = true;

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'wg-search') {
      searchQuery = e.target.value;
      var pos = e.target.selectionStart;
      C.refresh();
      var el = document.getElementById('wg-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    }
  });

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'wg-wanted-filter') {
      wantedFilter=t.getAttribute('data-val')||'ALL';
      C.refresh();
    } else if (act === 'wg-mood-filter') {
      moodFilter = t.getAttribute('data-val') || 'ALL';
      C.refresh();
    } else if (act === 'wg-view') {
      if (window.openWargaProfile) window.openWargaProfile(t.getAttribute('data-uid'));
    } else if (act === 'wg-spark-invite') {
      var targetUsn = t.getAttribute('data-usn');
      t.disabled = true;
      try {
        var spRes = await API.post('/api/spark/action', { type: 'SPARK_INVITE_SEND', targetUsername: targetUsn });
        if(spRes.ok===false)throw new Error(spRes.message||'Undangan belum terkirim.');
        t.textContent='Terkirim';
        C.notify('PUNKSHIT', 'Spark', spRes.message || ('Ajakan Spark udah meluncur ke @' + targetUsn + '!'));
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info Spark', err.message);
      }
    } else if (act === 'wg-sapa') {
      var targetId = t.getAttribute('data-uid');
      var targetName = t.getAttribute('data-name');
      t.disabled = true;
      try {
        await API.post('/api/social/greet', { targetUserId: targetId });
        C.notify('PUNKSHIT','Sapaan di Markas','Lu menyapa '+targetName+'.');
      } catch (err) {
        C.notify('PUNKSHIT', 'Info', err.message);
      } finally {
        t.disabled = false;
      }
    } else if (act === 'wg-wanted-new') {
      C.sheet(
        '<h2>Buat ajakan main</h2>' +
        '<p class="sub">Tulis aktivitas dan jumlah peserta. Ajakan akan dipublikasikan ke grup.</p>' +
        '<label>KATEGORI</label>' +
        '<select id="wt-cat"><option>Gas Mabar</option><option>Nongki Voice</option><option>Movie Night</option><option>Partner RP</option><option>Duo Mission</option></select>' +
        '<label>JUMLAH SLOT</label>' +
        '<input id="wt-slots" type="number" min="2" max="10" value="3">' +
        '<label>CATATAN</label>' +
        '<input id="wt-note" maxlength="90" placeholder="Santai aja, yang penting asik dan kompak...">' +
        '<div style="display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:12px">' +
          '<button class="btn b2" style="margin:0" data-act="shut">BATAL</button>' +
          '<button class="btn" style="margin:0" data-act="wg-wanted-submit">Kirim ke grup</button>' +
        '</div>'
      );
    } else if (act === 'wg-wanted-submit') {
      var cat = document.getElementById('wt-cat').value;
      var slots = Number(document.getElementById('wt-slots').value) || 3;
      var note = (document.getElementById('wt-note').value || '').trim();
      if (note.length < 3) {
        C.notify('PUNKSHIT', 'Cek Catatan', 'Tulis catatan singkatnya dulu ya cuy.');
        return;
      }
      t.disabled = true;
      try {
        var res = await API.post('/api/wanted', { category: cat, slots: slots, note: note });
        if (res.wanted) S.wanted = res.wanted;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Ajakan main', 'Ajakan lu sudah tercatat di papan warga.');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      }
    } else if (act === 'wg-wanted-join') {
      var wid = t.getAttribute('data-id');
      t.disabled = true;
      try {
        var res = await API.post('/api/wanted/join', { wantedId: wid });
        if (res.wanted) S.wanted = res.wanted;
        C.refresh();
        C.notify('PUNKSHIT', 'Gabung Berhasil 🙌', 'Sip, lo resmi masuk list komplotan!');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'wg-wanted-del') {
      if(!confirm('Hapus Wanted Board ini?')) return;
      var delWid = t.getAttribute('data-id');
      t.disabled = true;
      try {
        var dRes = await API.post('/api/wanted/delete', { wantedId: delWid });
        if (dRes.wanted) S.wanted = dRes.wanted;
        C.refresh();
        C.notify('PUNKSHIT', 'Dihapus', 'Ajakan sudah dihapus.');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'wg-wanted-clear') {
      if(!confirm('Hapus seluruh Wanted Board?')) return;
      t.disabled = true;
      try {
        var cRes = await API.post('/api/wanted/clear', {});
        S.wanted = cRes.wanted || [];
        C.refresh();
        C.notify('PUNKSHIT', 'Papan dibersihkan', cRes.message || 'Semua ajakan sudah dihapus.');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    } else if (act === 'wg-menfess-send') {
      const category=document.getElementById('mf-cat'),input=document.getElementById('mf-txt');
      if(!category||!input)return;
      const owner=String(S.user?.id||''),live=()=>owner&&owner===String(S.user?.id||'')&&t.isConnected;
      const note=t.closest('details')?.querySelector('.submissionNote55');
      var mCat = category.value;
      var mTxt = input.value.trim();
      if (mTxt.length < 5) {
        if(note)note.textContent='Pesan minimal 5 karakter.';
        input.focus();
        return;
      }
      t.disabled = true;
      try {
        if(!await window.ask49('Ajukan Menfess publik?',mCat+' · '+mTxt+' — Pengurus meninjau dulu sebelum publikasi.','Ajukan')||!live())return;
        if(note)note.textContent='Mengajukan pesan…';
        await API.post('/api/menfess', { category: mCat, text: mTxt });
        if(!live())return;
        input.value='';document.getElementById('counter46').textContent='0 / 280';input.closest('details').open=false;
        if(note)note.textContent='';
        document.querySelector('[data-mid="mine"]')?.click();
        C.notify('PUNKSHIT', 'Menfess menunggu tinjauan', 'Cek statusnya di Kiriman gua.');
      } catch (err) {
        if(live()&&note)note.textContent='Status belum terkonfirmasi. Cek Kiriman gua sebelum mencoba ulang.';
      } finally {
        if(live())t.disabled = false;
      }
    } else if (act === 'wg-vote') {
      var pid = t.getAttribute('data-pid');
      var idx = Number(t.getAttribute('data-idx'));
      if(!confirm('Pilih “'+t.textContent.trim()+'”? Suara tidak bisa diganti.'))return;
      t.disabled = true;
      try {
        var res = await API.post('/api/polls/vote', { pollId: pid, optionIndex: idx });
        if (res.polls) S.polls = res.polls;
        C.refresh();
        C.notify('PUNKSHIT', 'Suara tercatat', 'Pilihan lu terkunci. Lihat perolehan suara di Sidang.');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    }
  });
})();
