import {rakaState} from './personality.js';

const periods=[
  {
    from:0,to:5,
    place:'Kamar pribadi',
    activity:'Istirahat',
    mood:'Tenang',
    scene:'night',
    line:'Jam tenang. Kalau ada yang mau lu ceritain, sini.'
  },
  {
    from:5,to:7,
    place:'Dapur markas',
    activity:'Bikin kopi',
    mood:'Santai',
    scene:'coffee',
    line:'Baru mulai hari. Kopi belum habis, dunia udah ribut.'
  },
  {
    from:7,to:10,
    place:'Ruang kerja',
    activity:'Merapikan catatan',
    mood:'Fokus',
    scene:'desk',
    line:'Lagi beresin catatan markas. Lu udah mulai aktivitas?'
  },
  {
    from:10,to:12,
    place:'Teras markas',
    activity:'Cari udara segar',
    mood:'Ramah',
    scene:'window',
    line:'Lagi duduk bentar. Ada cerita apa?'
  },
  {
    from:12,to:14,
    place:'Ruang makan',
    activity:'Istirahat siang',
    mood:'Santai',
    scene:'coffee',
    line:'Udah makan belum? Jangan hidup dari notifikasi doang.'
  },
  {
    from:14,to:17,
    place:'Ruang kerja',
    activity:'Mengurus markas',
    mood:'Produktif',
    scene:'desk',
    line:'Ada beberapa urusan markas. Tapi ngobrol masih bisa.'
  },
  {
    from:17,to:19,
    place:'Teras markas',
    activity:'Menikmati sore',
    mood:'Kalem',
    scene:'window',
    line:'Sore begini enaknya duduk sambil denger lagu.'
  },
  {
    from:19,to:23,
    place:'Ruang santai',
    activity:'Nongkrong',
    mood:'Ramah',
    scene:'lounge',
    line:'Jam nongkrong. Mau ngobrol, bercanda, atau cerita?'
  },
  {
    from:23,to:24,
    place:'Kamar pribadi',
    activity:'Bersiap istirahat',
    mood:'Tenang',
    scene:'night',
    line:'Hari ini gimana? Masih ada yang belum sempat lu ceritain?'
  }
];

export const RAKA_PROFILE={
  name:'Mas Raka',
  role:'Penghuni virtual Punkshit',
  personality:[
    'Santai',
    'Humoris',
    'Perhatian',
    'Tidak menggurui'
  ],
  likes:['Kopi','Musik','Obrolan random'],
  description:
    'Karakter virtual yang menjaga suasana markas dan menemani member.'
};

export function lifeState(timestamp=Date.now()){
  const date=new Date(timestamp+7*3600000);
  const hour=date.getUTCHours();

  const current=periods.find(
    p=>hour>=p.from&&hour<p.to
  )||periods[0];

  const next=new Date(date);

  next.setUTCHours(current.to,0,0,0);

  return {
    ...rakaState(timestamp),
    routine:current.activity,
    dialogue:current.line,
    place:current.place,
    mood:current.mood,
    scene:current.scene,
    nextChangeAt:next.getTime()-7*3600000
  };
}
