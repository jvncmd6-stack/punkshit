/* Local feature assets: style cascade stays in its original position. */
(() => {
  const records = new Map();
  const fetched = new Map();
  const names = {arena: 'Arena', lapakwarga: 'Karya Warga'};

  function state(id) {
    if (!records.has(id)) records.set(id, {status: 'idle'});
    return records.get(id);
  }

  function fetchAsset(marker) {
    if (fetched.has(marker)) return fetched.get(marker);
    const css = marker.dataset.href;
    const node = document.createElement(css ? 'link' : 'script');
    if (css) {
      node.rel = 'stylesheet';
      node.href = css;
    } else {
      node.async = false;
      node.src = marker.dataset.src;
    }
    const promise = new Promise((resolve, reject) => {
      node.onload = resolve;
      node.onerror = () => {
        node.remove();
        fetched.delete(marker);
        reject(new Error('Asset failed to load'));
      };
    });
    fetched.set(marker, promise);
    marker.after(node);
    return promise;
  }

  async function start(id) {
    const record = state(id);
    if (record.status === 'loading' || record.status === 'ready') return;
    record.status = 'loading';
    try {
      const markers = [...document.querySelectorAll('template[data-feature68="' + id + '"]')];
      if (!markers.length) throw new Error('Missing feature assets');
      await Promise.all(markers.filter(marker => marker.dataset.href).map(fetchAsset));
      for (const marker of markers.filter(marker => marker.dataset.src)) await fetchAsset(marker);
      record.status = 'ready';
    } catch {
      record.status = 'error';
    }
    const C = window.PunkCore;
    if (C.S.curApp === id && String(C.S.user?.id || '') === record.owner) C.refresh();
  }

  function render(id, draw) {
    if (!Object.prototype.hasOwnProperty.call(names, id)) return draw();
    const record = state(id);
    if (record.status === 'ready') return draw();
    record.owner = String(window.PunkCore.S.user?.id || '');
    if (record.status === 'idle') start(id);
    return record.status === 'error'
      ? '<section class="rw"><p role="status">' + names[id] + ' belum termuat.</p><button class="btn b2" type="button" data-feature-retry68="' + id + '">Coba lagi</button></section>'
      : '<p class="load47" role="status">Menyiapkan ' + names[id] + '…</p>';
  }

  document.addEventListener('click', event => {
    const retry = event.target.closest('[data-feature-retry68]');
    const id = retry?.dataset.featureRetry68;
    const C = window.PunkCore;
    if (!C || !Object.prototype.hasOwnProperty.call(names, id) || C.S.curApp !== id || state(id).status !== 'error') return;
    start(id);
    C.refresh();
  });

  window.PunkFeature68 = {render};
})();
