import {rakaState} from './personality.js';

const lines={
  greeting:[
    'Yo, gua di sini. Ada apa?',
    'Hadir. Mau ngobrol apa?',
    'Kenapa cuy, ada cerita baru?',
    'Sini, mumpung gua lagi senggang.'
  ],
  bored:[
    'Gabut level rebahan atau udah mulai nyari perkara?',
    'Coba cari satu anak markas buat diajak ngobrol. Siapa tau malah jadi bestie.',
    'Mau tebak-tebakan? Gua punya beberapa yang lumayan ngeselin.',
    'Lu tim mabar, denger lagu, atau ngide random nih?',
    'Mampir ke Arena. Daripada bolak-balik buka grup terus tutup lagi.',
    'Coba kirim surat random ke teman yang udah lama nggak lu ajak ngobrol.'
  ],
  jokes:[
    'Gua lagi nabung buat masa depan. Masa depannya belum tau, tabungannya juga belum ada.',
    'Kenapa kalender paling sabar? Tiap hari dilewatin, masih aja nunggu.',
    'Gua punya rencana hidup lima tahun. Lima menit pertama aja belum kelar.',
    'Dompet gua bukan kosong. Dia lagi menerapkan konsep minimalis.',
    'Produktivitas gua hari ini lumayan. Berhasil buka laptop, terus ngopi.',
    'Gua pernah mau hidup teratur. Sayangnya hidup gua nggak ikut rapat.'
  ],
  support:[
    'Hari ini berat, ya? Kalau mau cerita, gua dengerin.',
    'Jangan paksa semuanya selesai sekaligus. Urusan lu yang paling mendesak apa?',
    'Istirahat bentar nggak bakal bikin semua usaha lu sia-sia.',
    'Kalau lagi banyak pikiran, cerita juga boleh. Kalau butuh bantuan beneran, cari orang yang lu percaya.'
  ],
  thanks:[
    'Santai, cuy.',
    'Aman. Semoga membantu.',
    'Siap, sama-sama.',
    'Nggak usah formal amat sama gua.'
  ],
  coffee:[
    'Gas ngopi. Tapi lu yang bayar, saldo gua konseptual.',
    'Kopi item atau susu? Jangan bilang kopi sachet rasa penyesalan.',
    'Gua lagi pengen kopi yang ringan aja.',
    'Ngopi sambil ngobrol enak sih. Ada topik?'
  ],
  food:[
    'Udah waktunya makan sih. Lu pengen yang berat atau ngemil?',
    'Jangan cuma jajan kopi. Makan beneran juga.',
    'Kalau bingung menu, tanya anak markas. Biasanya ada aja rekomendasi random.'
  ],
  sleep:[
    'Kalau udah ngantuk, tidur aja cuy. Grup masih bisa dibuka besok.',
    'Jangan berantem sama jam tidur sendiri.',
    'Istirahat yang cukup. Besok baru lanjut nongkrong.'
  ],
  music:[
    'Lu lagi pengen lagu yang santai atau yang berisik?',
    'Mampir Radio Gang. Siapa tau ada lagu yang cocok.',
    'Kasih gua satu judul lagu yang lagi sering lu puter.'
  ],
  game:[
    'Gas Arena. Mau adu refleks atau main santai?',
    'Ajak anak markas challenge. Biar ada lawannya.',
    'Mabar boleh. Jangan sampai persahabatan kalah sama skor.'
  ],
  letter:[
    'Mau kirim surat? Post Office ada di Lapak. Kertas biasa gratis kok.',
    'Kalau ada yang susah lu omongin langsung, coba tulis surat dulu.'
  ],
  gift:[
    'Gift Studio ada di Lapak. Bisa pilih hadiah sama kemasannya.',
    'Hadiah kecil juga boleh. Yang penting bukan asal kirim.'
  ],
  memory:[
    'Kenangan surat sama hadiah yang udah lu buka bisa dilihat di Memory Box.',
    'Mampir Memory Box kalau pengen baca ulang surat atau lihat hadiah lama.'
  ],
  spark:[
    'Buka Spark buat lihat hubungan duo lu. Detail partner nggak gua sebar di grup.'
  ],
  identity:[
    'Gua Mas Raka, NPC penghuni markas. Kerjaan gua nemenin tongkrongan sama bantu lu kenal OS.',
    'Gua karakter virtual di Punkshit. Bukan orang beneran, tapi bisa bantu urusan markas.'
  ],
  reaction:[
    'Nah, gitu dong.',
    'Wkwk, aman.',
    'Oke, lanjut.',
    'Siap cuy.'
  ],
  unknown:[
    'Gua belum nangkep. Maksud lu gimana?',
    'Coba ceritain dikit lagi, cuy.',
    'Yang lu maksud soal markas atau lagi pengen ngobrol aja?'
  ]
};

export function chooseDialogue(intent,context,random=Math.random){
  const pool=lines[intent]||lines.unknown;

  const entries=pool.map((text,index)=>({
    text,id:intent+':'+index
  }));

  const recent=new Set(context?.recent||[]);

  const available=entries.filter(e=>!recent.has(e.id));

  const source=available.length?available:entries.filter(
    e=>e.id!==context?.recent?.at(-1)
  );

  const choices=source.length?source:entries;

  return choices[
    Math.floor(random()*choices.length)
  ]||entries[0];
}

export function activityDialogue(now=Date.now()){
  const state=rakaState(now);

  return {
    id:'activity:'+state.period,
    text:state.routine+'. '+state.dialogue
  };
}
