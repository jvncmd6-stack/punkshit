(() => {
  const C = window.PunkCore, items = [];
  let user, unread = 0;
  window.syncCompactNews = () => {
    const id = C.S.user?.id;
    if (user !== id) { items.length = 0; user = id; unread = 0; }
    const count=window.badge45 ? window.badge45() : unread||'';
    const badge=document.getElementById('count');
    if(badge){badge.textContent=count;badge.parentElement?.setAttribute?.('aria-label',count?'Kabar, '+count+' belum dibaca':'Kabar');}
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
    if(window.news45)return window.news45();
    unread = 0;
    window.syncCompactNews();
    return '<section class="news44"><button class="headline42" data-w41="book"><small>CHRONICLE · EDISI RESMI</small><b data-issue44>Baca Chronicle ↗</b></button>'+
      '<div class="links44"><button data-rooms36>Undangan Duo</button><button data-act="app" data-id="kotak">Kotak</button><button data-act="app" data-id="event">Kalender</button></div>'+
      '<div data-inbox44="news" aria-live="polite"></div><h3>Aktivitas sesi ini</h3><div class="log44">'+
      (items.map(x => '<div class="rw">' + C.esc(x) + '</div>').join('') ||
       '<p>Aktivitas baru selama sesi ini akan muncul di sini.</p>') +
      '</div></section>';
  };
})();
