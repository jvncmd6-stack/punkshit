(function(){
  var TOURS = {
    home: {
      badge: 'PROLOG · PUNKSHIT.OS',
      npc: '🎙️ MAS RAKA',
      steps: [
        {
          selector: '.wd .w:first-child',
          title: '💰 Dompet PSC & Streak Harian',
          text: 'Di sini tempat pantau saldo PSC & streak harianmu. Kalau di-tap, kamu masuk ke Kas buat absen & klaim bonus.'
        },
        {
          selector: '.wd .w:last-child',
          title: '👀 Radar Warga Masih Hidup',
          text: 'Menampilkan warga yang baru aktif. Kamu bisa intip profil mereka atau kirim sapaan.'
        },
        {
          selector: '#grid',
          title: '📱 Semua Aplikasi Tongkrongan',
          text: 'Setiap ikon di sini punya fitur & misi berbeda. Tiap kamu masuk ke satu app pertama kali, gue bakal kasih briefing singkat fiturnya!'
        },
        {
          selector: '.srch',
          title: '🔍 Cari Warga & Fitur',
          text: 'Ketik @username warga atau nama fitur untuk lompat cepat tanpa scroll.'
        }
      ]
    },

    punkid: {
      badge: 'MISI 01 · PROFIL & PUNK ID',
      npc: '🪪 BIRO IDENTITAS',
      steps: [
        {
          selector: '#bd .card:first-child, #bd .grp:first-child',
          title: '🪪 Kartu Identitas Resmi',
          text: 'Ini kartu profilmu: menampilkan nomor warga, level, role, border avatar, dan pin koleksi yang kamu pasang.'
        },
        {
          selector: '#bd input, #bd textarea, #bd .rw',
          title: '✍️ Bio, Spotify & Tanggal Lahir',
          text: 'Isi bio dan tanggal lahirmu supaya otomatis muncul di Kalender Ultah tongkrongan dan dirayain warga!'
        },
        {
          selector: '#bd .btn, #bd .pill',
          title: '🎨 Custom Border & Skin',
          text: 'Kamu bisa ganti tampilan kartu & simpan perubahan profilmu lewat tombol aksi di sini.'
        }
      ]
    },

    markas: {
      badge: 'BRIEFING · MARKAS BESAR',
      npc: '🎙️ MAS RAKA',
      steps: [
        {
          selector: '#bd .card:first-child, #bd .grp:first-child',
          title: '📡 Papan Pengumuman & Feed',
          text: 'Semua kabar terbaru tongkrongan, pengumuman penting, dan aktivitas warga tercatat secara real-time di Markas.'
        },
        {
          selector: '#bd .tabs, #bd .btn',
          title: '📣 Sapa Warga & Interaksi',
          text: 'Gunakan fitur interaksi di bawah untuk menyapa warga atau ikut meramaikan papan markas.'
        }
      ]
    },

    kas: {
      badge: 'BRIEFING · KAS & DOMPET PSC',
      npc: '💰 BENDAHARA RAKA',
      steps: [
        {
          selector: '#bd .card:first-child, #bd .grp:first-child',
          title: '🏦 Saldo PSC & Multiplier Streak',
          text: 'Semua PSC dari absen, game, dan jualan masuk ke sini. Jaga streak harian biar bonus PSC makin besar.'
        },
        {
          selector: '#bd .btn',
          title: '🎁 Absen Harian & Transfer',
          text: 'Pencet tombol absen tiap hari sebelum reset jam 00.00 WIB, atau kirim PSC ke warga lain.'
        }
      ]
    },

    arena: {
      badge: 'BRIEFING · ARENA GABUT 2.0',
      npc: '🕹️ GAME MASTER',
      steps: [
        {
          selector: '.lg-hero',
          title: '⭐ Level, XP & Arcade Pass',
          text: 'Main game apa aja dapat XP. Tiap naik level, kamu buka hadiah gratis di Arcade Pass.'
        },
        {
          selector: '#bd .tabs',
          title: '🧭 4 Zona Utama Arena',
          text: '• Games: 7 mini-game berhadiah PSC\n• Quest: Misi harian berhadiah XP\n• Koleksi: Buku Fishdex 15 ikan langka\n• Rank: Papan skor top player'
        },
        {
          selector: '.lg-ticker',
          title: '⚖️ Fair Economy Harian',
          text: 'Limit hadiah PSC harian di-reset tiap hari. Pilih tingkat kesulitan Sulit & skor tinggi biar hadiah maksimal.'
        },
        {
          selector: '.game-grid .game-card:first-child',
          title: '🎣 Pilih Mini-Game Favorit',
          text: 'Tap kartu game mana aja untuk mulai main. Tiap game punya mekanik & hadiah unik!'
        }
      ]
    },

    lapak: {
      badge: 'BRIEFING · LAPAK RONGSOK',
      npc: '🛒 JURAGAN LAPAK',
      steps: [
        {
          selector: '#bd .card:first-child',
          title: '💎 Toko Resmi & Pengajuan Collab',
          text: 'Di sini tempat beli Border Avatar, Card Skin, dan Gift Pin. Kamu juga bisa ajukan karya desainmu lewat tombol + Collab.'
        },
        {
          selector: '#bd .tabs',
          title: '🎒 Katalog Resmi vs Lemari Gue',
          text: 'Gunakan tab ini untuk pindah antara etalase belanja dan lemari koleksi barang yang sudah kamu miliki.'
        }
      ]
    },

    lapakwarga: {
      badge: 'BRIEFING · LAPAK WARGA',
      npc: '🏪 PASAR BEBAS',
      steps: [
        {
          selector: '#bd .card:first-child, #bd .tabs',
          title: '🛍️ Jual Beli Antar Warga',
          text: 'Warga bisa buka lapak jual barang, stiker, GIF, atau jasa pakai PSC. Pembeli langsung diarahkan ke @username penjual via PM Bot!'
        },
        {
          selector: '#bd .btn, #bd .pill',
          title: '➕ Buka Lapak & Sundul Produk',
          text: 'Punya barang atau jasa? Pajang di etalase dan gunakan fitur Sundul biar produkmu naik ke paling atas.'
        }
      ]
    },

    warga: {
      badge: 'BRIEFING · DIREKTORI WARGA',
      npc: '👥 INTEL KAMPUNG',
      steps: [
        {
          selector: '#bd .tabs, #bd input',
          title: '🏆 Direktori & Leaderboard',
          text: 'Cari warga tertentu atau intip klasemen sultan PSC, level tertinggi, dan streak terpanjang.'
        },
        {
          selector: '#bd .grp, #bd .rw',
          title: '🪪 Intip Profil & Kirim Gift',
          text: 'Tap nama warga mana aja untuk melihat kartu PunkID lengkap, koleksi, dan kirim gift ke mereka.'
        }
      ]
    },

    kalender: {
      badge: 'BRIEFING · KALENDER & EVENT',
      npc: '📅 PENJAGA WAKTU',
      steps: [
        {
          selector: '#bd .card:first-child, #bd .grp:first-child',
          title: '🎂 Radar Ulang Tahun & Agenda',
          text: 'Menampilkan countdown ulang tahun warga dan jadwal event resmi PUNKSHIT.OS biar nggak ketinggalan.'
        }
      ]
    },

    museum: {
      badge: 'BRIEFING · MUSEUM ARSIP',
      npc: '🏛️ KURATOR ARSIP',
      steps: [
        {
          selector: '#bd .grp, #bd .card',
          title: '📜 Arsip Sejarah & Relik',
          text: 'Catatan momen ikonik, sejarah tongkrongan, dan arsip legendaris warga tersimpan abadi di sini.'
        }
      ]
    },

    spark: {
      badge: 'BRIEFING · SPARK BUDDIES',
      npc: '🔥 PENJAGA API',
      steps: [
        {
          selector: '#bd .card:first-child, #bd .grp:first-child',
          title: '🔥 Api Streak Berdua (+15% XP)',
          text: 'Pasangkan Spark Duo dengan satu partner. Kalau kalian aktif tiap hari, api menyala dan dapat bonus +15% XP di Arena!'
        },
        {
          selector: '#bd .btn, #bd .pill',
          title: '🛡️ Spark Shield & Misi Duo',
          text: 'Pasang Spark Shield saat lagi sibuk supaya streak nggak padam, dan selesaikan misi mingguan berdua.'
        }
      ]
    },

    dalang: {
      badge: 'BRIEFING · RUANG DALANG',
      npc: '🎛️ PANEL KONTROL',
      steps: [
        {
          selector: '#bd .grp:first-child, #bd .card:first-child',
          title: '⚙️ Kontrol Pengurus & Admin',
          text: 'Panel khusus pengurus untuk moderasi warga, atur event, dan kelola ekosistem PUNKSHIT.OS.'
        }
      ]
    }
  };


  window.PunkTourConfig=TOURS;
})();
