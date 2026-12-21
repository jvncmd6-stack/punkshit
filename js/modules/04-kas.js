(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  // Keep the same key when retrying the same form after an interrupted request.
  C.checkoutId = function(button,values) {
    const signature=JSON.stringify([S.user?.id,...values]);
    if(button.pending35?.signature!==signature){
      const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
      button.pending35={signature,id};
    }
    return button.pending35.id;
  };

  var txHistory = [];
  var txLoaded = false,owner=null,seq=0,notice='';
  function source55(type){
    const key=String(type||'').toLowerCase();
    if(/gift/.test(key))return ['Hadiah','gift'];
    if(/post|letter/.test(key))return ['Surat','letter'];
    if(/arena|fish|memory|claw|quiz/.test(key))return ['Arena','arena'];
    if(/warga|market|buy|seller|commission/.test(key))return ['Lapak','lapak'];
    if(/sawer|transfer/.test(key))return ['Bagikan PSC',''];
    if(/birthday|event|snow/.test(key))return ['Kalender & acara','event'];
    return ['Saldo & aktivitas',''];
  }
  function sourceLink55(key){
    if(key==='gift')return '<button type="button" data-open-gift-studio>Buka Hadiah</button>';
    if(key==='letter')return '<button type="button" data-open-post-office>Buka Kotak</button>';
    return key?'<button type="button" data-act="app" data-id="'+key+'">Buka fitur terkait</button>':'';
  }
  function ownerKey(){return S.user?.id??S.user?.telegram_id??S.user?.username??null}

  function renderKas() {
    var u = S.user || {};
    if(owner!==ownerKey()){owner=ownerKey();txLoaded=false;txHistory=[];seq++}
    if (!txLoaded) loadTransactions();

    return (
      '<div class="wallet35"><small>DOMPET &nbsp; / &nbsp; Saldo tersedia</small><strong>' + Number(u.psc||0).toLocaleString('id-ID') + ' PSC</strong><small>' + C.esc(u.name||'Warga') + '</small></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">' +
        '<button class="btn" style="margin-top:0" data-act="kas-sawer-sheet">Bagikan PSC</button>' +
        '<button class="btn b2" style="margin-top:0" data-act="kas-refresh">Perbarui</button>' +
      '</div>' +


      (txHistory.length?'<div class="flow42">'+[true,false].map(plus=>'<div><small>'+(plus?'Masuk':'Keluar')+' · '+txHistory.length+' transaksi terakhir</small><b>'+txHistory.reduce((sum,t)=>sum+Math.max(0,(plus?1:-1)*(Number(t.amount)||0)),0).toLocaleString('id-ID')+' PSC</b></div>').join('')+'</div>':'')+
      '<h3 class="gh">Riwayat transaksi</h3><p class="economyLedgerHint55">Ketuk transaksi untuk melihat sumber, status dan referensi. Riwayat ini hanya berisi transaksi yang sudah tercatat.</p>' +
      '<div class="filters4" data-fin4><button aria-pressed="true" data-kind="all">Semua</button><button aria-pressed="false" data-kind="in">Masuk</button><button aria-pressed="false" data-kind="out">Keluar</button></div>'+
      '<div class="grp" data-ledger4>' +
        (notice ? '<div class="rw '+(notice.startsWith('Memuat')?'load47':'')+'" role="status">'+notice+'</div>' : txHistory.length
          ? txHistory.map(function (tx) {
              var isPlus = Number(tx.amount) >= 0;
              var sign = isPlus ? '+' : '';
              var col = isPlus ? '#6df0a0' : '#ff857d';
              var source=source55(tx.type);
              var time = new Date(tx.createdAt).toLocaleString('id-ID', { timeZone:'Asia/Jakarta',day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
              return (
                '<details class="receipt47" data-flow="'+(isPlus?'in':'out')+'"><summary class="rw tx35">' +
                  '<div><b>' + C.esc(tx.note || tx.type) + '</b><small>' + C.esc(source[0]) + ' · ' + time + ' WIB' + '</small></div>' +
                  '<b style="color:' + col + ';font-size:14px">' + sign + Number(tx.amount).toLocaleString('id-ID') + ' PSC</b>' +
                '</summary><div><b>'+(isPlus?'PSC masuk':'PSC keluar')+' · Tercatat</b><br>Sumber: '+C.esc(source[0])+'<br>Referensi ledger '+C.esc(String(tx.id))+'<br>'+new Date(tx.createdAt).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB'+sourceLink55(source[1])+'</div></details>'
              );
            }).join('')
          : '<div class="rw"><small>Belum ada transaksi PSC.</small></div>') +
      '</div><p hidden data-finempty>Belum ada transaksi di kategori ini.</p>'
    );
  }

  async function loadTransactions() {
    const current=++seq;
    txLoaded=true;notice='Memuat riwayat…';txHistory=[];
    try{
      const result=await API.get('/api/wallet/history');
      if(current!==seq||owner!==ownerKey())return;
      if(!Array.isArray(result.transactions))throw new Error();
      txHistory=result.transactions;
      notice='';
    }catch(e){if(current===seq)notice='Riwayat belum bisa dimuat. Tekan Perbarui.'}
    if(current===seq&&S.curApp==='kas')C.refresh();
  }

  function openSawerSheet() {
    C.sheet(
      '<h2>Bagikan PSC</h2>' +
      '<p class="sub">Pembagian PSC akan diumumkan di grup beserta tombol klaim.</p>' +

      '<label>JUMLAH PSC (SALDO: ' + (S.user.psc || 0) + ' PSC)</label>' +
      '<input id="sw-amt" type="number" min="10" max="10000" placeholder="mis. 150">' +

      '<label>KUOTA PENERIMA (WARGA)</label>' +
      '<input id="sw-quota" type="number" min="1" max="50" value="5">' +

      '<label>METODE PEMBAGIAN</label>' +
      '<div class="chips" id="sw-mode">' +
        '<button type="button" class="chip on" data-act="kas-sw-mode" data-val="equal">⚖️ Bagi Rata</button>' +
        '<button type="button" class="chip" data-act="kas-sw-mode" data-val="random">🎲 Bagi Acak</button>' +
      '</div>' +

      '<label>PESAN TAMBAHAN (OPSIONAL)</label>' +
      '<input id="sw-msg" maxlength="70" placeholder="mis. Rezeki tongkrongan, sikat bareng!">' +

      '<button class="btn" data-act="kas-sw-submit">BAGIKAN KE GRUP</button>'
    );
  }

  C.Views.kas = renderKas;

  if (window.__punkKasBound) return;
  window.__punkKasBound = true;

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'kas-sawer-sheet') {
      openSawerSheet();
    } else if (act === 'kas-sw-mode') {
      document.querySelectorAll('#sw-mode .chip').forEach(function (c) { c.classList.remove('on'); });
      t.classList.add('on');
    } else if (act === 'kas-refresh') {
      txLoaded = false;
      await C.sync(true);
      C.refresh();
    } else if (act === 'kas-sw-submit') {
      var amount = Math.floor(Number(document.getElementById('sw-amt').value));
      var quota = Math.floor(Number(document.getElementById('sw-quota').value));
      var msg = (document.getElementById('sw-msg').value || '').trim();
      var modeEl = document.querySelector('#sw-mode .chip.on');
      var mode = modeEl ? modeEl.getAttribute('data-val') : 'equal';

      if (!amount || amount < 10) {
        C.notify('PUNKSHIT', 'Cek Nominal', 'Minimal saweran 10 PSC ya cuy.');
        return;
      }
      if (!quota || quota < 1 || quota > amount) {
        C.notify('PUNKSHIT', 'Cek Kuota', 'Kuota penerima minimal 1 dan maksimal sama dengan total PSC.');
        return;
      }
      if (amount > (S.user.psc || 0)) {
        C.notify('PUNKSHIT', 'Saldo Belum Cukup', 'Saldo PSC lo belum cukup buat nominal segitu cuy, coba turunin dikit.');
        return;
      }

      if(!confirm('Bagikan '+amount+' PSC untuk '+quota+' penerima di grup dengan pembagian '+(mode==='equal'?'rata':'acak')+'?'))return;
      t.disabled = true;
      t.textContent = 'Memproses…';
      try {
        var res = await API.post('/api/sawer', {
          requestId: C.checkoutId(t,[amount,quota,mode,msg]),
          amount: amount,
          quota: quota,
          mode: mode,
          message: msg
        });
        S.user = res.user;
        txLoaded = false;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', '→ Grup Punkshit', 'Rezeki meluncur! Saweran ' + amount + ' PSC udah dilempar ke grup.');
      } catch (err) {
        t.disabled = false;
        t.textContent = 'BAGIKAN KE GRUP';
        C.notify('PUNKSHIT', 'Gagal Sawer', err.message);
      }
    }
  });
})();
