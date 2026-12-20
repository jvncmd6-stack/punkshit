export function normalizeBirthdayDdMm(raw) {
  const match = /^(\d{2})-(\d{2})$/.exec(String(raw || "").trim());
  if (!match) return "";

  const first = Number(match[1]);
  const second = Number(match[2]);

  let day = first;
  let month = second;

  // Kompatibilitas data lama yang tersimpan sebagai MM-DD,
  // hanya jika format DD-MM tidak mungkin karena angka kedua > 12.
  if (first >= 1 && first <= 12 && second > 12 && second <= 31) {
    day = second;
    month = first;
  }

  if (day < 1 || day > 31 || month < 1 || month > 12) return "";

  const check = new Date(Date.UTC(2000, month - 1, day));
  if (check.getUTCFullYear() !== 2000 ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day) return "";

  return `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}`;
}
