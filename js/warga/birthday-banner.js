(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var bdayState = {
    checked: false,
    isBirthdayToday: false,
    alreadyClaimed: false,
    rewardPsc: 150
  };

  let key50='',refresh50=0;
  const identity50=()=>[S.user?.id,S.user?.birthday,new Date(Date.now()+25200000).toISOString().slice(0,10)].join('|');
  async function checkBirthdayOnce() {
    const key=identity50();
    if(key!==key50||Date.now()-refresh50>60000){
      key50=key;refresh50=Date.now();bdayState.checked=false;bdayState.isBirthdayToday=false;
    }
    if (bdayState.checked || !S.user) return;
    bdayState.checked = true;
    try {
      var res = await API.get('/api/birthday/status');
      if(key!==identity50())return;
      bdayState.isBirthdayToday = Boolean(res.isBirthdayToday);
      bdayState.alreadyClaimed = Boolean(res.alreadyClaimed);
      bdayState.rewardPsc = res.rewardPsc || 150;
      var slot = document.getElementById('wg-bday-banner');
      if (slot) slot.innerHTML = renderBirthdayBannerHtml();
    } catch (_) {
      if(key===key50)bdayState.checked=false;
    }
  }

  function renderBirthdayBannerHtml() {
    if (!bdayState.isBirthdayToday) return '';

    var actionBtn = bdayState.alreadyClaimed
      ? '<span class="pill" style="opacity:.75">HADIAH SUDAH MASUK</span>'
      : '<button class="pill" style="background:#FFD63333;color:#FFD633" data-act="wg-bday-claim">KLAIM +' + bdayState.rewardPsc + ' PSC</button>';

    return (
      '<div class="grp" style="margin-bottom:14px;background:linear-gradient(135deg,#f59e0b33,#ec489922);border:1px solid rgba(251,191,36,.45)">' +
        '<div class="rw">' +
          '<div>' +
            '<b>🎂 HAPPY BIRTHDAY, ' + C.esc(S.user ? S.user.name : 'WARGA') + '!</b>' +
            '<small>'+(bdayState.alreadyClaimed?'Lihat rincian hadiah di Dompet.':'Otomatis mulai 08.00 WIB · 150 PSC + 5 Cred')+'</small>' +
          '</div>' +
          actionBtn +
        '</div>' +
      '</div>'
    );
  }

  window.renderBirthdayBannerSlot = function () {
    checkBirthdayOnce();
    return '<div id="wg-bday-banner">' + renderBirthdayBannerHtml() + '</div>';
  };

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act="wg-bday-claim"]');
    if (!t) return;
    t.disabled = true;
    const buyer=S.user?.id;
    try {
      var res = await API.post('/api/birthday/claim', {});
      if(buyer!==S.user?.id)return;
      if (res.user) S.user = res.user;
      bdayState.alreadyClaimed = true;
      var slot = document.getElementById('wg-bday-banner');
      if (slot) slot.innerHTML = renderBirthdayBannerHtml();
      C.refresh();
      C.notify('PUNKSHIT', 'Kado Ulang Tahun!', res.message);
    } catch (err) {
      if(buyer!==S.user?.id)return;
      bdayState.checked=false;checkBirthdayOnce();
      t.disabled = false;
      C.notify('PUNKSHIT', 'Info', err.message);
    }
  });
})();
