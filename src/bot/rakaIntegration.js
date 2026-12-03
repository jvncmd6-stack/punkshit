
import { InlineKeyboard } from 'grammy';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { buildMiniAppUrl } from '../services/syncEngine.js';
import { resolveUserBadgeAndTitle } from '../config/punkTitles.js';

const cooldown = new Map();
const COOLDOWN_MS = 15000;

function enabled() {
  const row = db.prepare(
    'SELECT value FROM bot_settings WHERE key=?'
  ).get('raka_npc_enabled');

  return row?.value !== '0';
}

function allowed(ctx) {
  if (!ctx.from || ctx.from.is_bot) return false;

  if (ctx.chat?.type === 'private') return true;

  return Boolean(
    ENV.GROUP_ID &&
    ['group','supergroup'].includes(ctx.chat?.type) &&
    String(ctx.chat.id) === String(ENV.GROUP_ID)
  );
}

function reserve(ctx) {
  const now = Date.now();
  const key = String(ctx.chat.id)+':'+String(ctx.from.id);

  for (const [id,time] of cooldown) {
    if (now-time >= COOLDOWN_MS) {
      cooldown.delete(id);
    }
  }

  if (cooldown.has(key)) return false;
  if (cooldown.size >= 1000) return false;

  cooldown.set(key,now);
  return true;
}

function clean(value,max=100) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g,' ')
    .trim()
    .slice(0,max);
}

function fmt(value) {
  const n = Number(value);
  return Number.isFinite(n)
    ? n.toLocaleString('id-ID')
    : 'Tidak tersedia';
}

function getUser(ctx) {
  return db.prepare(
    'SELECT * FROM users WHERE id=?'
  ).get(String(ctx.from.id));
}

function keyboard(page,label) {
  const kb = new InlineKeyboard();
  const url = buildMiniAppUrl(page);

  if (url) kb.url(label,url);

  return kb;
}

async function requirePrivate(ctx) {
  if (ctx.chat.type === 'private') return true;

  await ctx.reply(
    'Data akun lu cuma gua kasih lewat chat pribadi ya cuy.'
  );

  return false;
}

async function missingUser(ctx) {
  return ctx.reply(
    'PunkID lu belum ditemukan. Coba daftar melalui /start.'
  );
}

function register(bot,command,handler) {
  bot.command(command,async ctx=>{
    if (!allowed(ctx)) return;

    try {
      if (!enabled() || !reserve(ctx)) return;

      await handler(ctx);
    } catch (err) {
      console.error('[Raka Integration]',command,err.name);

      await ctx.reply(
        'Data OS lagi nggak bisa gua akses. Coba lagi nanti.'
      ).catch(()=>{});
    }
  });
}

export function registerRakaIntegration(bot) {

  register(bot,'rakaid',async ctx=>{
    if (!await requirePrivate(ctx)) return;

    const user = getUser(ctx);

    if (!user) return missingUser(ctx);

    const title = resolveUserBadgeAndTitle(user);

    await ctx.reply(
      'PUNKID / MAS RAKA\n\n'+
      'Nama: '+clean(user.name)+'\n'+
      'Nomor PunkID: '+clean(user.member_no || '-')+'\n'+
      'Gelar: '+clean(title?.display || '-')+'\n'+
      'Street Cred: '+fmt(user.cred)+'\n'+
      'Streak absen: '+fmt(user.streak)+' hari\n\n'+
      'Identitas lu aman di markas.',
      {
        reply_markup:keyboard('warga','Buka PunkID')
      }
    );
  });

  register(bot,'rakadompet',async ctx=>{
    if (!await requirePrivate(ctx)) return;

    const user = getUser(ctx);

    if (!user) return missingUser(ctx);

    await ctx.reply(
      'DOMPET PUNKSHIT\n\n'+
      'Saldo: '+fmt(user.psc)+' PSC\n'+
      'Reputasi: '+fmt(user.cred)+' Cred\n\n'+
      'Itu saldo lu yang tercatat sekarang.'
    );
  });

  register(bot,'rakaspark',async ctx=>{
    if (!await requirePrivate(ctx)) return;

    const user = getUser(ctx);

    if (!user) return missingUser(ctx);

    const username = String(
      ctx.from.username || ''
    ).toLowerCase();

    if (!username) {
      return ctx.reply(
        'Pasang username Telegram dulu buat cek Spark.'
      );
    }

    // Cocokkan identitas Telegram dengan akun PunkID.
    if (
      String(user.username || '').toLowerCase()
      !== username
    ) {
      return ctx.reply(
        'Username PunkID lu belum sinkron. Buka OS dulu.'
      );
    }

    const matches = db.prepare(`
      SELECT id FROM users
      WHERE LOWER(username)=?
    `).all(username);

    if (
      matches.length !== 1 ||
      String(matches[0].id) !== String(ctx.from.id)
    ) {
      return ctx.reply(
        'Identitas Spark belum bisa diverifikasi.'
      );
    }

    // Pair lama menggunakan username, bukan ID permanen.
    // Hindari membocorkan nama partner atau detail pair
    // sebelum kepemilikan pair benar-benar terverifikasi.

    await ctx.reply(
      'SPARK BUDDIES\n\n'+
      'Buka Spark buat cek partner, streak api, pet, '+
      'dan aktivitas duo lu.\n\n'+
      'Detail hubungan tetap ada di halaman Spark.',
      {
        reply_markup:keyboard('spark','Buka Spark')
      }
    );
  });

  register(bot,'rakaradio',async ctx=>{
    const count = db.prepare(`
      SELECT COUNT(*) AS total
      FROM radio_queue
      WHERE status='waiting'
    `).get().total;

    const songs = db.prepare(`
      SELECT song
      FROM radio_queue
      WHERE status='waiting'
      ORDER BY id ASC
      LIMIT 5
    `).all();

    const list = songs.map((row,i)=>
      (i+1)+'. '+clean(row.song,80)
    ).join('\n');

    await ctx.reply(
      'RADIO GANG\n\n'+
      'Antrean: '+fmt(count)+' lagu.\n\n'+
      (list || 'Belum ada lagu. Isi playlist markas cuy.')+
      '\n\nNitip lagu lewat Radio Gang.',
      {
        reply_markup:keyboard('radio','Buka Radio Gang')
      }
    );
  });

  register(bot,'rakalapak',async ctx=>{
    await ctx.reply(
      'LAPAK PUNKSHIT\n\n'+
      'Lagi nyari border, gift, skin, atau karya anak markas?\n\n'+
      'Mampir ke Lapak lewat menu utama OS.'
    );
  });

  register(bot,'rakainfo',async ctx=>{
    await ctx.reply(
      'MAS RAKA / OS DIRECTORY\n\n'+
      '/rakaid — Identitas PunkID\n'+
      '/rakadompet — Saldo PSC & Cred\n'+
      '/rakaspark — Akses Spark Buddies\n'+
      '/rakaradio — Antrean lagu\n'+
      '/rakalapak — Informasi Lapak\n'+
      '/rakasocial — Aktivitas tongkrongan\n'+
      '/raka — Ngobrol sama gua\n\n'+
      'Informasi akun tersedia di chat pribadi.',
      {
        reply_markup:keyboard('home','Buka PUNKSHIT.OS')
      }
    );
  });
}
