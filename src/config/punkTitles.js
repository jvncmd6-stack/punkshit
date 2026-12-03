/* Batch 09 */
export const CRED_RANKS = [
  { minCred: 600, title: "Level 07",       badge: "", color: "#ffd23f" },
  { minCred: 350, title: "Level 06",    badge: "", color: "#c084fc" },
  { minCred: 200, title: "Level 05",         badge: "", color: "#ff5a36" },
  { minCred: 100, title: "Level 04",     badge: "", color: "#ff8a1f" },
  { minCred: 50,  title: "Level 03",        badge: "", color: "#38bdf8" },
  { minCred: 20,  title: "Level 02",         badge: "", color: "#4ade80" },
  { minCred: 0,   title: "Level 01",        badge: "", color: "#9ca3af" }
];

export const SHOP_TITLES = [
  { id: "sider",    name: "Tanpa Konteks",           price: 100, minCred: 10,  desc: "Biar orang lain yang nebak." },
  { id: "yapping",  name: "Banyak Cerita",        price: 150, minCred: 20,  desc: "Selalu ada cerita buat dibagi." },
  { id: "beban",    name: "Figuran Utama",            price: 180, minCred: 25,  desc: "Bukan pemeran utama, tapi susah dilupain." },
  { id: "admin",    name: "Di Balik Layar",  price: 250, minCred: 50,  desc: "Nggak harus selalu jadi pusat perhatian." },
  { id: "spill",    name: "Bukan Rahasia",          price: 300, minCred: 75,  desc: "Ada cerita yang cukup disimpan sendiri." },
  { id: "kalong",   name: "Anak Malam",       price: 350, minCred: 90,  desc: "Punya dunianya sendiri selepas tengah malam." },
  { id: "fomo",     name: "Salah Frekuensi",           price: 450, minCred: 120, desc: "Punya cara sendiri buat menikmati hidup." },
  { id: "sepuh",    name: "Muka Lama",    price: 650, minCred: 200, desc: "Selalu punya tempat di tongkrongan." },
  { id: "donatur",  name: "Edisi Langka",  price: 900, minCred: 300, desc: "Nggak perlu banyak kata buat jadi berbeda." }
];

export const ACHIEVEMENT_TITLES = [
  { id: "first_fire",   name: "Satu Frekuensi",  req: "Streak Spark 7 hari tanpa bolong" },
  { id: "cctv",         name: "Selalu Hadir",         req: "Setor harian 14 hari berturut-turut" },
  { id: "kang_goreng",  name: "Banyak Aksi",       req: "Selesaikan 10 misi atau kumpulkan 150 Cred" },
  { id: "mak_comblang", name: "Bawa Teman",      req: "Miliki 5 referral yang tercatat" },
  { id: "gak_napak",    name: "Lingkar Dekat",   req: "Miliki 3 pasangan Spark dengan 400 XP atau streak 10 hari" }
];

export const SPARK_LEVEL_NAMES = [
  "Lowkey Spark",
  "Mulai Nyala",
  "Satu Vibe",
  "Gaspol",
  "Gacor",
  "Menyala Abangku",
  "Overheat",
  "Suhu",
  "Gak Ada Obat",
  "God Tier"
];

export function getDuoBondTitle(streak = 0) {
  const d = Number(streak) || 0;
  if (d >= 30) return "Lengket Kayak Lem";
  if (d >= 14) return "Sehidup Semati";
  if (d >= 7)  return "Partner Yapping";
  if (d >= 3)  return "Satu Frekuensi";
  return "Baru Nimbrung";
}

export function getRankByCred(cred = 0) {
  const c = Number(cred) || 0;
  return CRED_RANKS.find(r => c >= r.minCred) || CRED_RANKS[CRED_RANKS.length - 1];
}

export function resolveUserBadgeAndTitle(user) {
  const rank = getRankByCred(user?.cred || 0);
  const activeId = user?.active_title || user?.activeTitleId || "";
  const custom = [...SHOP_TITLES, ...ACHIEVEMENT_TITLES].find(t => t.id === activeId);
  const title = custom ? custom.name : rank.title;
  return {
    badge: rank.badge,
    title,
    rankTitle: rank.title,
    isCustom: Boolean(custom),
    display: title
  };
}

export function getSparkLevelName(xp = 0) {
  const lv = Math.min(SPARK_LEVEL_NAMES.length, Math.max(1, Math.floor((Number(xp) || 0) / 100) + 1));
  return {
    level: lv,
    name: SPARK_LEVEL_NAMES[lv - 1]
  };
}
