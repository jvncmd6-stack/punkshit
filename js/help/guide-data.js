(function(){
  window.PunkGuideData={
    version:'2.0.1',

    welcome:[
      {
        title:'Find your place.',
        subtitle:'WELCOME TO PUNKSHIT',
        icon:'markas',
        text:'Di sini lu bisa nongkrong, kenalan, bikin karya dan punya kehidupan virtual sendiri.'
      },
      {
        title:'Make it yours.',
        subtitle:'YOUR IDENTITY',
        icon:'gue',
        text:'Atur PunkID, koleksi item, avatar dan ruangan sesuai karakter lu.'
      },
      {
        title:'Better together.',
        subtitle:'YOUR COMMUNITY',
        icon:'warga',
        text:'Temukan teman, mulai Spark, main bareng dan kirim hadiah ke orang yang lu suka.'
      }
    ],

    guides:[
      {
        id:'identity',
        app:'gue',
        title:'Bikin identitas lu',
        description:'Kenali profil, border dan personalisasi.',
        topics:[
          {
            title:'Mengatur profil',
            steps:[
              'Buka PunkID dari beranda.',
              'Gunakan menu edit profil untuk mengubah nama, foto atau bio.',
              'Simpan perubahan dan periksa hasil pada kartu profil.'
            ]
          },
          {
            title:'Mengatur border',
            steps:[
              'Pilih border yang sudah lu miliki.',
              'Pasang border melalui inventaris atau profil.',
              'Buka pengaturan posisi border.',
              'Sesuaikan ukuran dan posisi, lalu simpan.'
            ],
            tip:'Border yang tersimpan di server akan digunakan pada renderer profil yang kompatibel.'
          },
          {
            title:'Menampilkan gift',
            steps:[
              'Pilih gift dari koleksi lu.',
              'Gunakan fitur pin untuk menampilkannya pada profil.',
              'Atur posisi, ukuran dan rotasi melalui Profile Tuner.'
            ]
          }
        ]
      },
      {
        id:'attendance',
        app:'kas',
        title:'Absen dan dapat PSC',
        description:'Mulai aktivitas harian.',
        topics:[
          {
            title:'Absen harian',
            steps:[
              'Buka Kas dan periksa status absensi.',
              'Tekan tombol absen jika belum absen hari ini.',
              'Saldo dan streak diperbarui setelah absensi berhasil.'
            ],
            tip:'Pergantian hari mengikuti waktu WIB.'
          },
          {
            title:'Menggunakan PSC',
            steps:[
              'Periksa saldo yang tersedia.',
              'Gunakan PSC untuk membeli item atau mengirim hadiah.',
              'Pastikan nominal dan penerima sudah benar sebelum konfirmasi.'
            ]
          }
        ]
      },
      {
        id:'friends',
        app:'warga',
        title:'Kenalan sama member',
        description:'Cari teman dan lihat profil mereka.',
        topics:[
          {
            title:'Menemukan member',
            steps:[
              'Buka Warga dan gunakan pencarian nama atau username.',
              'Gunakan filter untuk menemukan member yang sedang online.',
              'Ketuk profil member untuk melihat informasi dan aksi sosial.'
            ],
            tip:'Online OS tidak sama dengan status online Telegram.'
          },
          {
            title:'Memulai interaksi',
            steps:[
              'Pilih member yang ingin lu ajak berinteraksi.',
              'Gunakan Sapa atau aksi lain yang tersedia.',
              'Hormati batasan dan respons member tersebut.'
            ]
          }
        ]
      },
      {
        id:'market',
        app:'lapakwarga',
        title:'Belanja atau buka toko',
        description:'Kenali marketplace member.',
        topics:[
          {
            title:'Gua mau belanja',
            steps:[
              'Buka Lapak Warga.',
              'Cari produk atau jelajahi toko member.',
              'Buka detail produk dan periksa harga, stok serta deskripsinya.',
              'Konfirmasi pembelian jika semuanya sesuai.'
            ],
            tip:'Produk kreator tidak selalu merupakan item yang dapat dipasang pada avatar.'
          },
          {
            title:'Gua mau buka toko',
            steps:[
              'Buka menu pengelolaan toko.',
              'Atur nama, deskripsi dan identitas toko.',
              'Tambahkan produk dengan foto, harga dan informasi yang jelas.',
              'Pantau pesanan melalui panel penjual.'
            ]
          }
        ]
      },
      {
        id:'collection',
        app:'lapak',
        title:'Koleksi item digital',
        description:'Border, tema, skin dan gift.',
        topics:[
          {
            title:'Membeli item',
            steps:[
              'Buka Lapak Rongsok.',
              'Pilih kategori item yang diinginkan.',
              'Periksa harga dan detail sebelum membeli.',
              'Buka koleksi untuk menggunakan item yang didukung.'
            ]
          },
          {
            title:'Mengirim hadiah',
            steps:[
              'Pilih gift yang ingin dikirim.',
              'Pilih penerima dan isi pesan jika tersedia.',
              'Periksa kembali hadiah, harga dan penerima.',
              'Konfirmasi pengiriman.'
            ]
          }
        ]
      },
      {
        id:'character',
        app:'gue',
        title:'Buat avatar dan ruangan',
        description:'Personal Studio dan My Room.',
        topics:[
          {
            title:'Membuat karakter virtual',
            steps:[
              'Buka Personal Studio melalui profil atau Markas.',
              'Pilih rambut, pakaian, sepatu dan aksesori.',
              'Periksa preview dan simpan karakter.'
            ],
            tip:'Avatar virtual tidak menggantikan foto profil RP lu.'
          },
          {
            title:'Mendekorasi ruangan',
            steps:[
              'Buka tab Room di Personal Studio.',
              'Aktifkan Build Mode.',
              'Tambahkan furniture dan atur posisinya.',
              'Gunakan undo atau hapus item bila diperlukan.',
              'Simpan hasil sebelum keluar.'
            ]
          }
        ]
      },
      {
        id:'spark',
        app:'spark',
        title:'Mulai perjalanan Spark',
        description:'Aktivitas dan hubungan duo.',
        topics:[
          {
            title:'Mengundang partner',
            steps:[
              'Buka Spark dan pilih fitur undangan partner.',
              'Kirim undangan kepada member yang lu pilih.',
              'Tunggu persetujuan sebelum memulai aktivitas duo.'
            ]
          },
          {
            title:'Menjaga Spark',
            steps:[
              'Berinteraksi dengan partner sesuai aturan aktivitas Spark.',
              'Periksa progress dan status streak di Spark.',
              'Gunakan fitur duo yang tersedia.'
            ],
            tip:'Jangan spam chat hanya untuk mengejar progress.'
          }
        ]
      },
      {
        id:'arena',
        app:'arena',
        title:'Main dan bersantai',
        description:'Mini-game dan leaderboard.',
        topics:[
          {
            title:'Mulai permainan',
            steps:[
              'Buka Arena dan pilih game.',
              'Baca aturan game sebelum mulai.',
              'Selesaikan permainan dan lihat hasilnya.'
            ],
            tip:'Reward mengikuti batas dan aturan masing-masing game.'
          }
        ]
      },
      {
        id:'community',
        app:'markas',
        title:'Ikut kehidupan komunitas',
        description:'Agenda, event dan pusat bantuan.',
        topics:[
          {
            title:'Mengikuti event',
            steps:[
              'Buka Markas dan cari Community Hub.',
              'Pilih event yang ingin diikuti.',
              'Periksa waktu, syarat dan cara berpartisipasi.'
            ]
          },
          {
            title:'Melaporkan masalah',
            steps:[
              'Buka Help & Feedback di Markas.',
              'Pilih jenis laporan dan jelaskan masalahnya.',
              'Kirim laporan lalu pantau tanggapan pengurus.'
            ],
            tip:'Jangan memasukkan password, token atau informasi sensitif.'
          }
        ]
      }
    ]
  };
})();
