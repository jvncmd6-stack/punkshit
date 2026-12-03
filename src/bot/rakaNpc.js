import {
  recognizeMember,
  rememberInteraction,
  greeting,
  attendanceResponse
} from './rakaMember.js';

import { ENV } from '../config/env.js';
import { db } from '../database/db.js';

const USER_COOLDOWN = 25000;
const CHAT_COOLDOWN = 8000;

const cooldowns = new Map();
const chatCooldowns = new Map();
const lastReplies = new Map();

let registered = false;

const dialogues = {
  greeting: [
    'Yo, ada perlu apa cuy?',
    'Hadir. Tumben nyariin gua.',
    'Kenapa? Markas masih utuh kan?',
    'Gua di sini. Belum pensiun.',
    'Iya, bos. Ada perkara apa?',
    'Santai, gua lagi nongkrong.'
  ],

  morning: [
    'Pagi. Udah sarapan atau masih modal niat?',
    'Selamat pagi, penghuni markas.',
    'Kopi dulu. Dunia bisa nunggu sebentar.'
  ],

  afternoon: [
    'Siang cuy. Jangan lupa makan.',
    'Produktif boleh, istirahat juga boleh.',
    'Gimana hari ini? Masih terkendali?'
  ],

  night: [
    'Malam cuy. Ada cerita apa?',
    'Jam segini biasanya ide absurd mulai bermunculan.',
    'Markas masih buka. Silakan nongkrong.'
  ],

  late: [
    'Belum tidur? Besok jangan nyalahin alarm.',
    'Shift malam rupanya masih ramai.',
    'Istirahat juga bagian dari produktivitas.'
  ],

  bored: [
    'Coba lempar satu pertanyaan absurd ke grup.',
    'Ajak yang online main tebak-tebakan.',
    'Bikin photobooth bareng teman. Jangan cuma mantengin profil.',
    'Tukar rekomendasi lagu. Siapa tahu selera kalian nyambung.',
    'Bikin challenge kecil. Pemenangnya dapat kehormatan sementara.'
  ],

  coffee: [
    'Kopi dulu, keputusan hidup belakangan.',
    'Ngopi boleh. Jangan sampai dompet ikut diseduh.',
    'Gua tim kopi santai. Hidup udah cukup pahit.',
    'Satu kopi, seribu bahan obrolan.'
  ],

  jokes: [
    'Gua mau jadi orang sukses. Tapi orang suksesnya belum mau jadi gua.',
    'Dompet gua punya prinsip: jangan terlalu terikat sama uang.',
    'Kenapa kalender sering stres? Soalnya hari-harinya terhitung.',
    'Bakat gua multitasking. Bisa gabut sambil mikirin kerjaan.',
    'Gua bukan malas. Gua sedang menghemat potensi.'
  ],

  support: [
    'Pelan-pelan aja cuy. Kerjain yang bisa lu kerjain hari ini.',
    'Kalau capek, istirahat dulu. Markas nggak ke mana-mana.',
    'Nggak semua hal harus selesai sekarang.',
    'Kalau butuh teman ngobrol, coba ajak anak markas yang lu percaya.'
  ],

  thanks: [
    'Aman cuy.',
    'Santai. Sama-sama.',
    'Sip. Jangan sungkan.'
  ],

  unknown: [
    'Gua belum nangkep maksud lu. Coba panggil gua buat jokes, agenda, atau ide nongkrong.',
    'Waduh, pertanyaan itu belum masuk kamus gua.',
    'Gua NPC markas, bukan cenayang cuy.'
  ]
};

const dailyActivities = [
  'Weekend Recap — cerita momen paling berkesan minggu ini.',
  'Mystery Question — satu pertanyaan random buat semua.',
  'Music Exchange — saling tukar rekomendasi lagu.',
  'Photobooth Day — bikin foto bareng teman markas.',
  'Creative Challenge — edit profil atau bikin karya.',
  'Game Night — voting game buat dimainkan bareng.',
  'Late Night Talks — ngobrol santai tanpa topik berat.'
];

function nowWib() {
  return new Date(Date.now() + 7*3600000);
}

function mood() {
  const hour = nowWib().getUTCHours();

  if (hour < 5) return 'late';
  if (hour < 11) return 'morning';
  if (hour < 18) return 'afternoon';

  return 'night';
}

function clean(text) {
  return String(text || '')
    .normalize('NFKC')
    .trim()
    .toLowerCase();
}

function pick(key,chatId) {
  const list = dialogues[key] || dialogues.unknown;
  const mapKey = chatId+':'+key;
  const previous = lastReplies.get(mapKey);

  const choices = list.filter(v => v !== previous);

  const answer = choices[
    Math.floor(Math.random()*choices.length)
  ] || list[0];

  lastReplies.set(mapKey,answer);

  return answer;
}

export function classifyRaka(text) {
  const value = clean(text);

  if (/\b(streak absen gua|streak gua|absen gua|absen saya)\b/.test(value)) {
    return 'attendance';
  }

  if (/\b(makasih|terima kasih|thanks|thank you)\b/.test(value)) {
    return 'thanks';
  }

  if (/\b(capek|sedih|semangat|lelah|stres)\b/.test(value)) {
    return 'support';
  }

  if (/\b(jokes?|lawak|lucu|tebakan)\b/.test(value)) {
    return 'jokes';
  }

  if (/\b(agenda|kegiatan|event|aktivitas)\b/.test(value)) {
    return 'agenda';
  }

  if (/\b(gabut|bosan|bosen)\b/.test(value)) {
    return 'bored';
  }

  if (/\b(kopi|ngopi)\b/.test(value)) {
    return 'coffee';
  }

  if (/\b(pagi|siang|sore|malam|halo|hai)\b/.test(value)) {
    return 'time';
  }

  if (!value || /^(mas\s*raka|raka)[!?., ]*$/.test(value)) {
    return 'greeting';
  }

  return 'unknown';
}

function allowedChat(ctx) {
  if (!ctx.from || ctx.from.is_bot) return false;

  if (ctx.chat?.type === 'private') return true;

  return Boolean(
    ENV.GROUP_ID &&
    ['group','supergroup'].includes(ctx.chat?.type) &&
    String(ctx.chat.id) === String(ENV.GROUP_ID)
  );
}

function enabled() {
  const row = db.prepare(`
    SELECT value FROM bot_settings
    WHERE key='raka_npc_enabled'
  `).get();

  return !row || row.value !== '0';
}

function reserveCooldown(ctx) {
  const now = Date.now();

  const userKey =
    String(ctx.chat.id)+':'+String(ctx.from.id);

  const chatKey = String(ctx.chat.id);

  for (const [key,time] of cooldowns) {
    if (now-time >= USER_COOLDOWN) {
      cooldowns.delete(key);
    }
  }

  for (const [key,time] of chatCooldowns) {
    if (now-time >= CHAT_COOLDOWN) {
      chatCooldowns.delete(key);
    }
  }

  if (now-(cooldowns.get(userKey)||0) < USER_COOLDOWN) {
    return false;
  }

  if (now-(chatCooldowns.get(chatKey)||0) < CHAT_COOLDOWN) {
    return false;
  }

  cooldowns.set(userKey,now);
  chatCooldowns.set(chatKey,now);

  if (lastReplies.size > 1000) lastReplies.clear();

  return true;
}

async function respond(ctx,text) {
  if (!allowedChat(ctx) || !enabled()) return;
  if (!reserveCooldown(ctx)) return;


  const kind = classifyRaka(text);

  const member = recognizeMember(ctx.from);

  if (!member) return;

  const memory = rememberInteraction(
    member,ctx.chat.id
  );

  let answer;

  if (kind === 'attendance') {
    answer = ctx.chat.type === 'private'
      ? attendanceResponse(member)
      : 'Cek streak absen lewat chat pribadi gua ya cuy.';

  } else if (kind === 'greeting' || kind === 'time') {
    const choices = greeting(
      member,memory,nowWib().getUTCHours()
    );

    answer = choices[
      Math.floor(Math.random()*choices.length)
    ];

  } else if (kind === 'agenda') {
    answer = 'Ide nongkrong hari ini:\n\n'+
      dailyActivities[nowWib().getUTCDay()];

  } else {
    answer = pick(kind,String(ctx.chat.id));
  }

  await ctx.reply(answer,{
    reply_parameters:{
      message_id:ctx.message.message_id,
      allow_sending_without_reply:true
    }
  });
}

export function registerRakaNpc(bot) {
  if (registered) return;
  registered = true;

  bot.command('raka',async ctx => {
    if (!allowedChat(ctx) || !enabled()) return;
    if (!reserveCooldown(ctx)) return;

    await ctx.reply(
      'Mas Raka hadir.\n\n'+
      'Panggil gua kalau butuh teman nongkrong:\n'+
      '• Mas Raka gabut\n'+
      '• Mas Raka jokes\n'+
      '• Mas Raka agenda\n'+
      '• Mas Raka ngopi\n'+
      '• Mas Raka semangat\n'+
      '• Mas Raka streak absen gua (chat pribadi)'
    );
  });

  bot.on('message:text',async (ctx,next) => {
    const text = clean(ctx.message.text);

    if (!allowedChat(ctx) || text.startsWith('/')) {
      return next();
    }

    const addressed =
      /\bmas\s*raka\b/.test(text);

    const repliedToRaka =
      ctx.message.reply_to_message?.from?.id === ctx.me.id;

    if (!addressed && !repliedToRaka) {
      return next();
    }

    // Tidak menjalankan perintah admin atau transaksi.
    // NPC hanya memberikan respons percakapan.

    try {
      await respond(ctx,text);
    } catch (err) {
      console.error('[Raka NPC]',err.name);
    }

    return next();
  });
}
