export function rakaState(timestamp=Date.now()){
  const date=new Date(timestamp+7*3600000);
  const hour=date.getUTCHours();

  if(hour>=5&&hour<10){
    return {
      period:'morning',
      routine:'Kopi pagi',
      mood:'Santai',
      dialogue:'Pagi cuy. Kopi dulu sebelum mulai ribut.'
    };
  }

  if(hour>=10&&hour<12){
    return {
      period:'late-morning',
      routine:'Di meja kerja',
      mood:'Fokus',
      dialogue:'Lagi beresin urusan markas. Lu gimana?'
    };
  }

  if(hour>=12&&hour<15){
    return {
      period:'afternoon',
      routine:'Istirahat siang',
      mood:'Santai',
      dialogue:'Udah makan belum? Jangan hidup dari notifikasi doang.'
    };
  }

  if(hour>=15&&hour<18){
    return {
      period:'evening',
      routine:'Keliling markas',
      mood:'Sociable',
      dialogue:'Sore begini enaknya nyari teman nongkrong.'
    };
  }

  if(hour>=18&&hour<23){
    return {
      period:'night',
      routine:'Jam nongkrong',
      mood:'Ramah',
      dialogue:'Markas masih rame. Ada cerita apa hari ini?'
    };
  }

  return {
    period:'late',
    routine:'Jam tenang',
    mood:'Kalem',
    dialogue:'Masih melek? Jangan lupa istirahat juga.'
  };
}

export function normalizeRaka(text){
  return String(text||'')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g,'')
    .replace(/mas[\s._-]*raka+/g,' ')
    .replace(/\b(mas|bang)\s+rak\b/g,' ')
    .replace(/[!?.,;:]+/g,' ')
    .replace(/\s+/g,' ')
    .trim();
}

export function classifyIntent(text){
  const t=normalizeRaka(text);

  const rules=[
    ['attendance',/\b(streak|absen|kehadiran)\b/],
    ['wallet',/\b(saldo|dompet|psc|duit gua|uang gua)\b/],
    ['thanks',/\b(makasih|makasi|thank you|thanks|terima kasih|tengkyu)\b/],
    ['support',/\b(capek|cape|lelah|sedih|semangat|stres|stress|pusing|galau|overthinking)\b/],
    ['jokes',/\b(jokes?|lawak|lucu|tebakan|ngakak|hibur|humor)\b/],
    ['agenda',/\b(agenda|event|acara|aktivitas|kegiatan|jadwal)\b/],
    ['bored',/\b(gabut|bosen|bosan|gabuttt+|sepi|ngapain|ngapaen)\b/],
    ['coffee',/\b(kopi|ngopi|coffee)\b/],
    ['letter',/\b(surat|post office|stationery)\b/],
    ['gift',/\b(gift|hadiah|kado)\b/],
    ['memory',/\b(memory box|kenangan)\b/],
    ['spark',/\b(spark|partner api)\b/],
    ['food',/\b(makan|lapar|laper|sarapan)\b/],
    ['sleep',/\b(tidur|ngantuk|begadang|bobo)\b/],
    ['music',/\b(lagu|musik|playlist|radio)\b/],
    ['game',/\b(game|mabar|arena|main bareng)\b/],
    ['identity',/\b(siapa lu|lu siapa|siapa kamu|umur lu|kerjaan lu)\b/],
    ['activity',/\b(lagi apa|sedang apa|lagi ngapain|apa kabar|gimana kabar)\b/],
    ['time',/\b(pagi|siang|sore|malam|morning|halo|hai|hello|yo)\b/]
  ];

  if(!t)return 'greeting';

  for(const [intent,re] of rules){
    if(re.test(t))return intent;
  }

  if(/^(lagi|lanjut|terus|yang lain|lainnya|satu lagi|mau|boleh|gas|ayok|ayo)$/.test(t)){
    return 'followup';
  }

  if(/^(iya|iyah|yoi|wkwk+|haha+|anjay|anjir|oke|ok|sip|mantap)$/.test(t)){
    return 'reaction';
  }

  return 'unknown';
}
