/* Batch 12 */
import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../../database/db.js';
import { requireUser } from '../../middlewares/authTma.js';
import { escHtml, notifyPrivateUser } from '../../services/syncEngine.js';
import { isAdminUser, isOwnerUser, logAudit } from './adminHelpers.js';

export const adminFinanceRouter = Router();

adminFinanceRouter.post('/admin/economy/request', requireUser, (req, res) => {
  if (!isAdminUser(req.dbUser)) return res.status(403).json({ error: 'Akses ditolak.' });

  const rawTarget = String(req.body?.target || '').trim().replace(/^@/, '');
  const amount = Number(req.body?.amount);
  const reason = String(req.body?.reason || '').trim().slice(0, 120);

  if (!rawTarget || !Number.isSafeInteger(amount) || amount < 1 || amount > 5000 || reason.length < 3) {
    return res.status(400).json({ error: 'Target, nominal (1-5000 PSC), dan alasan wajib diisi.' });
  }

  const targetUser = db.prepare('SELECT * FROM users WHERE id = ? OR LOWER(username) = LOWER(?)').get(rawTarget, rawTarget);
  if (!targetUser) return res.status(404).json({ error: 'Warga penerima tidak ditemukan.' });

  const reqId = 'req_' + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO psc_requests (id, requester_id, requester_name, target_id, target_name, amount, reason, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(reqId, String(req.dbUser.id), req.dbUser.name, String(targetUser.id), targetUser.name, amount, reason, Date.now());

  logAudit(req.dbUser.id, 'AJUKAN PSC', `${req.dbUser.name} mengajukan ${amount} PSC untuk ${targetUser.name} (${reason})`);
  res.json({ ok: true });
});

adminFinanceRouter.post('/admin/economy/review', requireUser, async (req, res) => {
  if (!isOwnerUser(req.dbUser)) {
    return res.status(403).json({ error: 'Hanya Owner Markas yang berhak memberi izin pencairan PSC.' });
  }

  const id = String(req.body?.id || '');
  const decision = String(req.body?.decision || '');

  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({
      error: 'Keputusan tidak valid.'
    });
  }
  const item = db.prepare("SELECT * FROM psc_requests WHERE id = ? AND status = 'pending'").get(id);
  if (!item) return res.status(404).json({ error: 'Pengajuan sudah diproses atau tidak ditemukan.' });

  if (decision === 'approve') {
    const now = Date.now();
    try {
      const approved = db.transaction(() => {
        const claim = db.prepare(`
          UPDATE psc_requests SET status = 'approved'
          WHERE id = ? AND status = 'pending'
        `).run(id);

        if (claim.changes !== 1) return false;

        if (!Number.isSafeInteger(item.amount) ||
            item.amount < 1 || item.amount > 5000) {
          throw new Error('Invalid PSC request amount');
        }

        const updated = db.prepare(`
          UPDATE users SET psc = psc + ?
          WHERE id = ?
        `).run(item.amount, item.target_id);

        if (updated.changes !== 1) {
          throw new Error('Target account unavailable');
        }

        db.prepare(`
          INSERT INTO transactions
            (user_id, type, amount, note, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          String(item.target_id),
          'admin_grant',
          item.amount,
          `Pencairan PSC: ${item.reason}`,
          now
        );

        return true;
      }).immediate();

      if (!approved) {
        return res.status(409).json({
          error: 'Pengajuan sudah diproses.'
        });
      }
    } catch (err) {
      console.error('[PSC Review Error]', err);
      return res.status(500).json({
        error: 'Pencairan PSC belum berhasil.'
      });
    }

    const updatedTarget = db.prepare('SELECT psc FROM users WHERE id = ?').get(String(item.target_id));
    logAudit(req.dbUser.id, 'IZIN PSC DISETUJUI', `+${item.amount} PSC ke ${item.target_name} (ajuan ${item.requester_name})`);

    await notifyPrivateUser(
      item.target_id,
      `💰 <b>SALDO PSC CAIR!</b>\n\n` +
      `• Nominal: <b>+${item.amount} PSC</b>\n` +
      `• Keterangan: <i>${escHtml(item.reason)}</i>\n` +
      `• Pengurus: ${escHtml(item.requester_name)} (ACC Owner)\n` +
      `• Saldo Sekarang: <b>${updatedTarget?.psc ?? 0} PSC</b>`,
      { buttonText: '💳 CEK RIWAYAT DOMPET', startParam: 'kas' }
    ).catch(err => {
      console.error('[PSC Notification Error]', err);
    });
  } else {
    const rejected = db.prepare(`
      UPDATE psc_requests SET status = 'rejected'
      WHERE id = ? AND status = 'pending'
    `).run(id);

    if (rejected.changes !== 1) {
      return res.status(409).json({
        error: 'Pengajuan sudah diproses.'
      });
    }
    logAudit(req.dbUser.id, 'IZIN PSC DITOLAK', `Tolak ${item.amount} PSC untuk ${item.target_name}`);
  }

  res.json({ ok: true });
});

adminFinanceRouter.post('/admin/economy/adjust', requireUser, async (req, res) => {
  if (!isOwnerUser(req.dbUser)) {
    return res.status(403).json({ error: 'Akses ditolak. Eksekusi langsung PSC hanya untuk Owner!' });
  }

  const rawTarget = String(req.body?.target || '').trim().replace(/^@/, '');
  const amount = Number(req.body?.amount);
  const reason = String(req.body?.reason || 'Penyesuaian Saldo oleh Owner').trim().slice(0, 120);

  if (!rawTarget || !amount || !Number.isSafeInteger(amount) || Math.abs(amount) > 100000) {
    return res.status(400).json({ error: 'Target warga dan nominal PSC wajib valid.' });
  }

  const targetUser = db.prepare('SELECT * FROM users WHERE id = ? OR LOWER(username) = LOWER(?)').get(rawTarget, rawTarget);
  if (!targetUser) return res.status(404).json({ error: 'Warga tidak ditemukan di database.' });

  const now = Date.now();
  const isPlus = amount > 0;
  const noteText = `${isPlus ? 'Suntik Dana Markas' : 'Penyesuaian Saldo'}: ${reason}`;

  try {
    const applied = db.transaction(() => {
      const result = db.prepare(`
        UPDATE users SET psc = psc + ?
        WHERE id = ? AND psc + ? >= 0
      `).run(amount, targetUser.id, amount);

      if (result.changes !== 1) return false;

      db.prepare(`
        INSERT INTO transactions
          (user_id, type, amount, note, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        String(targetUser.id),
        'admin_adjust',
        amount,
        noteText,
        now
      );

      return true;
    }).immediate();

    if (!applied) {
      return res.status(400).json({
        error: 'Saldo tidak mencukupi atau akun tidak tersedia.'
      });
    }
  } catch (err) {
    console.error('[PSC Adjust Error]', err);
    return res.status(500).json({
      error: 'Penyesuaian saldo belum berhasil.'
    });
  }

  const updatedTarget = db.prepare('SELECT psc FROM users WHERE id = ?').get(String(targetUser.id));
  logAudit(req.dbUser.id, 'OWNER PSC', `${isPlus ? '+' : ''}${amount} PSC ke ${targetUser.name} (${reason})`);

  await notifyPrivateUser(
    targetUser.id,
    `${isPlus ? '💸 <b>SUNTIK DANA MASUK!</b>' : '📉 <b>PENYESUAIAN SALDO PSC</b>'}\n\n` +
    `• Nominal: <b>${isPlus ? '+' : ''}${amount} PSC</b>\n` +
    `• Catatan: <i>${escHtml(reason)}</i>\n` +
    `• Saldo Sekarang: <b>${updatedTarget?.psc ?? 0} PSC</b>`,
    { buttonText: '💳 CEK RIWAYAT DOMPET', startParam: 'kas' }
  ).catch(err => {
    console.error('[PSC Notification Error]', err);
  });

  res.json({ ok: true });
});

adminFinanceRouter.post('/admin/roles', requireUser, (req, res) => {
  if (!isOwnerUser(req.dbUser)) {
    return res.status(403).json({ error: 'Akses ditolak. Pengaturan role hanya untuk Owner!' });
  }

  const rawTarget = String(req.body?.target || '').trim().replace(/^@/, '');
  const role = String(req.body?.role || 'member').trim().toLowerCase();
  if (!['member', 'moderator', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Role tidak valid.' });
  }

  const targetUser = db.prepare('SELECT * FROM users WHERE id = ? OR LOWER(username) = LOWER(?)').get(rawTarget, rawTarget);
  if (!targetUser) return res.status(404).json({ error: 'Warga tidak ditemukan.' });

  if (isOwnerUser(targetUser)) {
    return res.status(403).json({
      error: 'Role owner dikelola melalui konfigurasi server.'
    });
  }

  db.prepare('UPDATE users SET role = ? WHERE id = ?')
    .run(role, targetUser.id);
  logAudit(req.dbUser.id, 'SET ROLE', `${targetUser.name} -> ${role}`);

  res.json({ ok: true });
});

// Backup dan restore hanya melalui pengelolaan server.
for (const endpoint of [
  '/admin/backup',
  '/admin/restore-ui',
  '/admin/restore'
]) {
  adminFinanceRouter.all(endpoint, (req, res) => {
    res.status(403).json({
      error: 'Gunakan pengelolaan backup melalui server.'
    });
  });
}
