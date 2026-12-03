
import { db } from '../database/db.js';

const interactions = new Map();

const MAX_MEMORY = 500;
const MEMORY_TTL = 24 * 3600000;

function cleanName(value) {
  return String(value || '')
    .replace(/[\r\n\t]+/g,' ')
    .trim()
    .slice(0,32) || 'cuy';
}

export function recognizeMember(from) {
  const uid = String(from?.id || '');

  if (!uid || from?.is_bot) return null;

  const row = db.prepare(`
    SELECT id,name,streak,created_at
    FROM users
    WHERE id=?
  `).get(uid);

  return {
    id:uid,
    name:cleanName(row?.name || from.first_name),
    registered:Boolean(row),
    streak:Math.max(0,Number(row?.streak)||0)
  };
}

export function rememberInteraction(member,chatId) {
  const now = Date.now();

  for (const [key,value] of interactions) {
    if (now-value.lastAt > MEMORY_TTL) {
      interactions.delete(key);
    }
  }

  const key = String(chatId)+':'+member.id;
  const previous = interactions.get(key);

  const current = {
    count:(previous?.count || 0)+1,
    lastAt:now,
    previousAt:previous?.lastAt || 0
  };

  interactions.delete(key);
  interactions.set(key,current);

  while (interactions.size > MAX_MEMORY) {
    interactions.delete(
      interactions.keys().next().value
    );
  }

  return current;
}

export function greeting(member,memory,hour) {
  const name = member.name;

  if (!member.registered) {
    return [
      'Yo, '+name+'. Udah kenalan sama PunkID belum?',
      'Halo '+name+'. Kalau belum punya PunkID, coba buka /start.',
      'Hadir, '+name+'. Selamat nongkrong di markas.'
    ];
  }

  if (memory.count > 1) {
    return [
      'Balik lagi, '+name+'. Ada cerita apa sekarang?',
      'Yo '+name+', gua masih di sini.',
      'Tumben rajin nyariin gua, '+name+'.',
      'Hadir. Ada perkara baru, '+name+'?'
    ];
  }

  if (hour < 5) {
    return [
      'Belum tidur, '+name+'? Shift malam nih.',
      'Wih '+name+', masih melek rupanya.'
    ];
  }

  if (hour < 11) {
    return [
      'Pagi '+name+'. Udah sarapan atau modal niat?',
      'Yo '+name+', semoga hari ini nggak banyak plot twist.'
    ];
  }

  if (hour < 18) {
    return [
      'Hadir, '+name+'. Gimana hari ini?',
      'Yo '+name+', jangan lupa istirahat.'
    ];
  }

  return [
    'Malam '+name+'. Markas masih buka.',
    'Yo '+name+', ada bahan obrolan apa?',
    'Hadir, '+name+'. Belum pensiun gua.'
  ];
}

export function attendanceResponse(member) {
  if (!member.registered) {
    return 'Bikin PunkID dulu melalui /start ya cuy.';
  }

  const days = member.streak;

  if (days >= 60) {
    return 'Streak absen lu '+days+
      ' hari. Udah layak jadi artefak markas.';
  }

  if (days >= 30) {
    return 'Mantap, '+days+
      ' hari. Konsistensi lu nggak main-main.';
  }

  if (days >= 7) {
    return days+
      ' hari berturut-turut. Pertahankan cuy.';
  }

  if (days > 0) {
    return 'Streak absen lu '+days+
      ' hari. Lanjutkan aja, santai tapi konsisten.';
  }

  return 'Streak absen masih nol. Coba mampir ke OS.';
}
