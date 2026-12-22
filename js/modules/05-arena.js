(function () {
  var A = window.PunkArena = window.PunkArena || {};
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  C.Views.arena = function () {
    const draw = () => A.renderArena ? A.renderArena() : '<div class="rw"><small>Sebentar cuy, lagi nyiapin mesin Arena...</small></div>';
    return window.PunkFeature68 ? window.PunkFeature68.render('arena', draw) : draw();
  };

  if (window.__punkArenaBound) return;
  window.__punkArenaBound = true;

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'shut') {
      if (A.clearGameLoops) A.clearGameLoops();
    } else if (act === 'fish-practice-hub69') {
      A.openFishing2({practice:true});
    } else if (act === 'ar-open' && t.dataset.game==='fish') {
      A.openFishing2();
    } else if (act === 'fish-cast') {
      A.startFishingCast(t.dataset.spot);
    } else if (act === 'ar-sell-item') {
      if(!window.confirm('Jual tangkapan ini sesuai harga yang tercantum?'))return;
      t.disabled = true;
      try {
        var sRes = await API.post('/api/arena/fish/sell', { collectionId: Number(t.getAttribute('data-id')) });
        if (sRes.user) S.user = sRes.user;
        C.notify('PUNKSHIT', 'Hasil Tangkapan 🎣', sRes.message || 'Tangkapan berhasil ditukar jadi PSC!');
        if (A.loadArenaState) await A.loadArenaState(true);
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info', err.message);
      }
    }
  });
})();
