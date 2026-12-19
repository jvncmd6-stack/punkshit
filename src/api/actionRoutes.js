import {initCheckout,reserve} from '../services/checkout.js';
import { Router } from 'express';
import crypto from 'crypto';
import { InlineKeyboard } from 'grammy';
import { ENV } from '../config/env.js';
import { db } from '../database/db.js';
import { requireUser } from '../middlewares/authTma.js';
import {
  formatUser,
  getCatalog,
  getBot,
  notifyPrivateUser,
  escHtml,
  todayWib
} from '../services/syncEngine.js';

export const actionRouter = Router();

try { db.exec('ALTER TABLE users ADD COLUMN streak_shield INTEGER DEFAULT 0'); } catch (_) {}
try { db.exec("ALTER TABLE items ADD COLUMN creators_json TEXT DEFAULT ''"); } catch (_) {}

function parseJsonObject(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

function attachExtraFields(row) {
  const formatted = formatUser(row);
  if (formatted && row) {
    formatted.equippedThemeId = row.equipped_theme_id || '';
    formatted.borderAdj = parseJsonObject(row.border_adj);
    formatted.giftAdj = parseJsonObject(row.gift_adj);
  }
  return formatted;
}

function getItemCreatorsList(item) {
  const list = [];
  const seen = new Set();

  if (item && item.creators_json) {
    try {
      const parsed = typeof item.creators_json === 'string'
        ? JSON.parse(item.creators_json)
        : item.creators_json;
      if (Array.isArray(parsed)) {
        for (const c of parsed) {
          const cid = String(c?.id || '').trim();
          if (cid && !seen.has(cid)) {
            seen.add(cid);
            list.push({ id: cid, name: c.name || 'Kreator', username: c.username || '' });
          }
        }
      }
    } catch (_) {}
  }

  const fallbackId = String(item?.creator_id || '').trim();
  if (fallbackId && !seen.has(fallbackId)) {
    seen.add(fallbackId);
    list.push({ id: fallbackId, name: item.creator_name || 'Kreator', username: '' });
  }

  return list.slice(0, 3);
}

initCheckout(db);

actionRouter.post('/sawer', requireUser, async (req, res) => {
  const u = req.dbUser;
  const amount = Math.floor(Number(req.body?.amount));
  const quota = Math.floor(Number(req.body?.quota));
  const mode = req.body?.mode === 'random' ? 'random' : 'equal';
  const message = String(req.body?.message || '').trim().slice(0, 70);

  if (!amount || amount < 10 || amount > 50000) {
    return res.status(400).json({ error: 'Minimal saweran 10 PSC ya cuy.' });
  }
  if (!quota || quota < 1 || quota > 50 || quota > amount) {
    return res.status(400).json({ error: 'Kuota penerima belum pas nih, cek lagi ya.' });
  }
  if (u.psc < amount) {
    return res.status(400).json({ error: 'Saldo PSC belum cukup buat nominal segitu cuy.' });
  }

  const sawId = 'sw_' + crypto.randomBytes(5).toString('hex');
  const now = Date.now();

  const tx = db.transaction(() => {
    reserve(db,req,amount);
    db.prepare('INSERT INTO transactions (user_id, type, amount, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(u.id, 'sawer_out', -amount, `Bagi Rezeki (${quota} kuota)`, now);
    db.prepare(`
      INSERT INTO saweran (id, creator_id, creator_name, total_amount, remaining_amount, quota, mode, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sawId, u.id, u.name, amount, amount, quota, mode, message, now);
  });
  try {
    tx.immediate();
  } catch (err) {
    console.warn('[checkout]',err.code || err.message);
    return res.status(409).json({error:'Transaksi ditolak. Cek riwayat, saldo, dan ketersediaan sebelum mencoba lagi.'});
  }

  const bot = getBot();
  if (bot && ENV.GROUP_ID) {
    const modeLabel = mode === 'random' ? 'Bagi Acak' : 'Bagi Rata';
    const text =
      `💸 <b>ADA REZEKI TONGKRONGAN!</b>\n` +
      `<b>${escHtml(u.name)}</b> baru aja berbagi <b>${amount} PSC</b> buat warga!\n\n` +
      `• Kuota: <b>${quota} warga</b> (${modeLabel})\n` +
      (message ? `• Pesan: <i>"${escHtml(message)}"</i>\n` : '') +
      `\nYuk gas klaim sebelum kehabisan!`;

    const kb = new InlineKeyboard().text(`💰 KLAIM REZEKI (0/${quota})`, `claim_sw:${sawId}`);
    try {
      await bot.api.sendMessage(ENV.GROUP_ID, text, { parse_mode: 'HTML', reply_markup: kb });
    } catch (e) {
      console.error('[Saweran Broadcast Error]:', e.message);
    }
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(u.id);
  res.json({ user: attachExtraFields(updated) });
});

actionRouter.post('/shop/buy', requireUser, async (req, res) => {
  const u = req.dbUser;
  const itemId = String(req.body?.itemId || '');
  const qty = Math.max(1, Math.min(99, Math.floor(Number(req.body?.qty) || 1)));
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(itemId);

  if (!item) return res.status(404).json({ error: 'Item tidak ditemukan di Lapak.' });
  const currentStock = item.stock == null ? -1 : Number(item.stock);
  if (currentStock === 0) return res.status(400).json({ error: 'Waduh, stok item ini baru aja habis!' });
  if (currentStock > 0 && qty > currentStock) {
    return res.status(400).json({ error: `Stok tidak cukup! Sisa stok cuma ${currentStock}x.` });
  }

  const totalCost = Number(item.price || 0) * qty;
  if ((u.psc || 0) < totalCost) {
    return res.status(400).json({ error: `Saldo PSC belum cukup cuy! Butuh ${totalCost} PSC.` });
  }

  const now = Date.now();
  const creators = getItemCreatorsList(item);
  const eligibleCreators = creators.filter((c) => c.id !== String(u.id));
  const isCollabItem = Boolean(Number(item.is_collab)) || creators.length > 0;
  const totalRoyaltyPool = (isCollabItem && eligibleCreators.length > 0 && totalCost > 0)
    ? Math.floor(totalCost * 0.2)
    : 0;
  const sharePerCreator = eligibleCreators.length > 0
    ? Math.floor(totalRoyaltyPool / eligibleCreators.length)
    : 0;

  const tx = db.transaction(() => {
    reserve(db,req,totalCost,item,qty);
    const insInv = db.prepare('INSERT INTO inventory (user_id, item_id, acquired_at) VALUES (?, ?, ?)');
    for (let i = 0; i < qty; i++) {
      insInv.run(u.id, item.id, now + i);
    }
    db.prepare('INSERT INTO transactions (user_id, type, amount, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(u.id, 'shop_buy', -totalCost, `Beli ${item.name} (${qty}x)`, now);

    if (sharePerCreator > 0) {
      const updPsc = db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?');
      const insTx = db.prepare('INSERT INTO transactions (user_id, type, amount, note, created_at) VALUES (?, ?, ?, ?, ?)');
      for (const cr of eligibleCreators) {
        updPsc.run(sharePerCreator, cr.id);
        insTx.run(
          cr.id,
          'collab_royalty',
          sharePerCreator,
          `Royalti Collab${creators.length > 1 ? ` (Tim ${creators.length})` : ''}: ${item.name} (${qty}x)`,
          now
        );
      }
    }
  });
  try {
    tx.immediate();
  } catch (err) {
    console.warn('[checkout]',err.code || err.message);
    return res.status(409).json({error:'Transaksi ditolak. Cek riwayat, saldo, dan ketersediaan sebelum mencoba lagi.'});
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(u.id);

  await notifyPrivateUser(
    u.id,
    `🛒 <b>TRANSAKSI BERHASIL!</b>\n\n` +
    `• Item: <b>${escHtml(item.name)}</b> (${qty}x · Lapak Rongsok)\n` +
    `• Total Harga: <b>-${totalCost} PSC</b>\n` +
    `• Sisa Saldo: <b>${updated.psc} PSC</b>\n\n` +
    `Mantap! Item sudah masuk ke Lemari Gue.`,
    { buttonText: '🛒 BUKA LAPAK RONGSOK', startParam: 'lapak' }
  );

  if (sharePerCreator > 0) {
    for (const cr of eligibleCreators) {
      await notifyPrivateUser(
        cr.id,
        `🎨 <b>ROYALTI COLLAB CAIR!</b>\n\n` +
        `Warga <b>${escHtml(u.name)}</b> baru saja membeli item collab karyamu: <b>${escHtml(item.name)}</b> (${qty}x)!\n` +
        `• Bagian Royalti${creators.length > 1 ? ` (Bagi Rata ${creators.length} Kreator)` : ' 20%'}: <b>+${sharePerCreator} PSC</b>`,
        { buttonText: '💰 CEK DOMPET', startParam: 'kas' }
      );
    }
  }

  const inv = db.prepare('SELECT id, item_id AS itemId, acquired_at AS acquiredAt FROM inventory WHERE user_id = ? ORDER BY id DESC').all(u.id);
  res.json({ user: attachExtraFields(updated), inv, catalog: getCatalog() });
});

actionRouter.post('/gift/send', requireUser, async (req, res) => {
  const u = req.dbUser;
  const itemId = String(req.body?.itemId || '');
  const toRaw = String(req.body?.toUsername || '').trim().replace(/^@/, '');
  const message = String(req.body?.message || '').trim().slice(0, 70);
  const isAnon = Boolean(req.body?.anonymous);

  const item = db.prepare('SELECT * FROM items WHERE id = ? AND type = ?').get(itemId, 'gift');
  if (!item) return res.status(404).json({ error: 'Gift tidak ditemukan.' });
  if (u.psc < item.price) return res.status(400).json({ error: 'Saldo PSC belum cukup cuy.' });

  const recipient = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)').get(toRaw);
  if (!recipient) {
    return res.status(404).json({ error: `Warga @${toRaw} belum terdaftar di PUNKSHIT.OS.` });
  }
  if (recipient.id === u.id) {
    return res.status(400).json({ error: 'Kalau buat diri sendiri tinggal beli langsung aja cuy!' });
  }

  const now = Date.now();
  const creators = getItemCreatorsList(item);
  const eligibleCreators = creators.filter((c) => c.id !== String(u.id));
  const isCollabItem = Boolean(Number(item.is_collab)) || creators.length > 0;
  const totalRoyaltyPool = (isCollabItem && eligibleCreators.length > 0 && Number(item.price) > 0)
    ? Math.floor(Number(item.price) * 0.2)
    : 0;
  const sharePerCreator = eligibleCreators.length > 0
    ? Math.floor(totalRoyaltyPool / eligibleCreators.length)
    : 0;

  const tx = db.transaction(() => {
    reserve(db,req,item.price,item,1,recipient);
    db.prepare('INSERT INTO inventory (user_id, item_id, acquired_at) VALUES (?, ?, ?)').run(recipient.id, item.id, now);
    db.prepare('INSERT INTO transactions (user_id, type, amount, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(u.id, 'gift_send', -item.price, `Kirim ${item.name} ke @${recipient.username}${isAnon ? ' (Anonim)' : ''}`, now);

    if (sharePerCreator > 0) {
      const updPsc = db.prepare('UPDATE users SET psc = psc + ? WHERE id = ?');
      const insTx = db.prepare('INSERT INTO transactions (user_id, type, amount, note, created_at) VALUES (?, ?, ?, ?, ?)');
      for (const cr of eligibleCreators) {
        updPsc.run(sharePerCreator, cr.id);
        insTx.run(
          cr.id,
          'collab_royalty',
          sharePerCreator,
          `Royalti Gift Collab${creators.length > 1 ? ` (Tim ${creators.length})` : ''}: ${item.name}`,
          now
        );
      }
    }
  });
  try {
    tx.immediate();
  } catch (err) {
    console.warn('[checkout]',err.code || err.message);
    return res.status(409).json({error:'Transaksi ditolak. Cek riwayat, saldo, dan ketersediaan sebelum mencoba lagi.'});
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(u.id);
  if (sharePerCreator > 0) {
    for (const cr of eligibleCreators) {
      await notifyPrivateUser(
        cr.id,
        `🎨 <b>ROYALTI GIFT COLLAB CAIR!</b>\n\n` +
        `Item gift collab karyamu (<b>${escHtml(item.name)}</b>) baru saja dikirim antar warga!\n` +
        `• Bagian Royalti${creators.length > 1 ? ` (Bagi Rata ${creators.length} Kreator)` : ' 20%'}: <b>+${sharePerCreator} PSC</b>`,
        { buttonText: '💰 CEK DOMPET', startParam: 'kas' }
      );
    }
  }

  const senderDisplay = isAnon
    ? '🕵️ <b>Warga Misterius</b> <i>(Secret Admirer / Anonim)</i>'
    : `<b>${escHtml(u.name)}</b>${u.username ? ` (@${escHtml(u.username)})` : ''}`;
  const recipTag = recipient.username ? ` (@${escHtml(recipient.username)})` : '';

  await notifyPrivateUser(
    recipient.id,
    `🎁 <b>KAMU DAPAT GIFT BARU!</b>\n\n` +
    `• Dari: ${senderDisplay}\n` +
    `• Hadiah: <b>${escHtml(item.name)}</b>\n` +
    (message ? `• Pesan: <i>"${escHtml(message)}"</i>\n` : '') +
    `\nItem sudah masuk ke Gudang Barang kamu. Buka PunkID untuk <b>Pin</b> ke kartu!`,
    { buttonText: '🎁 CEK GUDANG & PUNKID', startParam: 'gue' }
  );

  await notifyPrivateUser(
    u.id,
    `🎁 <b>GIFT ${isAnon ? 'ANONIM ' : ''}TERKIRIM!</b>\n\n` +
    `• Penerima: <b>${escHtml(recipient.name)}</b>${recipTag}\n` +
    `• Item: <b>${escHtml(item.name)}</b> (-${item.price} PSC)\n` +
    `• Mode: <b>${isAnon ? '🕵️ Anonim (Identitas Disembunyikan)' : '👤 Terbuka'}</b>\n` +
    `• Bonus Reputasi: <b>+3 Street Cred</b>\n` +
    `• Sisa Saldo: <b>${updated.psc} PSC</b>`,
    { buttonText: '🪪 BUKA PUNKSHIT.OS', startParam: 'gue' }
  );

  res.json({ user: attachExtraFields(updated) });
});

actionRouter.get('/wallet/history', requireUser, (req, res) => {
  const rows = db.prepare(`
    SELECT id, type, amount, note, created_at AS createdAt
    FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 30
  `).all(req.dbUser.id);
  res.json({ transactions: rows });
});

actionRouter.get('/leaderboard', (req,res) => {
  res.status(410).json({error:'Peringkat warga sudah ditutup.'});
});
