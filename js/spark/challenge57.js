// Spark is an optional shared prompt, never a scoring or reward mechanism.
const details=[
 ['Masing-masing tulis satu kesan dalam satu kalimat.','Setelah terbuka, bandingkan tanpa menebak atau menilai siapa yang benar.','Pilih satu hal yang ternyata berubah.'],
 ['Pilih satu lagu; tulis satu alasan tanpa harus share link.','Bertukar judul setelah jawaban terbuka.','Kalau sama-sama mau, pilih satu buat playlist duo.'],
 ['Pilih satu kejadian lucu yang aman untuk diceritakan.','Saling balas dengan sudut pandang masing-masing.','Kasih judul untuk kejadian itu.'],
 ['Tentukan peran karakter lu.','Gabung dua karakter dalam satu premis pendek.','Pilih satu judul film versi kalian.'],
 ['Ringkas mood dengan tiga kata, tanpa detail yang belum nyaman dibagikan.','Setelah terbuka, tanya apa yang partner inginkan: didengar atau dikasih ide.','Balas dengan satu kalimat semangat.'],
 ['Kasih satu ide meme yang tidak merendahkan orang lain.','Pilih setup dan punchline berdua.','Simpan untuk kalian; unggah hanya kalau dua-duanya setuju.'],
 ['Pilih dua fakta ringan dan satu cerita palsu.','Bertukar jawaban dan tebak mana yang palsu.','Bongkar jawabannya; tidak wajib cerita hal pribadi.'],
 ['Pilih satu latar RP.','Partner menambah satu konflik ringan.','Gabungkan jadi tiga kalimat tanpa memaksa canon.'],
 ['Pilih tema dan momen yang boleh dibagikan.','Bikin satu kolase atau photobooth bila kalian mau.','Cek izin sebelum memasukkan foto orang lain.'],
 ['Bikin satu gelar lucu yang tidak merendahkan.','Tukarkan gelar setelah dua jawaban masuk.','Pilih satu kalimat alasan kenapa gelar itu cocok.'],
 ['Masing-masing ambil satu kenangan ringan.','Lihat bagian mana yang kalian sama-sama ingat.','Simpan di jurnal bila kedua orang mau.'],
 ['Masing-masing pilih satu lagu.','Baca alasan masing-masing setelah terbuka.','Pilih satu lagu penutup bareng.'],
 ['Pilih satu kebiasaan IC yang nyaman ditiru.','Main satu ronde pendek; berhenti kalau partner kurang nyaman.','Balik ke karakter sendiri dan bilang bagian terlucu.'],
 ['Tulis pendapat ringan, bukan isu sensitif.','Cari satu bagian yang kalian sepakati.','Beda jawaban tetap sah; tidak ada skor kecocokan.'],
 ['Tulis satu aktivitas ringan dan waktunya.','Bandingkan opsi setelah keduanya menjawab.','Sepakati satu kegiatan; tidak wajib dilakukan besok.']
];
const index=(i,n)=>((i%n)+n)%n;
export const activity57=(day,ideas)=>{
 const i=index(day,ideas.length),[title,question,suggested]=ideas[i];
 const task=i===0?'Setelah jawaban terbuka, saling ceritain kesan pertama secara privat.':suggested;
 return {prompt:[title,question,task],steps:details[index(day,details.length)]};
};
export function progress57(row){
 const revealed=Boolean(row.mine&&row.other);
 const mine=Boolean(row.done);
 const other=revealed&&Boolean(row.partnerDone||row.both);
 const count=Number(mine)+Number(other);
 return {
  mine,other,count,revealed,
  label:count===2?'Kalian selesai':mine?'Lu selesai':other?'Partner selesai':revealed?'Siap ditandai':'Tunggu dua jawaban',
  mineLabel:mine?'Selesai':revealed?'Belum selesai':row.mine?'Sudah jawab':'Belum jawab',
  partnerLabel:other?'Selesai':revealed?'Belum selesai':row.waiting?'Sudah jawab · masih tersegel':'Belum jawab',
  action:mine?'undo':'done',enabled:mine||revealed
 };
}
