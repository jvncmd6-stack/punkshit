(function () {
  var A = window.PunkArena = window.PunkArena || {};
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var OPTION_BTN_STYLE =
    'margin:0;height:auto;min-height:unset;width:100%;display:block;text-align:left;' +
    'padding:11px 13px;white-space:normal;line-height:1.35;overflow:visible;';

  var FISH_POOLS = {
    pinggir: [
      { key: 'lele_kaleng', name: 'Lele Kaleng Sarden', rarity: 'Common', weight: 0.8, price: 6 },
      { key: 'mujair_punk', name: 'Mujair Mohawk', rarity: 'Common', weight: 1.1, price: 7 },
      { key: 'nila_neon', name: 'Nila Neon', rarity: 'Common', weight: 1.3, price: 8 },
      { key: 'gabus_preman', name: 'Gabus Preman Kali', rarity: 'Uncommon', weight: 2.4, price: 12 }
    ],
    tengah: [
      { key: 'bawal_baja', name: 'Bawal Baja', rarity: 'Uncommon', weight: 3.1, price: 14 },
      { key: 'gurame_asap', name: 'Gurame Asap Sunda', rarity: 'Uncommon', weight: 3.8, price: 16 },
      { key: 'patin_emas', name: 'Patin Emas Cipaganti', rarity: 'Rare', weight: 5.5, price: 22 },
      { key: 'kakap_merah', name: 'Kakap Merah Karang', rarity: 'Rare', weight: 6.2, price: 24 },
      { key: 'arwana_super', name: 'Arwana Super Red', rarity: 'Epic', weight: 4.9, price: 32 }
    ],
    palung: [
      { key: 'pari_listrik', name: 'Pari Listrik Tegangan Tinggi', rarity: 'Epic', weight: 14.5, price: 34 },
      { key: 'hiu_martil', name: 'Hiu Martil Besi', rarity: 'Epic', weight: 28.0, price: 36 },
      { key: 'tuna_sirip_biru', name: 'Tuna Sirip Biru', rarity: 'Legendary', weight: 42.0, price: 42 },
      { key: 'oarfish_naga', name: 'Oarfish Naga Palung', rarity: 'Legendary', weight: 55.0, price: 45 },
      { key: 'coelacanth_purba', name: 'Coelacanth Purba', rarity: 'Mythic', weight: 68.0, price: 55 },
      { key: 'raja_lele_gaib', name: 'Raja Lele Penunggu Rawa', rarity: 'Mythic', weight: 77.7, price: 60 }
    ]
  };

  function renderChoiceBtn(act, attrName, attrVal, titleText, priceText, descText, extraStyle) {
    return (
      '<button class="btn b2" style="' + OPTION_BTN_STYLE + (extraStyle || '') + '" data-act="' + act + '" ' + attrName + '="' + attrVal + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px">' +
          '<b style="font-size:13px;line-height:1.25">' + titleText + '</b>' +
          '<span style="color:#FFD633;font-size:11px;font-weight:800;white-space:nowrap;flex-shrink:0">' + priceText + '</span>' +
        '</div>' +
        '<div style="font-size:11px;opacity:.78;font-weight:400;line-height:1.35;white-space:normal">' + descText + '</div>' +
      '</button>'
    );
  }

  // ==========================================
  // GAME 1: MANCING GALATAMA 2.0
  // ==========================================
  A.openFishing2 = function () {
    A.clearGameLoops();
    var left = A.state.fishQuota.left;
    var dis = left <= 0 ? 'opacity:.5;pointer-events:none;' : '';
    C.sheet(
      '<h2>Mancing Galatama</h2>' +
      '<p class="sub">Pilih spot memancing sesuai nyali. Makin dalam airnya, makin liar tarikan ikannya & makin mahal jualnya!</p>' +
      '<div id="fish-stage" style="background:linear-gradient(180deg,#0369A1,#0F172A);border:1px solid rgba(56,189,248,.35);border-radius:16px;padding:12px;margin:10px 0">' +
        '<div style="text-align:center;font-size:12px;color:#BAE6FD;margin-bottom:10px">Sisa Kail Hari Ini: <b>' + left + ' / ' + A.state.fishQuota.max + '</b></div>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          renderChoiceBtn('fish-cast', 'data-spot', 'pinggir', '🌿 Pinggir Kali · Mudah', '', 'Zona hijau lebar · Lele Kaleng, Mujair Mohawk, Gabus Preman', dis) +
          renderChoiceBtn('fish-cast', 'data-spot', 'tengah', '🌊 Tengah Danau · Sedang', '', 'Ikan mulai berontak · Gurame Asap, Patin Emas, Arwana Super Red', dis) +
          renderChoiceBtn('fish-cast', 'data-spot', 'palung', '🕳️ Palung Dalam · Sulit', '', 'Arus bawah air liar · Hiu Martil, Oarfish Naga, Raja Lele Gaib', dis + 'border-color:rgba(248,113,113,.45);') +
        '</div>' +
      '</div>' +
      '<div id="ar-res" style="font-size:13px;font-weight:700;color:var(--yel);min-height:20px"></div>'
    );
  };

  function startFishingTension(sessionId, difficulty, spot, previewFish) {
    var stage = document.getElementById('fish-stage');
    if (!stage) return;

    var diffBoost = spot === 'palung' ? 0.88 : spot === 'tengah' ? 0.58 : 0.32;
    var effDiff = Math.max(difficulty || 0.4, diffBoost);

    var barPos = 45;
    var zoneCenter = 50;
    var zoneWidth = Math.max(18, Math.round(44 - effDiff * 24));
    var catchProg = 26;
    var pulling = false;
    var finished = false;

    stage.innerHTML =
      '<div style="text-align:center;font-weight:900;color:#FFD633;margin-bottom:4px">⚡ TARIKAN BERAT! JAGA DI ZONA HIJAU!</div>' +
      '<div style="text-align:center;font-size:11px;color:#BAE6FD;margin-bottom:8px">Spot: <b>' + C.esc(spot.toUpperCase()) + '</b> · Progress: <b id="fish-prog-txt">26%</b></div>' +
      '<div style="height:10px;background:#1E293B;border-radius:99px;overflow:hidden;margin-bottom:12px">' +
        '<div id="fish-prog-bar" style="height:100%;width:26%;background:linear-gradient(90deg,#38BDF8,#34C759)"></div>' +
      '</div>' +
      '<div style="position:relative;height:26px;background:#0F172A;border:1px solid #38BDF8;border-radius:12px;overflow:hidden;margin-bottom:14px">' +
        '<div id="fish-zone" style="position:absolute;top:0;bottom:0;left:35%;width:' + zoneWidth + '%;background:rgba(52,199,89,.45);border-left:2px solid #4ADE80;border-right:2px solid #4ADE80"></div>' +
        '<div id="fish-needle" style="position:absolute;top:2px;bottom:2px;left:45%;width:9px;background:#FFD633;border-radius:4px;box-shadow:0 0 8px #FFD633"></div>' +
      '</div>' +
      '<button id="fish-pull-btn" class="btn" style="margin:0;user-select:none;-webkit-user-select:none">🎣 TAHAN / TAP TARIK KAIL</button>';

    var btn = document.getElementById('fish-pull-btn');
    if (btn) {
      btn.onpointerdown = function () { pulling = true; };
      btn.onpointerup = btn.onpointercancel = btn.onpointerleave = function () { pulling = false; };
    }

    var tick = 0;
    A.regInterval(async function () {
      if (finished) return;
      tick++;

      var erratic = spot === 'palung' ? Math.cos(tick * 0.17) * 9 : 0;
      zoneCenter = 50 + Math.sin(tick * (0.055 + effDiff * 0.055)) * 24 + erratic;
      var zoneLeft = Math.max(0, Math.min(100 - zoneWidth, zoneCenter - zoneWidth / 2));

      if (pulling) barPos += 2.75;
      else barPos -= (1.45 + effDiff * 0.95);
      barPos = Math.max(0, Math.min(100, barPos));

      var inZone = barPos >= zoneLeft && barPos <= (zoneLeft + zoneWidth);
      if (inZone) catchProg += 1.75;
      else catchProg -= (1.1 + effDiff * 0.7);

      var zEl = document.getElementById('fish-zone');
      var nEl = document.getElementById('fish-needle');
      var pBar = document.getElementById('fish-prog-bar');
      var pTxt = document.getElementById('fish-prog-txt');

      if (zEl) zEl.style.left = zoneLeft + '%';
      if (nEl) nEl.style.left = 'calc(' + barPos + '% - 4px)';
      if (pBar) pBar.style.width = Math.max(0, Math.min(100, catchProg)) + '%';
      if (pTxt) pTxt.textContent = Math.max(0, Math.min(100, Math.round(catchProg))) + '%';

      if (catchProg >= 100 || catchProg <= 0) {
        finished = true;
        A.clearGameLoops();
        var caught = catchProg >= 100;
        stage.innerHTML = '<div style="text-align:center">' + (caught ? '🎉 Strike! Mengangkat tangkapan ke darat...' : '💨 Senar kendur, ikan kabur ke dalam air...') + '</div>';
        try {
          var res = await API.post('/api/arena/session/finish', {
            sessionId: sessionId,
            result: { caught: caught, spot: spot, suggestedSpecies: previewFish }
          });
          if (res.user) S.user = res.user;
          document.getElementById('ar-res').textContent = res.resultText;
          C.notify('PUNKSHIT', 'Mancing Galatama', res.resultText);
          await A.loadArenaState(true);
        } catch (err) {
          document.getElementById('ar-res').textContent = err.message;
        }
      }
    }, 50);
  }

  A.startFishingCast = async function (spot) {
    var stage = document.getElementById('fish-stage');
    var out = document.getElementById('ar-res');
    if (!stage) return;

    if(A.state.fishQuota.left<=0)return;
    var pool = FISH_POOLS[spot] || FISH_POOLS.pinggir;
    var previewFish = pool[Math.floor(Math.random() * pool.length)];

    stage.innerHTML = '<div style="text-align:center"><div style="font-size:34px;margin:10px 0">🌊🪝</div><div>Melempar kail ke area <b>' + C.esc(spot.toUpperCase()) + '</b>...</div></div>';
    out.textContent = '';

    try {
      var ses = await API.post('/api/arena/session/start', { game: 'fish', mode: spot });
      stage.innerHTML =
        '<div style="text-align:center">' +
          '<div style="font-size:38px;animation:pulse 1s infinite">🔴</div>' +
          '<div style="margin-top:6px;font-weight:700">Pelampung bergetar...</div>' +
          '<small style="color:#BAE6FD">' + C.esc(ses.rarityHint || ('Aura tangkapan: ' + previewFish.rarity)) + '</small>' +
        '</div>';

      A.regTimeout(function () {
        startFishingTension(ses.sessionId, ses.tensionDifficulty || 0.5, spot, previewFish);
      }, ses.biteDelayMs || 1800);
    } catch (err) {
      stage.innerHTML = '<div style="color:#FCA5A5;text-align:center">' + C.esc(err.message) + '</div>';
    }
  };

  // ==========================================
})();
