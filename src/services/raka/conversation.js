import {
  classifyIntent,
  normalizeRaka
} from './personality.js';

import {createRakaContext} from './context.js';
import {chooseDialogue} from './dialogue.js';
import {lifeState} from './life.js';

const additional={
  coffee_choice:[
    'Kopi pilihan lu boleh juga. Gua lebih suka yang nggak terlalu manis.',
    'Nah, tinggal cari tempat duduk yang enak.',
    'Cocok buat nemenin ngobrol sore.'
  ],
  music_choice:[
    'Kalau musik lagi cocok sama suasana, duduk sebentar aja udah enak.',
    'Selera musik emang tergantung mood. Lu biasanya dengerin sambil ngapain?',
    'Coba titip satu lagu di Radio Gang.'
  ],
  tired:[
    'Hari yang panjang, ya. Lu masih ada kerjaan atau udah bisa istirahat?',
    'Kalau hari ini udah cukup, nggak perlu maksa diri buat terus produktif.',
    'Mau cerita soal yang bikin lu capek?'
  ],
  playful:[
    'Wkwk. Gua curiga ide lu berikutnya bakal lebih absurd.',
    'Nah kan, mulai lagi kelakuan anak markas.',
    'Gua dengerin. Tapi jangan ajak dompet gua ikut ribut.'
  ],
  welcome:[
    'Mampir juga akhirnya. Duduk dulu cuy.',
    'Yo, selamat datang. Ada yang mau lu obrolin?',
    'Gua lagi di sini. Santai aja.'
  ]
};

export function createConversation({
  clock=Date.now,
  random=Math.random
}={}){
  const context=createRakaContext({
    ttl:15*60000,
    limit:500,
    clock
  });

  function resolve(text,previous){
    const t=normalizeRaka(text);
    let intent=classifyIntent(text);

    if(/^(kopi susu|susu|item|hitam|kopi hitam|americano|latte)$/.test(t)&&
      ['coffee','coffee_choice'].includes(previous?.intent)){
      return 'coffee_choice';
    }

    if(/^(rock|pop|indie|rnb|r&b|jazz|metal|slow|santai)$/.test(t)&&
      ['music','music_choice'].includes(previous?.intent)){
      return 'music_choice';
    }

    if(/\b(capek banget|cape banget|hari berat|lelah banget)\b/.test(t)){
      return 'tired';
    }

    if(/^(wkwk+|haha+|ngakak|kocak)$/.test(t)){
      return 'playful';
    }

    if(intent==='followup'){
      const reusable=[
        'jokes','bored','coffee',
        'music','food','game','playful'
      ];

      intent=reusable.includes(previous?.intent)
        ?previous.intent:'greeting';
    }

    return intent;
  }

  function chooseExtra(intent,previous){
    const all=additional[intent].map(
      (text,i)=>({text,id:intent+':'+i})
    );

    const recent=new Set(previous?.recent||[]);

    const fresh=all.filter(x=>!recent.has(x.id));

    const pool=fresh.length?fresh:all.filter(
      x=>x.id!==previous?.recent?.at(-1)
    );

    const choices=pool.length?pool:all;

    return choices[Math.floor(random()*choices.length)]
      ||all[0];
  }

  function answer(scope,uid,text,account={}){
    const previous=context.get(scope,uid);
    const intent=resolve(text,previous);

    let result;

    if(intent==='activity'||intent==='time'){
      const life=lifeState(clock());

      result={
        id:'life:'+life.scene,
        text:'Lagi '+life.routine.toLowerCase()+
          ' di '+life.place.toLowerCase()+'. '+life.dialogue
      };

    }else if(intent==='wallet'){
      result={
        id:'wallet',
        text:'Saldo PSC lu sekarang '+Number(account.psc||0)+' PSC.'
      };

    }else if(intent==='attendance'){
      result={
        id:'attendance',
        text:'Streak absen lu sekarang '+Number(account.streak||0)+' hari.'
      };

    }else if(intent==='agenda'){
      result={
        id:'agenda',
        text:'Kalau belum ada rencana, coba mampir ke Arena atau ajak teman bikin Photobooth.'
      };

    }else if(additional[intent]){
      result=chooseExtra(intent,previous);

    }else{
      result=chooseDialogue(intent,previous,random);
    }

    context.remember(scope,uid,intent,result.id);

    return {
      intent,
      text:result.text,
      createdAt:clock()
    };
  }

  return {
    answer,
    resolve,
    clear:context.clear
  };
}
