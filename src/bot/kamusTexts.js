import { ENV } from '../config/env.js';
import { escHtml } from '../services/syncEngine.js';

export const DEFAULT_GREET =
  'Wih, ada nyawa baru nyasar ke markas. Selamat datang, {mention}.\n\n' +
  'Cetak PunkID lo dulu biar sah jadi warga, terus baca Pasal & Help biar kaga salah tingkah di tongkrongan. Warga ke-{count} resmi tercatat.';

export const DEFAULT_BYE =
  'Yah, {name} ({username}) cabut dari markas.\n\n' +
  'Yaudah deh, akses PunkID resmi ditutup & dihapus. Sisa warga di tongkrongan sekarang {count} orang.';

export const DEFAULT_PASAL =
  '📜 <b>PASAL & ATURAN TONGKRONGAN</b>\n\n' +
  '<blockquote>' +
  '<b>01. ATURAN TONGKRONGAN</b>\n' +
  '1. Toxic dan bercanda bebas sewajarnya. Dilarang membawa SARA, menghina personal, atau melewati batas.\n' +
  '2. Dilarang keras membuat CDC (Circle Dalam Circle), kubu-kubuan, atau memecah solidaritas grup.\n' +
  '3. Dilarang pilih-pilih teman, sengaja mengabaikan, atau mengucilkan sesama member.\n' +
  '4. Wajib saling menghargai. Bercanda boleh, tapi tetap tahu batas dan jangan gampang memancing konflik.' +
  '</blockquote>\n\n' +
  '<blockquote>' +
  '<b>02. AKTIVITAS & KETERTIBAN</b>\n' +
  '1. Dilarang numnam atau pasif total. Member tidak aktif akan dikeluarkan melalui cleaning berkala.\n' +
  '2. Member yang ingin keluar wajib izin atau pamit kepada pengurus terlebih dahulu.\n' +
  '3. Seluruh member wajib subscribe channel resmi dan aktif menggunakan bot PUNKSHIT.OS.\n' +
  '4. Dilarang membuat drama, menyebarkan konflik, atau mengganggu kenyamanan tongkrongan.\n' +
  '5. Setiap pelanggaran akan dikenakan teguran, peringatan, hingga dikeluarkan dari grup sesuai tingkat pelanggaran.' +
  '</blockquote>';

export const DEFAULT_HELP = 'Buka Markas lewat /start. Pilih /tutor untuk panduan atau /spark untuk melihat ajakan.';

export function renderTutorMiniAppText(page = 'overview') {
  const pages = [
    'Pilih panduan Markas, Lapak, Spark, atau Arena.',
    'Markas · Buka PunkID untuk mengatur profil. Cek surat dan hadiah di Kotak.',
    'Lapak Rongsok · Cek saldo PSC dan stok sebelum membeli. Lihat barang milikmu di Koleksiku.',
    'Spark · Ajak partner lewat username. Jurnal dibuka setelah kalian berdua setuju.',
    'Arena · Pilih memancing atau kartu memori. Main kapan pun kamu mau.'
  ];
  return pages[Number(page)] || pages[0];
}

export function renderKamusText() {
  return (
    '📖 <b>KAMUS COMMAND WARGA — MAS RAKA</b>\n\n' +
    '<blockquote>' +
    '<b>1. Menu Utama & Panduan:</b>\n' +
    '• <code>/start</code> — Buka menu utama markas\n' +
    '• <code>/tutor</code> — Panduan lengkap semua fitur Mini App\n' +
    '• <code>/pasal</code> — Baca pasal & aturan tongkrongan\n' +
    '• <code>/help</code> — Pusat bantuan warga\n' +
    '• <code>/myid</code> — Cek Telegram ID akun kamu' +
    '</blockquote>\n\n' +
    '<blockquote>' +
    '<b>2. Lapak, Spark Buddies & Dompet:</b>\n' +
    '• <code>/item nama_item</code> — Pamer item Lapak Rongsok / Lapak Warga di grup\n' +
    '• <code>/spark</code> — Buka menu Spark Buddies\n' +
    '• <code>/cekpsc</code> — Cek saldo PSC & Street Cred' +
    '</blockquote>'
  );
}

export function renderAdminCmdText(warehouseId, greetMedia, byeMedia) {
  return (
    '⚙️ <b>COMMAND ADMIN — KEAMANAN, EKONOMI & SYSTEM</b>\n\n' +
    '<blockquote>' +
    `• Grup ID: <code>${escHtml(ENV.GROUP_ID || 'Kosong')}</code>\n` +
    `• Channel ID: <code>${escHtml(ENV.CHANNEL_ID || 'Kosong')}</code>\n` +
    `• Gudang Musik: <b>${warehouseId ? 'Terhubung' : 'Belum Diset'}</b>\n` +
    `• Media Greet: <b>${greetMedia ? greetMedia.split(':')[0].toUpperCase() : 'Kosong'}</b> | Bye: <b>${byeMedia ? byeMedia.split(':')[0].toUpperCase() : 'Kosong'}</b>` +
    '</blockquote>\n\n' +
    '<b>Keamanan & Penertiban Warga:</b>\n' +
    '• <code>/freeze @username alasan</code> — Bekukan akun warga bermasalah\n' +
    '• <code>/unfreeze @username</code> — Pulihkan akun warga\n' +
    '• <code>/delwarga @username</code> — Hapus permanen PunkID (Khusus Owner)\n\n' +
    '<b>Ekonomi PSC & Role (Wajib Izin Owner):</b>\n' +
    '• <code>/givepsc @username 500 alasan</code> — Ajukan/cairkan PSC (Admin masuk antrean izin Owner)\n' +
    '• <code>/cekpsc @username</code> — Cek saldo & role warga\n' +
    '• <code>/setrole @username admin</code> — Atur role (Khusus Owner)\n\n' +
    '<b>Kurasi Lapak:</b>\n' +
    '• <code>/list_collab</code> | <code>/acc_collab ID</code> | <code>/tolak_collab ID</code>\n' +
    '• <code>/restock ID stok</code> | <code>/hapus_lapak ID</code>\n' +
    '<b>Atur Sambutan Masuk (Greet) & Keluar (Bye):</b>\n' +
    '• <code>/setgreet teks baru</code> | <code>/setbye teks baru</code>\n' +
    '• <code>/setgreetmedia</code> | <code>/setbyemedia</code> (reply GIF/Stiker)\n' +
    '• <code>/delgreetmedia</code> | <code>/delbyemedia</code>\n' +
    '• <code>/setpasal teks</code> | <code>/sethelp teks</code>'
  );
}
