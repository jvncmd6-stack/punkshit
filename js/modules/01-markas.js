(() => {
  const C = window.PunkCore, items = [];
  let user, unread = 0;
  window.syncCompactNews = () => {
    const id = C.S.user?.id;
    if (user !== id) { items.length = 0; user = id; unread = 0; }
    document.getElementById('count').textContent = unread || '';
  };
  window.recordCompact = tag => {
    window.syncCompactNews();
    if (!user || !tag) return;
    items.unshift(String(tag));
    items.length = Math.min(items.length, 12);
    unread = Math.min(unread + 1, items.length);
    window.syncCompactNews();
  };
  C.Views.markas = () => {
    unread = 0;
    window.syncCompactNews();
    return '<div class="link4"><button data-rooms36>Undangan Duo</button><button data-act="app" data-id="kotak">Buka Kotak</button></div><button class="headline42" data-w41="book">Chronicle · Baca kabar resmi ›</button><h3 class="gh">Kabar sesi ini</h3><div class="grp">' +
      (items.map(x => '<div class="rw">' + C.esc(x) + '</div>').join('') ||
       '<div class="rw">Belum ada notifikasi.</div>') +
      '</div><button class="btn" data-act="app" data-id="event">Buka Kalender</button>';
  };
})();
