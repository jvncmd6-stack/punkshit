import {registerCommunityActivity} from '../services/activity/telegramActivity.js';
import fs from 'fs';
import { execSync } from 'child_process';
import { InlineKeyboard, InputFile } from 'grammy';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { escHtml, notifyPrivateUser, buildMiniAppUrl } from '../services/syncEngine.js';
import { resolveUserBadgeAndTitle, getSparkLevelName, getDuoBondTitle } from '../config/punkTitles.js';
import { registerLapakCommands } from './lapakCommands.js';
import { registerAdminEconomyCommands, isStrictOwner } from './adminEconomyCmds.js';
import {
  DEFAULT_GREET,
  DEFAULT_BYE,
  DEFAULT_PASAL,
  DEFAULT_HELP,
  getWarehouseId,
  getSetting,
  isBotAdmin,
  formatTemplate,
  buildGreetKeyboard,
  buildByeKeyboard,
  renderPrivateHomeText,
  buildPrivateMenuKeyboard,
  buildTutorKeyboard,
  renderTutorMiniAppText,
  renderKamusText,
  renderAdminCmdText,
  renderRadioQueueText,
  renderGreetInfoText
} from './menus.js';

const SPARK_MIN_GAP = Number(process.env.SPARK_MIN_GAP || 5);
const SPARK_MIN_MSG = Number(process.env.SPARK_MIN_MSG || 2);
const SPARK_GAP_COOLDOWN = Number(process.env.SPARK_GAP_COOLDOWN || 30);

function todayWib() {
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

export function registerBotHandlers(bot) {
  registerCommunityActivity(bot);
  registerLapakCommands(bot);
  registerAdminEconomyCommands(bot);


  // 2. Command Utama & Panduan Warga
  bot.command('start', async (ctx) => {
    if (ctx.chat.type === 'private') {
      await ctx.reply(renderPrivateHomeText(ctx.from.id), {
        parse_mode: 'HTML',
        reply_markup: buildPrivateMenuKeyboard(ctx.from.id)
      });
    } else {
      const kb = new InlineKeyboard();
      const appUrl = buildMiniAppUrl('home');
      if (appUrl) kb.url('🪪 Buka PUNKSHIT.OS', appUrl);
      await ctx.reply(
        '🪪 <b>PUNKSHIT.OS — MARKAS ONLINE</b>\nWih, nongol juga. Tap tombol di bawah buat buka Mini App:',
        { parse_mode: 'HTML', reply_markup: kb }
      );
    }
  });

  bot.command('tutor', async (ctx) => {
    const isPrivate = ctx.chat.type === 'private';
    await ctx.reply(renderTutorMiniAppText('overview'), {
      parse_mode: 'HTML',
      reply_markup: buildTutorKeyboard('overview', isPrivate)
    });
  });

  bot.command('kamus', async (ctx) => {
    const kb = new InlineKeyboard().text('📱 Tutor Mini App', 'pc_tutor_miniapp');
    if (isBotAdmin(ctx.from.id)) kb.text('⚙️ Command Admin', 'pc_admin_cmd');
    if (ctx.chat.type === 'private') kb.row().text('« Menu Utama', 'pc_home');
    await ctx.reply(renderKamusText(), { parse_mode: 'HTML', reply_markup: kb });
  });

  bot.command('myid', async (ctx) => {
    await ctx.reply(`🆔 Telegram ID kamu: <code>${ctx.from.id}</code>`, { parse_mode: 'HTML' });
  });

  bot.command('pasal', async (ctx) => {
    await ctx.reply(getSetting('pasal_text', DEFAULT_PASAL), { parse_mode: 'HTML' });
  });

  bot.command('help', async (ctx) => {
    await ctx.reply(getSetting('help_text', DEFAULT_HELP), { parse_mode: 'HTML' });
  });

  // Manual Full Backup (.tar.gz: Database + Uploads) — Khusus Owner
  bot.command('backup', async (ctx) => {
    if (!isStrictOwner(ctx.from.id)) return;

    const nowWib = new Date(Date.now() + 7 * 3600 * 1000);
    const stamp = nowWib.toISOString().replace(/[:T]/g, '-').slice(0, 16);
    const fileName = `punkshit_backup_${stamp}.tar.gz`;
    const tmpFile = `/tmp/${fileName}`;

    try {
      try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (_) {}
      execSync(`tar -czf "${tmpFile}" -C "${ENV.DATA_DIR}" .`);

      const stats = fs.statSync(tmpFile);
      const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);

      await ctx.replyWithDocument(new InputFile(tmpFile, fileName), {
        caption:
          `🛡️ <b>MANUAL FULL BACKUP PUNKSHIT.OS</b>\n` +
          `• Waktu: <code>${stamp} WIB</code>\n` +
          `• Ukuran: <code>${sizeMb} MB</code>\n` +
          `• Isi: <i>Database SQLite + seluruh aset upload</i>`,
        parse_mode: 'HTML'
      });
    } catch (err) {
      await ctx.reply(`❌ Gagal tarik backup penuh: <code>${escHtml(err.message)}</code>`, {
        parse_mode: 'HTML'
      });
    } finally {
      try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch (_) {}
    }
  });

  // 3. Spark Buddies, Cek Dompet PSC & Flexing Kartu
  bot.command('spark', async (ctx) => {
    const kb = new InlineKeyboard();
    const sparkUrl = buildMiniAppUrl('spark');
    if (sparkUrl) kb.url('🔥 Buka Spark Buddies', sparkUrl);
    await ctx.reply('🔥 <b>SPARK BUDDIES</b>\nAjak partner atau buka jurnal bareng.', { parse_mode: 'HTML', reply_markup: kb });
  });

  bot.command('cekpsc', async (ctx) => {
    const rawTarget = String(ctx.match || '').trim().replace(/^@/, '');
    const replyUser = ctx.message?.reply_to_message?.from;
    let targetUser = null;

    if (rawTarget) {
      targetUser = db.prepare('SELECT * FROM users WHERE id = ? OR LOWER(username) = LOWER(?)').get(rawTarget, rawTarget);
    } else if (replyUser && !replyUser.is_bot) {
      targetUser = db.prepare('SELECT * FROM users WHERE id = ?').get(String(replyUser.id));
    } else {
      targetUser = db.prepare('SELECT * FROM users WHERE id = ?').get(String(ctx.from.id));
    }

    if (!targetUser) return ctx.reply('Data warga belum ditemukan di PunkID.');

    const titleInfo = resolveUserBadgeAndTitle(targetUser);
    await ctx.reply(
      `💳 <b>DOMPET WARGA — ${escHtml(targetUser.name)}</b>\n` +
      `• ID Warga: <code>${escHtml(targetUser.member_no || targetUser.id)}</code>\n` +
      `• Gelar: <b>${escHtml(titleInfo.display)}</b>\n` +
      `• Role: <code>${escHtml((targetUser.role || 'member').toUpperCase())}</code>\n` +
      `• Saldo PSC: <b>${targetUser.psc || 0} PSC</b>\n` +
      `• Street Cred: <b>${targetUser.cred || 0}</b>`,
      { parse_mode: 'HTML' }
    );
  });

  bot.command('flex', async (ctx) => {
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(String(ctx.from.id));
    if (!u) return ctx.reply('Bikin PunkID dulu di Mini App sebelum flexing cuy!');

    const titleInfo = resolveUserBadgeAndTitle(u);
    const invCount = db.prepare('SELECT COUNT(*) AS c FROM inventory WHERE user_id = ?').get(u.id).c;
    const kb = new InlineKeyboard();
    const appUrl = buildMiniAppUrl('warga');
    if (appUrl) kb.url('🪪 Intip PunkID Lengkap', appUrl);

    await ctx.reply(
      `🪪 <b>FLEXING PUNKID — ${escHtml(u.name)}</b>\n` +
      `• Nomor Kartu: <code>${escHtml(u.member_no || 'PSK-0001')}</code>\n` +
      `• Gelar Aktif: <b>${escHtml(titleInfo.display)}</b>\n` +
      `• Status: <i>${escHtml(u.presence || '☕ Nongki Santai')}</i>\n` +
      `• Reputasi: <b>${u.cred || 0} Cred</b>\n` +
      `• Saldo & Gudang: <b>${u.psc || 0} PSC</b> · <b>${invCount} Item</b>`,
      { parse_mode: 'HTML', reply_markup: kb }
    );
  });

  // 5. Router Tombol Inline PC & Spark
  bot.on('callback_query:data', async (ctx, next) => {
    const data = ctx.callbackQuery.data;
    if (data.startsWith('psc_')) return next();

    const admin = isBotAdmin(ctx.from.id);
    const isPrivate = ctx.chat?.type === 'private';


    if (data === 'pc_home') {
      await ctx.editMessageText(renderPrivateHomeText(ctx.from.id), { parse_mode: 'HTML', reply_markup: buildPrivateMenuKeyboard(ctx.from.id) }).catch(() => {});
      return ctx.answerCallbackQuery();
    }
    if (data === 'pc_tutor_miniapp' || data.startsWith('pc_tutor_')) {
      const page = data === 'pc_tutor_miniapp' ? 'overview' : data.replace('pc_tutor_', '');
      await ctx.editMessageText(renderTutorMiniAppText(page), { parse_mode: 'HTML', reply_markup: buildTutorKeyboard(page, isPrivate) }).catch(() => {});
      return ctx.answerCallbackQuery();
    }
    if (data === 'pc_kamus') {
      const kb = new InlineKeyboard().text('📱 Tutor Mini App', 'pc_tutor_miniapp');
      if (admin) kb.text('⚙️ Command Admin', 'pc_admin_cmd');
      kb.row().text('« Menu Utama', 'pc_home');
      await ctx.editMessageText(renderKamusText(), { parse_mode: 'HTML', reply_markup: kb }).catch(() => {});
      return ctx.answerCallbackQuery();
    }
    if (data === 'pc_admin_cmd') {
      if (!admin) return ctx.answerCallbackQuery({ text: 'Khusus Owner/Admin!', show_alert: true });
      const kb = new InlineKeyboard().text('📝 Teks Greet & Bye', 'pc_greet_info').text('📖 Kamus Warga', 'pc_kamus').row().text('« Menu Utama', 'pc_home');
      await ctx.editMessageText(renderAdminCmdText(), { parse_mode: 'HTML', reply_markup: kb }).catch(() => {});
      return ctx.answerCallbackQuery();
    }
    if (data === 'pc_greet_info') {
      if (!admin) return ctx.answerCallbackQuery({ text: 'Khusus Owner & Admin.', show_alert: true });
      const kb = new InlineKeyboard().text('⚙️ Command Admin', 'pc_admin_cmd').row().text('« Menu Utama', 'pc_home');
      await ctx.editMessageText(renderGreetInfoText(), { parse_mode: 'HTML', reply_markup: kb }).catch(() => {});
      return ctx.answerCallbackQuery();
    }

    await ctx.answerCallbackQuery();
  });

  // 6. Greet & Bye Member Grup
  bot.on('message:new_chat_members', async (ctx) => {
    const members = ctx.message.new_chat_members || [];
    let count = 0;
    try { count = await ctx.getChatMemberCount(); } catch (e) {}
    const tpl = getSetting('greet_text', DEFAULT_GREET);
    const mediaRaw = getSetting('greet_media', '');
    const kb = buildGreetKeyboard();

    for (const m of members) {
      if (m.is_bot) continue;
      const body = formatTemplate(tpl, m, count);
      try {
        if (mediaRaw.startsWith('animation:')) await ctx.replyWithAnimation(mediaRaw.slice(10), { caption: body, parse_mode: 'HTML', reply_markup: kb });
        else if (mediaRaw.startsWith('sticker:')) { await ctx.replyWithSticker(mediaRaw.slice(8)); await ctx.reply(body, { parse_mode: 'HTML', reply_markup: kb }); }
        else await ctx.reply(body, { parse_mode: 'HTML', reply_markup: kb });
      } catch (e) {}
    }
  });

  bot.on('message:left_chat_member', async (ctx) => {
    const m = ctx.message.left_chat_member;
    if (!m || m.is_bot) return;
    const tpl = getSetting('bye_text', DEFAULT_BYE);
    const mediaRaw = getSetting('bye_media', '');
    const kb = buildByeKeyboard();
    const body = formatTemplate(tpl, m, 0);
    try {
      if (mediaRaw.startsWith('animation:')) await ctx.replyWithAnimation(mediaRaw.slice(10), { caption: body, parse_mode: 'HTML', reply_markup: kb });
      else if (mediaRaw.startsWith('sticker:')) { await ctx.replyWithSticker(mediaRaw.slice(8)); await ctx.reply(body, { parse_mode: 'HTML', reply_markup: kb }); }
      else await ctx.reply(body, { parse_mode: 'HTML', reply_markup: kb });
    } catch (e) {}
  });
}
