
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';

const sessions = new Map();
const cooldowns = new Map();
const history = new Map();

const GAME_DURATION = 90000;
const SOCIAL_COOLDOWN = 60000;

const topics = [
  'Kalau hidup lu dijadiin film, genrenya apa?',
  'Sebut satu lagu yang menggambarkan lu sekarang.',
  'Kalau bisa tukeran profesi sehari, lu mau jadi apa?',
  'First impression lu tentang markas ini apa?',
  'Apa skill paling random yang lu punya?',
  'Kalau markas punya soundtrack, lagu apa yang cocok?',
  'Mending bisa baca pikiran atau teleportasi?',
  'Hal receh apa yang selalu bikin lu ketawa?',
  'Kalau bisa mengulang satu hari, lu pilih hari apa?',
  'Karakter fiksi mana yang paling mirip sama lu?',
  'Apa opini receh lu yang susah dibantah?',
  'Kalau semua member bikin band, lu pegang posisi apa?'
];

const challenges = [
  'Deskripsikan diri lu dalam tiga kata.',
  'Bikin pantun tentang markas.',
  'Rekomendasikan satu lagu tanpa menjelaskan alasannya.',
  'Bikin slogan hidup paling absurd.',
  'Ceritakan kejadian lucu dalam dua kalimat.',
  'Bikin judul film dari aktivitas lu hari ini.',
  'Deskripsikan mood lu pakai tiga emoji.',
  'Bikin satu tebak-tebakan original.',
  'Kasih apresiasi ke salah satu teman markas.',
  'Bikin nama band dari benda terdekat lu.'
];

const facts = [
  'Apa makanan yang nggak pernah bikin lu bosen?',
  'Lu lebih produktif pagi atau malam?',
  'Apa hobi yang pengen lu pelajari?',
  'Apa genre musik favorit lu?',
  'Lu tim spontan atau serba terencana?',
  'Apa benda favorit yang selalu lu bawa?',
  'Kalau liburan, pilih pantai atau gunung?',
  'Apa game yang paling berkesan buat lu?'
];

const riddles = [
  {
    q:'Apa yang punya banyak gigi tapi nggak bisa makan?',
    a:['sisir']
  },
  {
    q:'Apa yang punya leher tapi nggak punya kepala?',
    a:['botol']
  },
  {
    q:'Makin banyak diambil, makin besar. Apaan?',
    a:['lubang']
  },
  {
    q:'Apa yang punya jarum tapi nggak bisa menjahit?',
    a:['jam','jam dinding','jam tangan']
  },
  {
    q:'Apa yang selalu naik dan nggak pernah turun?',
    a:['umur','usia']
  },
  {
    q:'Apa yang punya halaman tapi bukan rumah?',
    a:['buku']
  },
  {
    q:'Apa yang basah ketika mengeringkan?',
    a:['handuk']
  },
  {
    q:'Apa yang punya mata tapi nggak bisa melihat?',
    a:['jarum','jarum jahit']
  },
  {
    q:'Apa yang bisa pecah tanpa disentuh?',
    a:['janji','keheningan']
  },
  {
    q:'Apa yang punya kunci tapi nggak punya pintu?',
    a:['piano','keyboard']
  }
];

const polls = [
  ['Agenda malam ini?',[
    'Mabar','Karaoke','Movie night','Nongkrong'
  ]],
  ['Mood markas hari ini?',[
    'On fire','Gabut','Santai','Mode ngilang'
  ]],
  ['Musik tongkrongan?',[
    'Rock','Pop','Indie','R&B'
  ]],
  ['Tim begadang atau tidur?',[
    'Begadang','Tidur tepat waktu','Tergantung situasi'
  ]],
  ['Konten berikutnya?',[
    'Photobooth','Challenge','Mini game','Moodboard'
  ]]
];

function allowed(ctx) {
  if (!ctx.from || ctx.from.is_bot) return false;

  if (!ENV.GROUP_ID ||
      String(ctx.chat?.id) !== String(ENV.GROUP_ID)) {
    return false;
  }

  if (!['group','supergroup'].includes(ctx.chat.type)) {
    return false;
  }

  const disabled = db.prepare(`
    SELECT value FROM bot_settings
    WHERE key='raka_npc_enabled'
  `).get();

  return disabled?.value !== '0';
}

function normalize(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu,'')
    .replace(/\s+/g,' ')
    .trim();
}

function reserve(ctx) {
  const id = String(ctx.chat.id);
  const now = Date.now();

  if (now-(cooldowns.get(id)||0)<SOCIAL_COOLDOWN) {
    return false;
  }

  cooldowns.set(id,now);
  return true;
}

function pick(list,key) {
  const previous = history.get(key);

  const options = list.filter(
    (_,i)=>i!==previous
  );

  const item = options[
    Math.floor(Math.random()*options.length)
  ] || list[0];

  history.set(key,list.indexOf(item));

  return item;
}

function clearSession(id,game) {
  if (sessions.get(id)!==game) return;

  clearTimeout(game.timer);
  sessions.delete(id);
}

async function finishExpired(bot,id,game) {
  if (sessions.get(id)!==game) return;

  clearSession(id,game);

  try {
    const disabled = db.prepare(`
      SELECT value FROM bot_settings
      WHERE key='raka_npc_enabled'
    `).get();

    if (disabled?.value === '0') return;

    await bot.api.sendMessage(
      id,
      'Waktu habis cuy. Jawabannya: '+game.answers[0]+
      '. Lain kali jangan kebanyakan mikir.'
    );
  } catch (err) {
    console.error('[Raka Social]',err.name);
  }
}

export function registerRakaSocial(bot) {
  bot.command('rakatopik',async ctx=>{
    if (!allowed(ctx)||!reserve(ctx)) return;

    await ctx.reply(
      'TOPIK TONGKRONGAN\n\n'+
      pick(topics,'topic')
    );
  });

  bot.command('rakaspin',async ctx=>{
    if (!allowed(ctx)||!reserve(ctx)) return;

    await ctx.reply(
      'CHALLENGE RANDOM\n\n'+
      pick(challenges,'challenge')+
      '\n\nIkut kalau mau, santai aja.'
    );
  });

  bot.command('rakafact',async ctx=>{
    if (!allowed(ctx)||!reserve(ctx)) return;

    await ctx.reply(
      'KENALAN DIKIT\n\n'+
      pick(facts,'fact')
    );
  });

  bot.command('rakavote',async ctx=>{
    if (!allowed(ctx)||!reserve(ctx)) return;

    const poll = pick(polls,'poll');

    await ctx.replyWithPoll(
      poll[0],poll[1],{
        is_anonymous:true,
        allows_multiple_answers:false,
        open_period:120
      }
    );
  });

  bot.command('rakatebak',async ctx=>{
    if (!allowed(ctx)) return;

    const id = String(ctx.chat.id);

    if (sessions.has(id)) return;
    if (!reserve(ctx)) return;

    const item = pick(riddles,'riddle');

    const game = {
      answers:item.a.map(normalize),
      attempted:new Set(),
      expires:Date.now()+GAME_DURATION,
      timer:null
    };

    sessions.set(id,game);

    game.timer = setTimeout(
      ()=>void finishExpired(bot,id,game),
      GAME_DURATION
    );

    game.timer.unref?.();

    try {
      await ctx.reply(
        'TEBAK-TEBAKAN MAS RAKA\n\n'+
        item.q+
        '\n\nWaktu: 90 detik.'+
        '\nJawab dengan /rakajawab jawaban lu.'+
        '\nSatu kesempatan per orang.'
      );
    } catch (err) {
      clearSession(id,game);
      throw err;
    }
  });

  bot.command('rakajawab',async ctx=>{
    if (!allowed(ctx)) return;

    const id = String(ctx.chat.id);
    const game = sessions.get(id);

    if (!game) return;

    if (Date.now()>=game.expires) {
      await finishExpired(bot,id,game);
      return;
    }

    const answer = normalize(ctx.match);

    if (!answer || answer.length>100) return;

    const uid = String(ctx.from.id);

    if (game.attempted.has(uid)) return;

    game.attempted.add(uid);

    if (!game.answers.includes(answer)) {
      await ctx.reply('Belum tepat cuy.');
      return;
    }

    clearSession(id,game);

    const name = String(
      ctx.from.first_name || 'Member'
    ).replace(/[\r\n]+/g,' ').slice(0,40);

    await ctx.reply(
      'JAWABAN BENAR!\n\n'+
      name+' berhasil nebak jawabannya: '+answer+
      '.\n\nOtak masih berfungsi dengan baik rupanya.'
    );
  });

  bot.command('rakasocial',async ctx=>{
    if (!allowed(ctx)||!reserve(ctx)) return;

    await ctx.reply(
      'MAS RAKA — SOCIAL CLUB\n\n'+
      '/rakatopik — Buka obrolan\n'+
      '/rakatebak — Tebak-tebakan\n'+
      '/rakajawab — Jawab permainan\n'+
      '/rakaspin — Challenge random\n'+
      '/rakavote — Polling tongkrongan\n'+
      '/rakafact — Kenalan lebih dekat'
    );
  });
}
