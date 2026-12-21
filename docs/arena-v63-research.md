# Arena V6.3 — pegangan gameplay

Arena tidak perlu lebih banyak menu dulu. Targetnya: pemain tahu tujuan sebelum menekan tombol, ngerti kenapa menang/kalah, dan bisa mencoba lagi tanpa risiko yang disembunyikan.

## Riset desain

| Rujukan | Yang dipelajari | Penerapannya di Arena |
|---|---|---|
| [Nintendo — Rhythm Heaven Groove](https://www.nintendo.com/us/store/products/rhythm-heaven-groove-switch/) | Sinyal harus datang sebelum aksi. Beat, aba-aba, dan hasil perlu terbaca sebagai tiga kejadian berbeda. | Reaction: kata dan perubahan visual menyampaikan giliran, jangan mengandalkan warna atau suara saja. Capit Tandem: pisahkan tanda “masuk jangkauan” dari hasil jepitan. |
| [Stardew Valley Wiki — Fishing](https://stardewvalleywiki.com/Fishing), [Training Rod](https://stardewvalleywiki.com/Training_Rod), [tautan resmi pengembang](https://www.stardewvalley.net/links/) | Posisi target, zona tangkap dan progres punya tugas berbeda. Latihan harus mengajari gerak yang sama dengan permainan, bukan mini-game lain. | Mancing V6.3 sekarang bisa dilatih di Tepi, Tengah maupun Palung, memakai pola lokasi yang sesuai, tanpa PSC dan tanpa kuota. |
| [Puzzmo — Flipart](https://www.puzzmo.com/game/flip-art) | Produk puzzle yang fokus pada satu tindakan berulang memberi referensi yang bagus untuk menjaga papan dan tujuan tetap terbaca. Ini inferensi desain, bukan klaim bahwa mekanik Flipart identik dengan Memory. | Memory: jangan hiasi kartu sampai simbol sulit dibedakan. Pertahankan pemisahan bantuan latihan dari pertandingan. |
| [Game Accessibility Guidelines — Basic](https://gameaccessibilityguidelines.com/basic/), [Intermediate](https://gameaccessibilityguidelines.com/intermediate/) dan [Xbox XAG 108](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/108) | Input tahan perlu alternatif. Pemain perlu mengenali setelan dan tingkat kesulitan sebelum berisiko kehilangan percobaan. | Pertahankan ketuk/tahan dan jeda Mancing. Arah berikutnya: ajari satu kontrol per langkah dan uji pilihan steady/normal tanpa mengubah ekonomi. |

## Perubahan nyata

- **Arena → Duo → Sesi Duo** menjadi daftar utama lintas Quick Duel, Mind Sync, dan Capit Tandem. Ajakan masuk, giliran, menunggu, dan hasil dikelompokkan; klik Tandem masuk ke ID sesi yang tepat. Tombol setiap game di hub tetap tersedia untuk mengundang. Pintasan lama tetap bisa menuju alatnya.
- Daftar Tandem dan daftar Quick Duel/Mind Sync dibaca terpisah. Jika salah satu gagal, yang sehat masih tampil dengan status “sebagian daftar belum termuat”. Data yang kembali setelah ganti akun tidak dirender.
- **Mancing → Latihan per lokasi** langsung membuka pola lokasi yang dipilih. Hanya jalur latihan; tidak ada perubahan skor atau reward pertandingan, PSC, atau kuota.

## Cek kualitas sebelum menganggap kena

1. Pemain baru bisa mengerti tujuan sebelum memainkan ronde pertama, tanpa penjelasan orang di luar game.
2. Coba Claw dari bidik sampai lepas, lalu sengaja gagal: alasannya jelas tanpa melihat skor. Untuk Tandem, dua perangkat melihat giliran yang konsisten dan bisa kembali ke sesi yang sama.
3. Coba Mancing tiga lokasi: input tahan dan ketuk berfungsi; latihan tidak mengurangi kuota. Jangan menilai sulit/enak hanya dari tes kode.
4. Memory dan Reaction: hasil menjelaskan apa yang benar-benar diuji; jangan jadikan error input atau tab terjeda sebagai rekor.
5. Pisahkan rekor, XP, PSC, dan hadiah dalam hasil. Tidak ada mode baru, reward baru, atau klaim tes Telegram asli dalam patch ini.
