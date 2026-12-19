(() => {
  const C = window.PunkCore, S = C.S;
  const $ = id => document.getElementById(id);
  const stamp = value => {
    if (!value) return NaN;
    const n = Number(value);
    return Number.isFinite(n) ? (n < 1e11 ? n * 1000 : n) : Date.parse(value);
  };
  function agenda(events, now) {
    if (!Array.isArray(events)) return null;
    return events.filter(e => e?.title && !e.cancelled &&
      !/cancel|draft|closed|ended|archived/i.test(e.status || '') &&
      Number.isFinite(stamp(e.startsAt)) &&
      stamp(e.endsAt || e.startsAt) > now)
      .sort((a,b) => stamp(a.startsAt) - stamp(b.startsAt))[0];
  }
  window.renderCompact = () => {
    const now = Date.now(), u = S.user, e = u && agenda(S.events, now);
    const start = stamp(e?.startsAt);
    $('priority').dataset.id = e ? 'event' : 'gue';
    $('eyebrow').textContent = e ? (start <= now ? 'BERLANGSUNG' : 'AGENDA TERDEKAT') : 'PUNK ID';
    $('headline').textContent = e ? e.title : u?.name || 'PunkID';
    $('subtitle').textContent = e ? new Date(start).toLocaleString('id-ID', {
      timeZone:'Asia/Jakarta', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'
    }) + ' WIB  →' : 'Buka profil  →';
    $('headline').parentElement.title = $('headline').textContent;
    window.syncCompactNews?.();
  };
  window.renderCompact();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) window.renderCompact();
  });
  setInterval(() => { if (!document.hidden) window.renderCompact(); }, 60000);
})();
