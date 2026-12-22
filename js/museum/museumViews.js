(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;
  var M = window.PunkMuseumMod;

  function renderMuseum() {
    var tab = S.curTab.museum || 'booth';
    var u = S.user || {};

    var tabsHtml =
      '<div class="tabs">' +
        '<button class="tab' + (tab === 'booth' ? ' on' : '') + '" data-act="ms-tab" data-tab="booth">📸 Bilik Foto</button>' +
        '<button class="tab' + (tab === 'capsule' ? ' on' : '') + '" data-act="ms-tab" data-tab="capsule">📦 Time Capsule</button>' +
        '<button class="tab' + (tab === 'wall' ? ' on' : '') + '" data-act="ms-tab" data-tab="wall">🏛️ Memory Wall</button>' +
      '</div>';

    if (tab === 'booth') {
      var defTitle = M.pbState.title || 'Midnight Hangout';
      var defArtist = M.pbState.artist || (u.name || 'Warga Markas');

      return (
        tabsHtml +
        '<div class="grp" style="margin-bottom:14px">' +
          '<div class="rw"><div><b>🎵 Photobooth Cover & Spotify Style</b><small>Bikin kartu foto ala cover album & pemutar lagu. Unduh PNG atau kirim ke Board & Channel Info!</small></div></div>' +
        '</div>' +

        '<input type="file" id="pb-file" accept="image/png,image/jpeg,image/webp" hidden>' +
        '<div style="display:flex;gap:8px;margin-bottom:12px">' +
          '<button class="btn b2" style="margin-top:0;flex:1" data-act="ms-pick-photo">📁 Pilih Foto dari Galeri</button>' +
          (M.pbState.img ? '<button class="btn b2" style="margin-top:0;width:auto;padding:0 14px" data-act="ms-reset-photo">🔄 Reset</button>' : '') +
        '</div>' +

        '<label>GAYA KARTU / COVER</label>' +
        '<div class="chips" style="margin-bottom:10px">' +
          Object.keys(M.STYLES).map(function (k) {
            return '<button class="chip' + (M.pbState.style === k ? ' on' : '') + '" data-act="ms-style" data-k="' + k + '">' + M.STYLES[k].name + '</button>';
          }).join('') +
        '</div>' +

        '<label>TONE / FILTER FOTO</label>' +
        '<div class="chips" style="margin-bottom:10px">' +
          M.FILTERS.map(function (fl) {
            return '<button class="chip' + (M.pbState.filter === fl.id ? ' on' : '') + '" data-act="ms-filter" data-f="' + fl.id + '">' + fl.name + '</button>';
          }).join('') +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div>' +
            '<label>JUDUL LAGU / MOMEN</label>' +
            '<input id="pb-title" maxlength="32" placeholder="mis. After Hours" value="' + C.esc(defTitle) + '">' +
          '</div>' +
          '<div>' +
            '<label>ARTIS / NAMA LO</label>' +
            '<input id="pb-artist" maxlength="30" placeholder="mis. Ken" value="' + C.esc(defArtist) + '">' +
          '</div>' +
        '</div>' +

        '<canvas id="pb-cv" class="pb-canvas" width="600" height="780"></canvas>' +

        '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin:8px 0">' +
          '<button type="button" class="pill" style="font-size:11px" data-act="ms-toggle-play">' + (M.pbState.playing ? '⏸ Pause Icon' : '▶️ Play Icon') + '</button>' +
          '<button type="button" class="pill" style="font-size:11px;background:rgba(255,255,255,.1)" data-act="ms-shuffle-bar">🔀 Geser Durasi</button>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px">' +
          '<button class="btn b2" style="margin-top:0" data-act="ms-export">💾 Simpan Gambar</button>' +
          '<button class="btn" style="margin-top:0" data-act="ms-post-board">🚀 Kirim ke Board & CH</button>' +
        '</div>'
      );
    }

    if (tab === 'capsule') {
      return (
        tabsHtml +
        '<div class="grp" style="margin-bottom:14px">' +
          '<div class="rw"><div><b>📦 Kapsul Waktu Markas</b><small>Tulis pesan buat diri lo sendiri atau anak-anak tongkrongan di masa depan. Pesan terkunci rapat sampai tanggal yang lo tentuin!</small></div></div>' +
        '</div>' +
        '<label for="cap-date">TANGGAL BUKA SEGEL</label>' +
        '<input id="cap-date" type="date" min="' + M.getTomorrowStr() + '" value="' + M.getTomorrowStr() + '">' +
        '<label for="cap-msg">ISI PESAN KAPSUL</label>' +
        '<textarea id="cap-msg" rows="4" maxlength="280" placeholder="Tulis harapan, prediksi, atau pesan rahasia buat masa depan..."></textarea>' +
        '<button class="btn" data-act="core-capsule">🔒 SEGEL KAPSUL WAKTU</button>'
      );
    }

    var feedItems = (S.feed || []).slice(0, 8);
    var feedHtml = feedItems.length
      ? feedItems.map(function (f) {
          var tStr = f.createdAt ? new Date(f.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Arsip';
          return '<div class="rw"><div><b>📌 ' + C.esc(f.text) + '</b><small>Tercatat di log markas · ' + C.esc(tStr) + '</small></div></div>';
        }).join('')
      : '<div class="rw"><small>Belum ada catatan arsip terbaru di markas.</small></div>';

    return (
      tabsHtml +
      '<div class="grp" style="margin-bottom:12px">' +
        '<div class="rw"><div><b>🏛️ Some moments deserve to stay.</b><small>Arsip kenangan, quote ikonik, dan dokumentasi event pilihan pengurus tayang di Channel Info resmi Punkshit.</small></div></div>' +
      '</div>' +
      '<div class="grp" style="margin-bottom:14px">' +
        '<div class="rw">' +
          '<div><b>🖼️ Kirim Momen ke Meme & Galeri Board</b><small>Punya foto atau meme seru bareng warga? Unggah biar masuk arsip!</small></div>' +
          '<button class="pill" data-act="app" data-id="meme">Buka Board</button>' +
        '</div>' +
      '</div>' +
      '<h3 class="gh">JEJAK ARSIP MARKAS TERBARU</h3>' +
      '<div class="grp">' + feedHtml + '</div>'
    );
  }

  let telegramReceipt55;
  const targets55={group:['Grup'],channel:['Channel Info'],both:['Grup','Channel Info']};
  function receipt55(){
    if(!telegramReceipt55||String(S.user?.id)!==telegramReceipt55.owner)return '';
    const {target,delivered}=telegramReceipt55;
    const status=targets55[target].map(label=>'<li><b>'+label+'</b><small>'+(delivered.includes(label)?'Terkonfirmasi':'Belum terkonfirmasi')+'</small></li>').join('');
    return '<section class="telegramReceipt55" role="status"><h3>Receipt Telegram terakhir</h3><ul>'+status+'</ul>'+
      (targets55[target].some(n=>!delivered.includes(n))?'<small>Cek tujuan yang belum terkonfirmasi sebelum mengulang. Pilih hanya tujuan itu.</small>':'')+'</section>';
  }
  function renderMeme() {
    return `<section class="post51">
      <div class="cover51"><small>TONGKRONGAN / PAPAN WARGA</small><strong>Papan Warga</strong>Pilih tujuan sebelum bagikan momen. Tidak ada kirim silang otomatis.</div>
      <button class="galleryEntry53" data-gallery53><b>Bagikan ke Galeri ›</b><small>Hanya di Mini App · foto, GIF, video dan apresiasi</small></button>
      <h3>Terbitkan ke Telegram</h3><small>Kiriman ini tidak masuk Galeri Mini App.</small>
      ${receipt55()}
      <label for="mm-target55">Tujuan Telegram</label><select id="mm-target55"><option value="both">Grup dan Channel Info</option><option value="group">Grup saja</option><option value="channel">Channel Info saja</option></select>
      <input type="file" id="mm-file" accept="image/png,image/jpeg,image/webp,image/gif,video/webm" hidden>
      <button data-act="mm-pick"><b id="mm-file-status">＋ Pilih foto, GIF atau video</b><small>JPG · PNG · WebP · GIF · WebM　/　10 MB</small></button>
      <div id="mm-prev-wrap" style="display:none"></div>
      <button hidden data-act="mm-clear">Lepas media</button>
      <label for="mm-cap">Keterangan <output id="count51">0 / 90</output></label>
      <textarea rows="2" id="mm-cap" maxlength="90" placeholder="Ada cerita di baliknya?"></textarea>
      <button class="btn" disabled data-act="mm-upload">Pratinjau &amp; kirim ke Telegram</button>
      <p role="status" id="note51">Pratinjau hanya terlihat oleh lu sampai pengiriman dikonfirmasi.</p></section>`;
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='mm-cap')document.getElementById('count51').textContent=e.target.value.length+' / 90'
  });

  function renderRules(){
    const topics=[
      ['Pajang item di PunkID','Di PunkID sendiri, ketuk Pajang item dan pilih Gift Pin milik lu. Pilih Benda Andalan untuk menentukan pin pertama. Maksimal tiga pin tampil sebagai buket di sampul. Ketuk Hadiah untuk melihat semua pin. Gift Pin Collab bisa dipajang selama masih lu punya. Untuk border, buka Koleksi → Dekorasi avatar. Pengunjung bisa lihat, tapi nggak bisa ngedit.','gue','PunkID'],
      ['Story foto dan video · Simpan arsip','Pilih + Story di Markas atau PunkID. Periksa penerima sebelum membagikan. Untuk foto atau video, pilih satu warga atau semua warga. Batas media 16 MB dan video 30 detik. Aktifkan arsip sebelum mengirim. Story aktif 24 jam. Ketuk Dilihat di Story sendiri untuk cek penonton.','museum','Arsip di Museum'],
      ['Catat Chapter dan pilih Primary Spark','Buka Ruang pribadi di PunkID untuk Chapter privat dan Primary Spark. Lewat Atur tampilan, lu bisa tambah wording lokasi, aktifkan ulang tahun, atau pilih sampai tiga edit publik.','gue','PunkID'],
      ['Main Solo atau Duo','Arena → Sesi Duo menampilkan Quick Duel, Mind Sync, dan Capit Tandem. Spark tidak wajib. Ketuk Latihan Mancing di Solo untuk coba lokasi tanpa memakai kuota. Ketuk Aturan di baris game. Skor sesi untuk hasil ronde, XP untuk progres, PSC buat belanja.','arena','Arena'],
      ['Belanja dan cek transaksi','Di Lapak, ketuk Filter untuk memilih jenis, stok, dan urutan barang. Benda pajangan masuk Koleksiku dan border dipasang di avatar. Kalau checkout Karya terputus, ketuk Cek bukti pembelian; jangan bikin checkout kedua.','kas','Dompet'],
      ['Pesan karya atau buka toko','Cari portofolio lewat Galeri warga. Susun brief dengan tenggat, biaya, revisi dan izin pakai. Menyalin brief tidak mengirim pesanan atau memotong PSC. Buka Toko saya untuk mengelola karya.','lapakwarga','Karya Warga'],
      ['Cek agenda dan ulang tahun','Ketuk tanggal bertitik untuk melihat ringkasan. Pilih kategori di Agenda Markas untuk membuka acara. Gunakan Ubah di bagian Ulang tahun untuk mengganti tanggal.','event','Kalender'],
      ['Kelola undangan Spark','Terima ajakan hanya jika setuju. Relasi aktif tidak mewajibkan aktivitas harian. Pilih partner. Jurnal buat catatan berdua, Album buat foto yang kalian simpan bersama. Keduanya tetap mengikuti izin kalian. Studio Foto bisa simpan PNG langsung; periksa preview setelah ganti foto.','spark','Spark'],
      ['Atur surat dan hadiah','Di Kotak → Surat pribadi, Privasi ada di kanan atas. Pengaturan menerima hadiah terpisah dari surat. Jika kiriman tidak masuk, cek izin penerimaan sebelum meminta pengiriman ulang.','kotak','Kotak'],
      ['Temukan Trace dan Chronicle','Di Museum, buka Trace untuk kenangan privat. Titipan Afterglow yang sudah dibuka bisa ditandai di tab Event, termasuk Polaroid, surat, dan kado simbolis. Chronicle untuk edisi resmi. Galeri Warga buat momen yang sengaja dibagikan.','museum','Museum'],
      ['Titip Menfess','Pilih Tulis Menfess. Pengurus meninjau pesan sebelum tayang. Lihat Kiriman gua untuk mengikuti status. Surat pribadi tetap di Kotak.','menfess','Menfess'],
      ['Beri suara di Sidang','Pilih satu jawaban dan konfirmasi. Suara terkunci dan memberi 2 Cred. Lihat tab Selesai untuk hasil akhir.','sidang','Sidang'],
      ['Pahami tanda belum dibaca','Ketuk Kabar di dock halaman depan. Angka kecil menandai kabar belum dibaca. Lihat hingga 50 pemberitahuan terbaru dalam 30 hari. Menandai kabar dibaca tidak membuka surat atau hadiah.','markas','Kabar'],
      ['Cari teman main','Gunakan Tongkrongan untuk memposting ajakan ke grup. Gunakan Warga untuk mencari profil tertentu.','tongkrongan','Tongkrongan'],
      ['Aturan komunitas',S.rulesHelp?.pasal||'Hormati privasi dan batas RP. Jangan bagikan informasi OOC tanpa izin.'],
      ['Hias pohon & main Dapur Natal','Masuk Kalender → Afterglow. Seret ornamen ke dahan di Hias pohon, atau pilih ornamen lalu ketuk dahan. Jangan lupa simpan. Rakit Snowman untuk buat karakter atau ganti aksesori. Dapur buat putar glasir kue jahe sampai pas di tanda; selesaikan tiga loyang untuk buka Syal Aurora dan ekspresi Kedip. Di Papan titipan, seret kado ke titik yang lu mau. Kado baru dikirim setelah konfirmasi dan hanya sesuai jadwal.','event','Kalender'],
      ['Laporkan foto, video, atau caption di Papan Warga','Buka kiriman di Galeri → Laporkan kiriman. Pilih Privasi, Konten, atau Spam. Laporan masuk ke pengurus yang punya akses moderasi, bukan ke feed. “Laporan lu sudah diterima” berarti tercatat, bukan berarti konten sudah diturunkan. Galeri tidak menampilkan hasil tinjauan ke pelapor.','@gallery','Galeri Warga'],
      ['Hentikan atau laporkan pesan anonim','Di Pesan Anonim → Masuk, pesan tersegel bisa ditolak tanpa membuka isinya. Pakai Blokir pengirim untuk mencegah kiriman dari akun itu, atau Laporkan pesan untuk minta tinjauan pengurus berwenang. Konfirmasi laporan hanya berarti sudah tercatat; tidak ada pelacakan keputusan di layar ini.','rahasia','Pesan Anonim'],
      ['Cari status Menfess yang gue kirim','Menfess publik ditinjau pengurus sebelum bisa dipublikasikan. Buka Kiriman gua untuk lihat status moderasi dan hasil pengiriman Telegram yang tersedia. Disetujui tidak selalu berarti sudah tampil di kedua tujuan. Kalau belum terkonfirmasi, jangan kirim ulang hanya karena belum terlihat.','menfess','Menfess'],
      ['Surat atau hadiah belum sampai','Surat dan hadiah punya pengaturan penerimaan masing-masing. Cek riwayat di Kotak dan minta penerima mengecek izinnya. Kalau kirim hadiah terputus, cek bukti pengiriman sebelum mencoba lagi agar tidak membayar dua kali. Isi surat atau hadiah bukan untuk dimasukkan ke laporan Galeri.','kotak','Kotak'],
      ['Mau lapor masalah lain atau bahas informasi privat','Laporan dalam aplikasi menempel pada kiriman yang dilaporkan; ini bukan tiket bantuan umum. Untuk masalah lain, hubungi pengurus yang lu kenal secara privat. Sebut fitur, waktu WIB, dan gejalanya. Jangan tulis password, OTP, data OOC, atau isi korespondensi privat di Menfess atau grup. Tidak ada status tiket di aplikasi.'],
      ['Ajukan kolektibel','Di Lapak, buka Opsi → Kreator lalu pilih Ajukan collectible, unggah desain Gift Pin atau border avatar, cek pratinjau dan kirim. Cek Status kurasi; item belum tampil di katalog sebelum disetujui.','lapak','Lapak']
    ];
    const groups=[
      ['Ada masalah? Pilih sesuai kejadiannya',[16,17,18,19,20]],
      ['Mulai dari sini',[0,15,3,4]],
      ['Profil & teman',[1,2,7]],
      ['Pesan, privasi & arsip',[8,9,10,12]],
      ['Acara & karya',[6,13,11,5,21,14]]
    ];
    return '<section class="guide4 guide46 help63"><header><h3>Pusat Bantuan</h3><p>Mulai dari masalahnya: cari jalur yang tepat, siapa yang menangani, dan status apa yang bisa lu cek.</p></header><input type="search" data-guide4 placeholder="Cari: lapor, blokir, hadiah, Story…" aria-label="Cari panduan">'+groups.map(([name,ids])=>
     '<section class="chapter46 helpSection63"><h3>'+name+'</h3><div>'+ids.map(j=>{
       const [title,body,id,label]=topics[j];
       return '<details><summary><span>'+C.esc(title)+'</span></summary><div><p>'+C.esc(body)+'</p>'+(id?'<button type="button" '+(id==='@gallery'?'data-gallery53':'data-act="app" data-id="'+id+'"')+'>Buka '+C.esc(label)+' ↗</button>':'')+'</div></details>';
     }).join('')+'</div></section>').join('')+'<p hidden data-no4 class="note46">Belum ketemu. Coba kata seperti kado, pajang, atau Story.</p></section>';


  }
  C.Views.museum = function(){
    const row=(attr,icon,title,hint)=>'<button type="button" class="door65-row" '+attr+'><svg width="31" height="31" viewBox="0 0 32 32" focusable="false" aria-hidden="true"><use href="./assets/doors65.svg?v=6501#'+icon+'"/></svg><span class="door65-copy"><b>'+title+'</b><small>'+hint+'</small></span><span class="door65-next" aria-hidden="true">›</span></button>';
    return '<div class="doors65 museum65"><header class="cover51"><small>MUSEUM / PUNKSHIT.OS</small><strong>Jejak &amp; edisi</strong><span>Arsip lu dan terbitan warga, terpisah.</span></header>'+
      '<section aria-labelledby="museum-community63"><h3 id="museum-community63">Untuk warga</h3>'+
        row('data-w41="book"','chronicle','Chronicle','Baca edisi resmi yang sudah terbit.')+
        row('data-open-showcase','gallery','Galeri karya','Karya yang dipublikasikan warga.')+
        row('data-act="app" data-id="meme"','board','Papan warga','Galeri warga dan publikasi Telegram.')+
      '</section><section aria-labelledby="museum-private63"><h3 id="museum-private63">Arsip pribadi · hanya lu</h3>'+
        row('data-open-memory-box','trace','Trace','Surat, hadiah, dan bookmark Event · Polaroid.')+
        row('data-archive36','story','Arsip Story','Story yang lu pilih untuk disimpan.')+
        row('data-act="app" data-id="kapsul"','capsule','Kapsul Waktu','Pesan untuk dibuka nanti.')+
        row('data-board50','snow','Titipan Snowman','Buka papan lu dan lihat kiriman asli.')+
      '</section></div>';
  };
  C.Views.meme = renderMeme;
  C.Views.rules = renderRules;

  if (window.__punkMuseumBound) return;
  window.__punkMuseumBound = true;

  document.addEventListener('input', function (e) {
    if (!e.target) return;
    if (e.target.id === 'pb-title') {
      M.pbState.title = e.target.value;
      M.drawPhotobooth();
    } else if (e.target.id === 'pb-artist') {
      M.pbState.artist = e.target.value;
      M.drawPhotobooth();
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'pb-file') {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var img = new Image();
      img.onload = function () {
        M.pbState.img = img;
        M.pbState.dominantRgb = M.extractDominantColor(img);
        M.drawPhotobooth();
      };
      img.src = URL.createObjectURL(file);
    }

    if (e.target && e.target.id === 'mm-file') {
      var mFile = e.target.files && e.target.files[0];
      var statusEl = document.getElementById('mm-file-status');
      var prevWrap = document.getElementById('mm-prev-wrap');
      if(prevWrap.dataset.url)URL.revokeObjectURL(prevWrap.dataset.url);
      prevWrap.replaceChildren();
      var invalid=mFile&&(!mFile.size||mFile.size>10485760||!['image/png','image/jpeg','image/webp','image/gif','video/webm'].includes(mFile.type));
      if(invalid){e.target.value='';mFile=null}
      document.querySelector('[data-act="mm-upload"]').disabled=!mFile;
      document.querySelector('[data-act="mm-clear"]').hidden=!mFile;
      document.getElementById('note51').textContent=invalid?'File kosong, format salah atau lebih dari 10 MB.':mFile?'Pratinjau pribadi · tekan nama file untuk mengganti.':'Pilih media untuk mulai.';
      if (!mFile) {
        if (statusEl) {
          statusEl.textContent = '＋ Pilih media';
          statusEl.style.color = 'var(--gblue)';
        }
        if (prevWrap) prevWrap.style.display = 'none';
        return;
      }

      if (statusEl) {
        statusEl.innerHTML = '✅ File siap: <b>' + C.esc(mFile.name) + '</b> (' + Math.max(1, Math.round(mFile.size / 1024)) + ' KB)';
        statusEl.style.color = '#34C759';
      }
      if (prevWrap) {
        var objUrl = prevWrap.dataset.url = URL.createObjectURL(mFile);
        prevWrap.style.display = 'block';
        if (/\.webm$/i.test(mFile.name) || mFile.type === 'video/webm') {
          prevWrap.innerHTML = '<video src="' + objUrl + '" controls muted playsinline style="max-height:180px;border-radius:12px;border:1px solid rgba(255,255,255,.15)"></video>';
        } else {
          prevWrap.innerHTML = '<img src="' + objUrl + '" style="max-height:180px;border-radius:12px;border:1px solid rgba(255,255,255,.15)">';
        }
      }
    }
  });

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'ms-tab') {
      S.curTab.museum = t.getAttribute('data-tab');
      C.refresh();
    } else if (act === 'ms-pick-photo') {
      var f = document.getElementById('pb-file');
      if (f) f.click();
    } else if (act === 'ms-reset-photo') {
      M.pbState.img = null;
      M.pbState.dominantRgb = [29, 185, 84];
      M.pbState.filter = 'none';
      C.refresh();
    } else if (act === 'ms-style') {
      M.pbState.style = t.getAttribute('data-k') || 'spotify';
      C.refresh();
    } else if (act === 'ms-filter') {
      M.pbState.filter = t.getAttribute('data-f');
      C.refresh();
    } else if (act === 'ms-toggle-play') {
      M.pbState.playing = !M.pbState.playing;
      t.textContent = M.pbState.playing ? '⏸ Pause Icon' : '▶️ Play Icon';
      M.drawPhotobooth();
    } else if (act === 'ms-shuffle-bar') {
      M.pbState.progress = Math.round((0.15 + Math.random() * 0.72) * 100) / 100;
      M.drawPhotobooth();
    } else if (act === 'ms-export') {
      var cv = document.getElementById('pb-cv');
      if (!cv) return;
      var fileName = 'punkshit-cover-' + Date.now() + '.png';

      cv.toBlob(function (blob) {
        if (!blob) return;
        if (window.__pbBlobUrl) {
          try { URL.revokeObjectURL(window.__pbBlobUrl); } catch (e) {}
        }
        var blobUrl = URL.createObjectURL(blob);
        window.__pbBlobUrl = blobUrl;

        // Trigger auto-download via Blob URL (lebih kompatibel di Desktop/PC dibanding data: URL)
        try {
          var link = document.createElement('a');
          link.download = fileName;
          link.href = blobUrl;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } catch (err) {}

        var sheetHtml =
          '<div style="padding:16px;text-align:center">' +
            '<h3 style="margin:0 0 6px;font-size:16px;color:#fff">📸 Simpan Cover Photobooth</h3>' +
            '<p style="margin:0 0 12px;font-size:12.5px;color:#94a3b8;line-height:1.45">' +
              '<b>HP:</b> Tekan & tahan gambar lalu pilih <b>Simpan ke Foto</b>.<br>' +
              '<b>PC:</b> Klik kanan gambar → <b>Save image as...</b> atau klik tombol Unduh di bawah.' +
            '</p>' +
            '<img src="' + blobUrl + '" alt="Photobooth Cover" style="width:100%;max-width:270px;border-radius:14px;border:1px solid rgba(255,255,255,.15);box-shadow:0 12px 28px rgba(0,0,0,.5);-webkit-touch-callout:default;user-select:auto">' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px">' +
              '<a href="' + blobUrl + '" download="' + fileName + '" class="btn" style="margin-top:0;text-decoration:none;display:flex;align-items:center;justify-content:center">💾 Unduh PNG</a>' +
              '<button type="button" class="btn b2" style="margin-top:0" data-act="shut">Tutup</button>' +
            '</div>' +
          '</div>';

        if (C.openSheet) {
          C.openSheet(sheetHtml);
        } else {
          var sh = document.getElementById('sh');
          var scr = document.getElementById('scr');
          if (sh && scr) {
            sh.innerHTML = sheetHtml;
            sh.classList.add('on');
            scr.classList.add('on');
          }
        }
        C.notify('PUNKSHIT', 'Photobooth 📸', 'Cover siap disimpan! Klik kanan (PC) atau tekan lama (HP).');
      }, 'image/png');
    } else if (act === 'ms-post-board') {
      if (!M.pbState.img) {
        C.notify('PUNKSHIT', 'Pilih Foto Dulu', 'Pilih foto dulu sebelum kirim hasil Photobooth ke Board!');
        return;
      }
      if(!await window.ask49('Bagikan Photobooth?', 'Foto dikirim ke Grup dan Channel Info.','Bagikan')||!t.isConnected)return;
      var cvBoard = document.getElementById('pb-cv');
      if (!cvBoard) return;
      t.disabled = true;
      t.textContent = 'Mengirim...';
      try {
        var blob = await new Promise(function (resolve) { cvBoard.toBlob(resolve, 'image/png'); });
        var fd = new FormData();
        fd.append('meme', blob, 'photobooth-' + Date.now() + '.png');
        var tVal = (document.getElementById('pb-title').value || '').trim();
        var aVal = (document.getElementById('pb-artist').value || '').trim();
        var capLabel = tVal ? (tVal + (aVal ? ' — ' + aVal : '')) : ((S.user && S.user.name) || 'Warga Markas');
        fd.append('caption', '🎵 Photobooth: ' + capLabel);
        fd.append('target', 'both');
        const receipt=await API.upload('/api/meme', fd);
        C.notify('PUNKSHIT', 'Konfirmasi Telegram', 'Terkonfirmasi di '+(receipt.delivered||[]).join(' dan ')+'.'+(receipt.delivered?.length===2?'':' Tujuan lain belum terkonfirmasi.'));
      } catch (err) {
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      } finally {
        t.disabled = false;
        t.textContent = '🚀 Kirim ke Board & CH';
      }
    } else if (act === 'mm-pick') {
      var mf = document.getElementById('mm-file');
      if (mf) mf.click();
    } else if (act === 'mm-clear') {
      var file=document.getElementById('mm-file');
      file.value='';file.dispatchEvent(new Event('change',{bubbles:true}));
    } else if (act === 'mm-upload') {
      var mInp = document.getElementById('mm-file');
      var mFile = mInp && mInp.files && mInp.files[0];
      if (!mFile) {
        C.notify('PUNKSHIT', 'Pilih File Dulu', 'Pilih gambar, GIF, atau WebM dulu ya cuy sebelum unggah.');
        return;
      }
      t.disabled = true;
      var account=String(S.user?.id),cap=document.getElementById('mm-cap'),box=t.closest('.post51');
      const destination=document.getElementById('mm-target55').value;
      if(!Object.hasOwn(targets55,destination)){t.disabled=false;return}
      var lock=flag=>box.querySelectorAll('input,select,textarea,button').forEach(b=>b.disabled=flag);
      lock(true);
      if(!await window.ask49('Terbitkan ke Telegram?',mFile.name+' · '+(cap.value||'Tanpa keterangan')+' — Tujuan: '+targets55[destination].join(' dan ')+'.','Terbitkan')||!t.isConnected||account!==String(S.user?.id)){lock(false);return}
      t.textContent = 'Mengunggah…';
      try {
        var fd = new FormData();
        fd.append('meme', mFile);
        fd.append('caption', cap.value.trim());
        fd.append('target',destination);
        const receipt=await API.upload('/api/meme', fd);
        if(account!==String(S.user?.id))return;
        telegramReceipt55={owner:account,target:destination,delivered:(receipt.delivered||[]).filter(name=>targets55[destination].includes(name))};
        if(!t.isConnected)return;
        URL.revokeObjectURL(document.getElementById('mm-prev-wrap').dataset.url);
        mInp.value = '';
        C.refresh();
        const confirmed=telegramReceipt55.delivered;
        C.notify('PUNKSHIT', 'Konfirmasi Telegram', (confirmed.length?'Terkonfirmasi di '+confirmed.join(' dan ')+'.':'Belum ada tujuan terkonfirmasi.')+(confirmed.length===targets55[destination].length?'':' Cek tujuan lain sebelum mengulang.'));
      } catch (err) {
        t.disabled = false;
        if(!t.isConnected||account!==String(S.user?.id))return;
        lock(false);
        document.getElementById('note51').textContent='Cek Grup dan Channel sebelum mengulang agar kiriman tidak ganda.';
        t.textContent = 'Coba kirim lagi';
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      }
    }
  });
})();
