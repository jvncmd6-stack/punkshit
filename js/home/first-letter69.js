(() => {
  const C = window.PunkCore, API = window.PunkAPI;
  if (!C || !API) return;

  let current = { uid:'', pending:false };
  const acknowledged = new Set(), sending = new Set();
  const actor = () => String(C.S.user?.id || '');
  const pending = () => Boolean(current.pending && current.uid && current.uid === actor() && !acknowledged.has(current.uid));
  const envelope = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 8 8 5.5L20 8"/></svg>';
  const chevron = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>';

  function receive(data) {
    const uid = String(data?.user?.id || '');
    if (uid !== actor()) return;
    if (current.uid && uid !== current.uid && document.querySelector('#sh.open .ps-first-letter69')) C.shut();
    if (!uid || !Object.hasOwn(data,'firstLetter69')) {
      if (current.uid !== uid) current = { uid, pending:false };
      return;
    }
    current = { uid, pending:data.firstLetter69?.pending === true };
  }

  function entry() {
    if (!pending()) return '';
    return '<button type="button" class="ps-first-entry69" data-open-first-letter69 aria-label="Baca Surat Pertama"'+
      (sending.has(current.uid)?' disabled':'')+'><span class="ps-first-icon69">'+envelope+'</span>'+
      '<span><strong>Surat Pertama</strong><small>Pesan pribadi buat lu</small></span>'+chevron+'</button>';
  }

  function open() {
    if (!pending() || sending.has(current.uid)) return false;
    C.sheet('<article class="ps-first-letter69" aria-labelledby="first-greeting69">'+
      '<header><span class="ps-first-icon69">'+envelope+'</span><span>Surat Pertama <i>·</i> PUNKSHIT.OS</span></header>'+
      '<h2 id="first-greeting69">Halo, '+C.esc(C.S.user.name || 'Warga')+'!</h2>'+
      '<p>Kenalan dulu, ya. Makasih udah mampir. Lihat-lihat dulu aja. Kalau bingung mulai dari mana, sapa kita di grup. Sampai ketemu di Markas!</p>'+
      '<div class="ps-first-actions69"><button type="button" data-first-next69="markas">Masuk Markas</button>'+
      '<button type="button" data-first-next69="warga">Kenalan di Warga '+chevron+'</button></div>'+
      '<p class="ps-first-status69" role="status"></p></article>');
    return true;
  }

  function active(panel, uid) {
    return uid === actor() && panel.isConnected && panel.closest('#sh.open') !== null;
  }

  async function acknowledgePanel(panel, uid, destination) {
    if (sending.has(uid) || !active(panel,uid)) return;
    sending.add(uid);
    const buttons = panel.querySelectorAll('[data-first-next69]'), status = panel.querySelector('[role="status"]');
    const repaint = () => { if (uid === actor()) window.renderCompact?.(); };
    buttons.forEach(button => { button.disabled = true; });
    status.textContent = 'Menyimpan…';
    try {
      const res = await API.post('/api/profile/first-letter69/ack',{});
      if (res?.acknowledged !== true) throw new Error('pending');
      acknowledged.add(uid);
      if (active(panel,uid)) {
        C.shut();
        if (destination === 'warga') C.openApp('warga');
      }
    } catch {
      if (active(panel,uid)) status.textContent = 'Belum bisa menandai surat. Coba lagi.';
    } finally {
      sending.delete(uid);
      if (active(panel,uid)) buttons.forEach(button => { button.disabled = false; });
      repaint();
    }
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-open-first-letter69]');
    if (trigger && !trigger.disabled) { open(); return; }
    const choice = event.target.closest('[data-first-next69]');
    const panel = choice?.closest('.ps-first-letter69');
    if (!panel || choice.disabled || !pending()) return;
    acknowledgePanel(panel,current.uid,choice.dataset.firstNext69);
  });
  window.PunkWelcome69 = { receive, pending, entry, open };
  // The first /me can finish before this script arrives on a warm API/cache.
  const early=C.S.firstLetter69;
  if(early?.owner&&early.owner===actor())receive({user:C.S.user,firstLetter69:{pending:early.pending}});
})();
