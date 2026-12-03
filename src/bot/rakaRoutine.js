
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { isStrictOwner } from './adminEconomyCmds.js';

const INTERVAL = 30000;
const WINDOW_MINUTES = 5;

let timer = null;
let busy = false;

const modes = {
  off: [],
  low: ['morning','evening'],
  normal: ['morning','afternoon','evening'],
  active: ['morning','noon','afternoon','evening','night']
};

const schedule = [
  {key:'morning',minute:480},
  {key:'noon',minute:720},
  {key:'afternoon',minute:960},
  {key:'evening',minute:1200},
  {key:'night',minute:1350}
];

const messages = {
  morning: [
    'Pagi, penghuni markas. Absen yang udah bangun, bukan yang belum tidur.',
    'Morning cuy. Agenda hari ini apa? Selain bertahan hidup.',
    'Markas buka. Kopi siap, produktivitas menyusul.',
    'Selamat pagi. Semoga hari ini minim plot twist.',
    'Absen pagi dulu. Siapa yang alarmnya kalah sama kasur?'
  ],

  noon: [
    'Jam makan siang. Jangan cuma kasih makan ego.',
    'Udah makan belum? Sibuk boleh, tumbang jangan.',
    'Absen menu makan siang. Gua butuh referensi.',
    'Istirahat dulu cuy. Kerjaan nggak bakal cemburu.'
  ],

  afternoon: [
    'Pertanyaan random: kalau hidup lu punya soundtrack, judulnya apa?',
    'Coba deskripsikan hari ini pakai tiga kata.',
    'Kalau markas punya festival sendiri, acara utamanya apa?',
    'Sebut satu hal receh yang bikin mood lu membaik.',
    'Tukar rekomendasi lagu. Gua lagi kehabisan bahan playlist.'
  ],

  evening: [
    'Jam nongkrong. Tim mabar, tim karaoke, atau tim rebahan?',
    'Ada yang mau bikin photobooth bareng malam ini?',
    'Challenge malam ini: ceritain kejadian paling absurd hari ini.',
    'Satu pertanyaan buat semua. Hal apa yang pengen lu pelajari tahun ini?',
    'Markas malam dibuka. Bebas lempar topik obrolan.'
  ],

  night: [
    'Yang masih melek, hari ini gimana?',
    'Sebelum tidur, sebut satu hal baik yang terjadi hari ini.',
    'Late night talks. Lagu apa yang cocok buat suasana malam ini?',
    'Shift malam merapat. Tapi jangan lupa istirahat.',
    'Hari ini cukup sampai sini juga nggak apa-apa.'
  ]
};

function getSetting(key,fallback) {
  const row = db.prepare(
    'SELECT value FROM bot_settings WHERE key=?'
  ).get(key);

  return row?.value ?? fallback;
}

function setSetting(key,value) {
  db.prepare(`
    INSERT INTO bot_settings (key,value)
    VALUES (?,?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value
  `).run(key,String(value));
}

export function getRoutineMode() {
  const mode = getSetting('raka_routine_mode','low');

  return Object.hasOwn(modes,mode) ? mode : 'low';
}

export function getWibClock(timestamp=Date.now()) {
  const d = new Date(timestamp+7*3600000);

  return {
    date:d.toISOString().slice(0,10),
    minute:d.getUTCHours()*60+d.getUTCMinutes()
  };
}

export function findRoutineSlot(minute,mode) {
  const active = modes[mode] || [];

  return schedule.find(slot =>
    active.includes(slot.key) &&
    minute >= slot.minute &&
    minute < slot.minute+WINDOW_MINUTES
  ) || null;
}

function chooseMessage(key) {
  const list = messages[key];

  const previous = getSetting(
    'raka_last_message_'+key,''
  );

  const available = list.filter(v=>v!==previous);

  return available[
    Math.floor(Math.random()*available.length)
  ] || list[0];
}

function claimSlot(date,slot) {
  const key = 'raka_sent_'+slot.key;

  const result = db.prepare(`
    INSERT INTO bot_settings (key,value)
    VALUES (?,?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value
    WHERE bot_settings.value != excluded.value
  `).run(key,date);

  return result.changes === 1;
}

async function tick(bot) {
  if (busy || !ENV.GROUP_ID) return;

  busy = true;

  try {
    if (getSetting('raka_npc_enabled','1') === '0') {
      return;
    }

    const mode = getRoutineMode();

    if (mode === 'off') return;

    const clock = getWibClock();

    const slot = findRoutineSlot(
      clock.minute,mode
    );

    if (!slot) return;

    // Claim sebelum mengirim agar restart tidak
    // menyebabkan pesan yang sama dikirim ulang.

    if (!claimSlot(clock.date,slot)) return;

    const text = chooseMessage(slot.key);

    await bot.api.sendMessage(
      String(ENV.GROUP_ID),text
    );

    setSetting(
      'raka_last_message_'+slot.key,text
    );

    console.log(
      '[Raka Routine] Sent:',slot.key,clock.date
    );

  } catch (err) {
    console.error('[Raka Routine]',err.name);

  } finally {
    busy = false;
  }
}

export function registerRakaRoutine(bot) {
  bot.command('rakaroutine',async ctx => {
    if (!isStrictOwner(ctx.from?.id)) return;
    if (ctx.chat?.type !== 'private') return;

    const mode = String(ctx.match || '')
      .trim().toLowerCase();

    if (!mode) {
      return ctx.reply(
        'MAS RAKA — DAILY ROUTINE\n\n'+
        'Mode aktif: '+getRoutineMode()+'\n\n'+
        '/rakaroutine off — Nonaktif\n'+
        '/rakaroutine low — 2 pesan/hari\n'+
        '/rakaroutine normal — 3 pesan/hari\n'+
        '/rakaroutine active — 5 pesan/hari'
      );
    }

    if (!Object.hasOwn(modes,mode)) {
      return ctx.reply('Mode tidak valid.');
    }

    setSetting('raka_routine_mode',mode);

    await ctx.reply(
      'Rutinitas Mas Raka: '+mode+
      '\nMaksimal '+modes[mode].length+
      ' pesan otomatis per hari.'
    );
  });
}

export function startRakaRoutine(bot) {
  if (timer || !ENV.GROUP_ID) return;

  timer = setInterval(
    ()=>void tick(bot),INTERVAL
  );

  timer.unref?.();

  void tick(bot);

  console.log('[Raka Routine] Ready');
}

export function stopRakaRoutine() {
  if (timer) clearInterval(timer);
  timer = null;
}
