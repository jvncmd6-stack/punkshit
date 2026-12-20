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

  function renderMeme() {
    return (
      '<div class="grp" style="margin-bottom:14px">' +
        '<div class="rw"><div><b>🖼️ Meme & Galeri Board</b><small>Bagikan meme atau momen seru tongkrongan (Gambar, GIF, atau WebM). Otomatis dikirim ke Grup & Channel Info!</small></div></div>' +
      '</div>' +
      '<input type="file" id="mm-file" accept="image/png,image/jpeg,image/webp,image/gif,video/webm,.gif,.webm" hidden>' +
      '<div class="up-box" data-act="mm-pick" style="margin-bottom:12px">' +
        '<div id="mm-file-status" style="font-size:13px;font-weight:600;color:var(--gblue)">📁 Tap di Sini untuk Pilih File (Belum ada file)</div>' +
        '<small style="color:var(--mut);font-size:11px">Mendukung JPG, PNG, WEBP, GIF & WEBM (Maks. 10MB)</small>' +
      '</div>' +
      '<div id="mm-prev-wrap" style="display:none;margin-bottom:12px;text-align:center"></div>' +
      '<input id="mm-cap" maxlength="90" placeholder="Caption singkat (opsional)">' +
      '<button class="btn" data-act="mm-upload">UNGGAH KE GRUP & CHANNEL</button>'
    );
  }

  function renderRules(){
    const topics=[
      ['Ganti tampilan PunkID','Buka PunkID → Edit profil untuk mengganti bio dan sampul. Buka Lapak → Koleksiku untuk memilih bingkai. Centang Terpasang untuk mengecek benda aktif.','gue','PunkID'],
      ['Story foto dan video · Simpan arsip','Pilih + Story di Markas atau PunkID. Periksa penerima sebelum membagikan. Untuk foto atau video, pilih satu warga atau semua warga. Batas media 16 MB dan video 30 detik. Aktifkan arsip sebelum mengirim. Story hilang setelah 24 jam.','museum','Arsip di Museum'],
      ['Catat Chapter dan pilih Primary Spark','Buka Ruang pribadi di PunkID. Pilih Chapter untuk mencatat perubahan identitas IC atau Primary Spark untuk memilih partner aktif.','gue','PunkID'],
      ['Main Solo atau Duo','Pilih permainan di Arena. Untuk main berdua, buka Quick Duel atau Mind Sync. Keduanya bisa dimainkan tanpa Spark. Poin sesi berbeda dari XP Arena dan saldo PSC.','arena','Arena'],
      ['Belanja dan cek transaksi','Di Katalog, centang Tersedia dan pilih urutan harga. Buka barang lalu periksa stok, jumlah dan total PSC. Jika koneksi putus, cek riwayat Dompet sebelum mengulang pembelian.','kas','Dompet'],
      ['Pesan karya atau buka toko','Cari portofolio lewat Galeri warga. Susun brief dengan tenggat, biaya, revisi dan izin pakai. Menyalin brief tidak mengirim pesanan atau memotong PSC. Buka Toko saya untuk mengelola karya.','lapakwarga','Karya Warga'],
      ['Cek agenda dan ulang tahun','Ketuk tanggal bertitik untuk melihat ringkasan. Pilih kategori di Agenda Markas untuk membuka acara. Gunakan Ubah di bagian Ulang tahun untuk mengganti tanggal.','event','Kalender'],
      ['Kelola undangan Spark','Terima ajakan hanya jika setuju. Relasi aktif tidak mewajibkan aktivitas harian. Pilih partner untuk melihat jurnal bersama.','spark','Spark'],
      ['Atur surat dan hadiah','Periksa pengaturan penerimaan surat dan hadiah secara terpisah. Jika kiriman tidak masuk, cek izin penerimaan sebelum meminta pengiriman ulang.','kotak','Kotak'],
      ['Temukan Trace dan Chronicle','Di Museum, buka Trace untuk kenangan privat. Buka Chronicle untuk membaca edisi resmi komunitas. Arsip Story berada di bagian pribadi.','museum','Museum'],
      ['Titip Menfess','Pilih Tulis Menfess. Pengurus meninjau pesan sebelum tayang. Lihat Kiriman gua untuk mengikuti status. Surat pribadi tetap di Kotak.','menfess','Menfess'],
      ['Beri suara di Sidang','Pilih satu jawaban dan konfirmasi. Suara terkunci dan memberi 2 Cred. Lihat tab Selesai untuk hasil akhir.','sidang','Sidang'],
      ['Pahami tanda belum dibaca','Buka Kabar untuk melihat 50 pemberitahuan terbaru dalam 30 hari. Menandai kabar dibaca tidak membuka surat atau hadiah.','markas','Kabar'],
      ['Cari teman main','Gunakan Tongkrongan untuk memposting ajakan ke grup. Gunakan Warga untuk mencari profil tertentu.','tongkrongan','Tongkrongan'],
      ['Aturan komunitas',S.rulesHelp?.pasal||'Hormati privasi dan batas RP. Jangan bagikan informasi OOC tanpa izin.']
    ];
    const groups=[
      ['Identitas dan relasi',[0,1,2,7]],
      ['Pesan dan privasi',[8,10,12,9]],
      ['Komunitas dan acara',[13,6,11,14]],
      ['Arena dan belanja',[3,4,5]]
    ];
    const icons=['M12 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M4 21a8 7 0 0 1 16 0','M3 5h18v14H3z M3 6l9 7 9-7','M4 6h16v15H4z M4 11h16 M8 3v5 M16 3v5','M5 7h14l2 14H3z M9 10V6a3 3 0 0 1 6 0v4'];
    return '<section class="guide4 guide46"><header><small>PUSAT BANTUAN</small><h3>Mau cari apa?</h3></header><input type="search" data-guide4 placeholder="Cari topik, misalnya arsip Story" aria-label="Cari panduan">'+groups.map(([name,ids],i)=>
     '<div class="chapter46"><h3><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+name+'</h3><div>'+ids.map(j=>{
       const [title,body,id,label]=topics[j];
       return '<details><summary><span>'+C.esc(title)+'</span></summary><div><p>'+C.esc(body)+'</p>'+(id?'<button data-act="app" data-id="'+id+'">Buka '+C.esc(label)+' ↗</button>':'')+'</div></details>';
     }).join('')+'</div></div>').join('')+'<p hidden data-no4 class="note46">Topik belum ketemu. Coba nama fitur atau kata lain.</p></section>';

  }
  C.Views.museum = function(){
    return '<section class="vpanel museum4"><h3>Arsip pribadi</h3><button data-open-memory-box><b>Trace</b><small>Surat, hadiah, dan kenangan favorit.</small></button>'+
      '<button data-archive36><b>Arsip Story</b><small>Story yang lu pilih untuk disimpan.</small></button>'+
      '<button data-act="app" data-id="kapsul"><b>Kapsul waktu</b><small>Tulis untuk diri sendiri di masa depan.</small></button>'+
      '<h3>Untuk warga</h3><button data-w41="book"><b>Chronicle</b><small>Edisi resmi komunitas</small></button><button data-open-showcase><b>Galeri karya</b><small>Lihat karya yang dipublikasikan warga.</small></button>'+
      '<button data-act="app" data-id="meme"><b>Papan warga</b><small>Lihat kiriman publik komunitas.</small></button></section>';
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
      if (!mFile) {
        if (statusEl) {
          statusEl.textContent = '📁 Tap di Sini untuk Pilih File (Belum ada file)';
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
        var objUrl = URL.createObjectURL(mFile);
        prevWrap.style.display = 'block';
        if (/\.webm$/i.test(mFile.name) || mFile.type === 'video/webm') {
          prevWrap.innerHTML = '<video src="' + objUrl + '" autoplay loop muted playsinline style="max-height:180px;border-radius:12px;border:1px solid rgba(255,255,255,.15)"></video>';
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
        await API.upload('/api/meme', fd);
        C.notify('PUNKSHIT', '→ Grup & CH Info 📸', 'Mantap! Hasil Photobooth lo udah dikirim ke Grup & Channel Info!');
      } catch (err) {
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      } finally {
        t.disabled = false;
        t.textContent = '🚀 Kirim ke Board & CH';
      }
    } else if (act === 'mm-pick') {
      var mf = document.getElementById('mm-file');
      if (mf) mf.click();
    } else if (act === 'mm-upload') {
      var mInp = document.getElementById('mm-file');
      var mFile = mInp && mInp.files && mInp.files[0];
      if (!mFile) {
        C.notify('PUNKSHIT', 'Pilih File Dulu', 'Pilih gambar, GIF, atau WebM dulu ya cuy sebelum unggah.');
        return;
      }
      t.disabled = true;
      t.textContent = 'Mengunggah...';
      try {
        var fd = new FormData();
        fd.append('meme', mFile);
        fd.append('caption', (document.getElementById('mm-cap').value || '').trim());
        fd.append('target', 'both');
        await API.upload('/api/meme', fd);
        mInp.value = '';
        C.refresh();
        C.notify('PUNKSHIT', '→ Grup & CH Info 🖼️', 'Mantap! Karya lo udah meluncur ke Grup & Channel Info!');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'UNGGAH KE GRUP & CHANNEL';
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      }
    }
  });
})();
