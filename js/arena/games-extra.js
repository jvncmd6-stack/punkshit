(function () {
  var A = window.PunkArena = window.PunkArena || {};
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  async function startMemoryTier(tier) {
    A.clearGameLoops();
    var pairCount = tier === 'hard' ? 10 : tier === 'medium' ? 8 : 6;
    var cols = tier === 'easy' ? 3 : 4;

    C.sheet(
      '<h2>Memory Rush (' + pairCount + ' Pasang)</h2>' +
      '<p class="sub">Cocokkan semua <b>' + pairCount + ' pasang</b> kartu sehemat langkah mungkin!</p>' +
      '<div style="display:flex;justify-content:space-between;font-weight:800;margin:6px 0">' +
        '<span>Langkah: <b id="mem-moves" style="color:#FFD633">0</b></span>' +
        '<span>Cocok: <b id="mem-pairs" style="color:#4ADE80">0 / ' + pairCount + '</b></span>' +
      '</div>' +
      '<div id="mem-grid" style="display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:6px;margin:8px 0"></div>' +
      '<div id="ar-res" style="font-size:13px;font-weight:700;color:var(--yel)"></div>'
    );

    var board=document.getElementById('mem-grid');
    var ses;
    try {
      ses = await API.post('/api/arena/session/start', { game: 'memory', mode: tier });
    } catch (e) {
      document.getElementById('ar-res').textContent = e.message;
      return;
    }

    var allIcons = ['🎸', '🔥', '👑', '⚡', '🎣', '🎟️', '🕹️', '💀', '🛹', '📼'];
    var icons = allIcons.slice(0, pairCount);
    var deck = icons.concat(icons);
    for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
    var flipped = [];
    var matched = 0;
    var moves = 0;
    var lock = false;
    var grid = document.getElementById('mem-grid');

    if(!grid||grid!==board)return;
    deck.forEach(function (sym) {
      var card = document.createElement('button');
      card.className = 'btn b2';
      card.style.cssText = 'margin:0;height:52px;font-size:21px;padding:0;display:grid;place-items:center';
      card.textContent = '◆';
      card.onclick = async function () {
        if (lock || card.dataset.open === '1') return;
        card.dataset.open = '1';
        card.textContent = sym;
        flipped.push({ el: card, sym: sym });

        if (flipped.length === 2) {
          moves++;
          document.getElementById('mem-moves').textContent = moves;
          if (flipped[0].sym === flipped[1].sym) {
            matched++;
            document.getElementById('mem-pairs').textContent = matched + ' / ' + pairCount;
            flipped = [];
            if (matched === pairCount) {
              var baseScore = pairCount * 45;
              var score = Math.max(60, baseScore - moves * 9);
              document.getElementById('ar-res').textContent = 'Selesai dalam ' + moves + ' langkah! Mengirim skor...';
              try {
                var res = await API.post('/api/arena/session/finish', { sessionId: ses.sessionId, result: { score: score, moves: moves, tier: tier } });
                if (res.user) S.user = res.user;
                document.getElementById('ar-res').textContent = res.resultText;
                C.notify('PUNKSHIT', 'Memory Rush', res.resultText);
                await A.loadArenaState(true);
              } catch (err) {
                document.getElementById('ar-res').textContent = err.message;
              }
            }
          } else {
            lock = true;
            A.regTimeout(function () {
              flipped[0].el.textContent = '◆';
              flipped[1].el.textContent = '◆';
              flipped[0].el.dataset.open = '0';
              flipped[1].el.dataset.open = '0';
              flipped = [];
              lock = false;
            }, 500);
          }
        }
      };
      grid.appendChild(card);
    });
  }

  document.addEventListener('click',e=>{
    if(e.target.closest('[data-act="mem-tier"]'))startMemoryTier('easy');
  });
})();
