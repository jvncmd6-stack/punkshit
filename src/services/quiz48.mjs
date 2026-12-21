import {randomUUID,randomInt} from 'node:crypto'
const sets={
 rp:[
 ['Teman keluar karakter saat bicara. Istilahnya?','OOC','IC','AU','Out of character berarti bicara di luar peran.'],
 ['IC singkatan dari apa?','In Character','In Community','Inside Chat','Pemain berbicara sebagai karakter.'],
 ['Sebelum memakai foto OOC teman, lu perlu…','Izin untuk tujuan itu','Tag akun','Izin admin saja','Pemilik menentukan pemakaian fotonya.'],
 ['Apa arti AU dalam cerita?','Alternate Universe','Active User','Author Update','AU memindahkan tokoh ke latar alternatif.'],
 ['Lu mau tokoh lain ikut pergi. Kalimat yang memberi pilihan?','Mau ikut?','Lu langsung ikut.','Lu pasti setuju.','Biarkan lawan main menentukan tindakan tokohnya.'],
 ['Di mana kirim pesan buat satu warga?','Surat di Kotak','Menfess publik','Chronicle','Surat punya penerima tertentu.'],
 ['Mau baca edisi resmi markas. Buka apa?','Chronicle','Trace','Dompet','Chronicle menampung terbitan redaksi.'],
 ['Mau cek pergerakan PSC. Buka apa?','Dompet','Sidang','Kabar','Riwayat transaksi ada di Dompet.'],
 ['Apa kegunaan Sidang warga?','Memberi suara','Menjual ikan','Mengganti avatar','Sidang menampung pilihan warga.'],
 ['Apa fungsi Trace?','Arsip pribadi','Berita umum','Papan skor','Trace menampung arsip milik sendiri.'],
 ['Berapa lama Story biasa tampil?','24 jam','7 hari','12 jam','Masa tayang Story adalah satu hari.'],
 ['Karakter tahu rahasia hanya karena pemain membaca chat OOC. Disebut apa?','Metagaming','Flashback','Plot twist','Pengetahuan pemain dan karakter perlu dipisah.'],
 ['Di mana lu cari komisi ilustrasi warga?','Karya Warga','Kalender','Sidang','Galeri dan komisi ada di Karya Warga.'],
 ['Teman minta jeda adegan. Respons pertama?','Jeda dulu','Teruskan dialog','Paksa penutup','Sepakati kelanjutan setelah siap.'],
 ['Apa fungsi latar dalam cerita?','Memberi konteks waktu dan tempat','Menentukan username','Menghitung dialog','Latar membantu pemain membayangkan adegan.']
 ],
 stage:[
 ['BPM mengukur apa?','Tempo','Volume','Nada dasar','Beats per minute menghitung ketukan per menit.'],
 ['Berapa senar bas elektrik standar?','Empat','Dua','Delapan','Setelan umum bas empat senar adalah E A D G.'],
 ['Apa fungsi soundcheck?','Menguji suara','Mencetak tiket','Membuat logo','Kru memeriksa instrumen dan mikrofon.'],
 ['Apa arti DIY?','Do It Yourself','Dance In Youth','Drive It Yesterday','DIY mendorong pembuatan karya secara mandiri.'],
 ['Apa itu zine?','Publikasi kecil mandiri','Efek gitar','Ruang konser','Zine dapat memuat foto, tulisan dan kolase.'],
 ['Format mana mendukung transparansi?','PNG','JPEG','MP3','PNG mendukung kanal alfa.'],
 ['Apa itu setlist?','Urutan lagu','Daftar penonton','Nota sewa','Setlist memandu urutan penampilan.'],
 ['Alat penjaga tempo latihan?','Metronom','Amplifier','Kapo','Metronom menghasilkan ketukan teratur.'],
 ['Agar poster tetap tajam saat diperbesar, pakai logo…','Vektor','JPEG kecil','Tangkapan layar','Kurva vektor dapat digambar ulang pada ukuran baru.'],
 ['Apa fungsi tuner gitar?','Mengecek nada','Merekam video','Menambah gema','Tuner membantu menyetel senar.'],
 ['Apa fungsi pedal delay?','Mengulang bunyi tertunda','Mencetak lirik','Mematikan lampu','Delay menghasilkan salinan bunyi dengan jeda.'],
 ['Bagian drum yang biasa dimainkan dengan pedal pemukul?','Kick','Snare','Ride','Pemukul pedal menghantam membran bas drum.'],
 ['Apa itu encore?','Penampilan tambahan','Latihan awal','Pemeriksaan tiket','Musisi kembali setelah set utama.'],
 ['Bagian lagu yang biasanya memuat hook berulang?','Chorus','Intro','Outro','Chorus sering membawa inti lagu.'],
 ['Apa tugas penata cahaya?','Mengatur sorot panggung','Menyetem gitar','Mencetak tiket','Cahaya mengikuti suasana pertunjukan.']
 ]
}
const pick=a=>{
 const b=a.slice()
 for(let i=b.length-1;i>0;i--){const j=randomInt(i+1);[b[i],b[j]]=[b[j],b[i]]}
 return b
}
export function quiz48(db){
 db.exec('CREATE TABLE IF NOT EXISTS quiz48(owner TEXT PRIMARY KEY,state TEXT NOT NULL)')
 const read=db.prepare('SELECT state FROM quiz48 WHERE owner=?')
 const save=db.prepare('INSERT INTO quiz48 VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET state=excluded.state')
 return (user,b={})=>{
  const id=String(user),s=JSON.parse(read.get(id)?.state||'{"records":{}}')
  const active=()=>s.run&&s.n<10
  let feedback
  if(b.op==='start'){
   if(active()||!['mix','rp','stage'].includes(b.mode))return null
   const pool=k=>sets[k].map((_,i)=>[k,i])
   const src=b.mode==='mix'?[...pick(pool('rp')).slice(0,5),...pick(pool('stage')).slice(0,5)]:pool(b.mode)
   Object.assign(s,{mode:b.mode,run:randomUUID(),n:0,score:0,review:[],deck:pick(src).slice(0,10).map(([k,i])=>[k,i,pick([1,2,3])])})
  }else if(b.op==='answer'){
   if(!active()||b.run!==s.run||b.n!==s.n||![0,1,2].includes(b.choice))return null
   const [k,i,order]=s.deck[s.n++],q=sets[k][i],right=order[b.choice]===1
   if(right)s.score++
   feedback={right,question:q[0],choice:q[order[b.choice]],answer:q[1],why:q[4]}
   if(!Array.isArray(s.review))s.review=[]
   s.review.push({...feedback,n:s.n})
   if(!active()){
    const r=s.records[s.mode]??={best:0,games:0}
    r.games++;r.best=Math.max(s.score,r.best)
   }
  }else if(b.op!=='state')return null
  if(b.op!=='state')save.run(id,JSON.stringify(s))
  const {records,mode,n,score,run}=s
  const result={records,mode,n,score,feedback,review:Array.isArray(s.review)?s.review.slice(0,10):[]}
  if(active()){
   const [k,i,order]=s.deck[n],q=sets[k][i]
   Object.assign(result,{run,question:q[0],options:order.map(j=>q[j])})
  }
  return result
 }
}
