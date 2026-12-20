(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var eventFilter = 'ALL';

  function getFutureDateStr(days) {
    var d = new Date(Date.now() + days * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function getTodayBdayWarga() {
    var now = new Date(Date.now()+7*3600000);
    var dd = String(now.getUTCDate()).padStart(2, '0');
    var mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    var todayTag = dd + '-' + mm;
    return (S.onlineUsers || []).filter(function (w) {
      return w.birthday === todayTag;
    });
  }

  // Komponen Terpadu Time Capsule (dipakai oleh Kalender & Museum)
  function renderCapsuleForm(prefix) {
    var minDate = getFutureDateStr(1);
    return (
      '<div class="grp" style="margin-bottom:14px">' +
        '<div class="rw"><div><b>Kapsul waktu</b><small>Simpan pesan atau harapan buat diri sendiri maupun tongkrongan. PUNKSHIT bakal ngingetin pas tanggalnya tiba!</small></div></div>' +
      '</div>' +
      '<label>PILIH DURASI CEPAT ATAU TANGGAL BUKA</label>' +
      '<div class="chips" style="margin-bottom:8px">' +
        '<button type="button" class="chip" data-act="tc-preset" data-prefix="' + prefix + '" data-days="7">+7 Hari</button>' +
        '<button type="button" class="chip" data-act="tc-preset" data-prefix="' + prefix + '" data-days="30">+30 Hari</button>' +
        '<button type="button" class="chip" data-act="tc-preset" data-prefix="' + prefix + '" data-days="180">+6 Bulan</button>' +
        '<button type="button" class="chip" data-act="tc-preset" data-prefix="' + prefix + '" data-days="365">+1 Tahun</button>' +
      '</div>' +
      '<input id="' + prefix + '-tc-date" type="date" min="' + minDate + '" value="' + getFutureDateStr(30) + '">' +
      '<label>PESAN UNTUK MASA DEPAN</label>' +
      '<textarea id="' + prefix + '-tc-msg" maxlength="300" placeholder="Semoga pas kapsul ini kebuka, semua target tahun ini udah tercapai..."></textarea>' +
      '<button class="btn" data-act="tc-save" data-prefix="' + prefix + '">🔒 KUNCI KAPSUL WAKTU</button>'
    );
  }

  let offset42=0;
  document.addEventListener('click',e=>{
    const day=e.target.closest('[data-day42]');
    if(day){
      const box=day.closest('.month42');
      box.querySelectorAll('[data-day42]').forEach(x=>x.setAttribute('aria-pressed',String(x===day)));
      box.querySelector('p').textContent=day.dataset.day42+' · '+day.dataset.label;
    }
    const b=e.target.closest('[data-month42]');
    if(!b||S.curApp!=='event')return;
    offset42=b.dataset.month42==='0'?0:offset42+Number(b.dataset.month42);
    C.refresh();
  });
  // Drafts only. Never mixed with S.events, registration, rewards or scheduled messages.
  const slate46=[
    [1,1,1,'New Chapter','Segel surat untuk diri sendiri. Tentukan tanggal saat lu ingin membacanya lagi.'],
    [2,14,14,'Love Actually','Kirim cokelat atau surat pengagum rahasia ke warga yang bersedia.'],
    [3,10,11,'Pulang','Tulis pesan saling memaafkan atau bagikan THR PSC secara sukarela.'],
    [3,14,14,'Return the Favor','Balas perhatian saat Valentine dengan kartu atau kado pilihan lu.'],
    [4,1,1,'Trust Issues','Ikuti lelucon dalam permainan dan pecahkan petunjuk detektif.'],
    [4,14,14,'Single Society','Ikut pencocokan acak atas persetujuan bersama, lalu main berdua.'],
    [5,20,20,'520','Titip pengakuan perasaan tanpa nama melalui pesan yang dimoderasi.'],
    [6,8,8,'Partners in Crime','Tantang sahabat menyelesaikan satu misi Duo bersama.'],
    [7,30,30,'The Friendship Club','Rancang gelang virtual dan tukarkan dengan teman.'],
    [8,1,1,'For Her','Pilih kado kecil dan tulis satu hal yang lu hargai dari dia.'],
    [8,17,17,'Pesta Warga','Ikuti lomba antarpengguna untuk merayakan kemerdekaan.'],
    [9,1,1,'Dear Someone','Kirim surat untuk seseorang yang sudah lama ingin lu sapa.'],
    [10,3,3,'For Him','Tulis surat apresiasi dan sertakan hadiah pilihan lu.'],
    [10,31,31,'After Midnight','Jelajahi pintu trick or treat, pecahkan misteri dan kumpulkan suvenir.'],
    [11,11,11,'One Is Enough','Main solo di festival jomlo dan jelajahi diskon Lapak.'],
    [12,3,3,'Heather','Pilih sweater virtual untuk ditukar dengan teman.'],
    [12,24,31,'December Afterglow','Rakit snowman, jepit Polaroid, lalu titip kado atau surat Natal.'],
    [12,31,31,'Before We Leave','Buka rekap pribadi setahun dan pilih sendiri kenangan yang mau dibagikan.']
  ];
  function plans46(month){
    const months=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const row=([m,a,b,title,body])=>'<details><summary><time>'+a+(a===b?'':'–'+b)+' '+months[m-1]+'</time><b>'+title+'</b></summary><p>'+body+'</p></details>';
    const picked=month?slate46.filter(x=>x[0]===month):slate46.slice(0,1);
    return '<section class="plans46"><div class="heading46"><h3>Ide acara 2027</h3><small>USULAN</small></div><p>Pilih judul untuk lihat aktivitas. Jadwal resmi dan pendaftaran ada di Agenda Markas.</p><div>'+picked.map(row).join('')+'</div><details class="full46"><summary>Lihat 18 ide sepanjang tahun</summary>'+slate46.map(row).join('')+'</details></section>';
  }
  function renderKalender() {
    var u = S.user || {};
    const now=Date.now();
    const epoch=t=>!t?0:Number.isFinite(Number(t))?Number(t)*(Number(t)<1e11?1000:1):Date.parse(t)||0;
    const ended=e=>/ended|closed|archived/i.test(e.status||'')||!!epoch(e.endsAt||e.startsAt)&&epoch(e.endsAt||e.startsAt)<now;
    const events=(S.events||[]).filter(e=>e&&!e.cancelled&&!/draft|cancel/i.test(e.status||''))
      .filter(e=>ended(e)===(eventFilter==='PAST'))
      .sort((a,b)=>((epoch(a.startsAt)||Infinity)-(epoch(b.startsAt)||Infinity))*(eventFilter==='PAST'?-1:1));
    const today=new Date(now+7*3600000),year=today.getUTCFullYear();
    const stamps=[[0,1,'Tahun Baru'],[7,17,'Kemerdekaan RI'],[11,25,'Natal']];
    const holidays=[year,year+1].flatMap(y=>stamps.map(([m,d,t])=>[Date.UTC(y,m,d)-7*3600000,t]))
      .filter(([time])=>time+86400000>now).slice(0,2);
    const calendar='<section class="dates4"><small>Tanggal penting · WIB</small>'+holidays.map(([time,t])=>
      '<div><strong>'+t+'</strong><span>'+new Date(time).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',year:'numeric'})+'</span></div>').join('')+'</section>';
    const month=new Date(Date.UTC(year,today.getUTCMonth()+offset42,1));
    const y=month.getUTCFullYear(),m=month.getUTCMonth();
    const cells=Array.from({length:new Date(Date.UTC(y,m+1,0)).getUTCDate()},(_,k)=>{
      const d=k+1,midnight=Date.UTC(y,m,k+1)-25200000;
      const dayEvents=(S.events||[]).filter(e=>e&&!e.cancelled&&!/draft|cancel/i.test(e.status||'')&&epoch(e.startsAt)>=midnight&&epoch(e.startsAt)<midnight+86400000);
      const names=stamps.filter(([mm,dd])=>mm===m&&dd===d).map(r=>r[2]).concat(dayEvents.map(e=>e.title));
      const winter=midnight>=Date.parse('2026-12-23T17:00Z')&&midnight<Date.parse('2027-01-01T17:00Z');
      if(winter)names.push('December Afterglow');
      const idea=y===2027?slate46.filter(([mo,a,b])=>mo===m+1&&d>=a&&d<=b):[];
      const marked=names.length;
      idea.forEach(row=>names.push('Usulan · '+row[3]));
      return '<button data-day42="'+d+'" '+(now>=midnight&&now<midnight+86400000?'aria-current="date" ':'')+'data-label="'+C.esc(names.join(' · ')||'Belum ada agenda tercatat')+'" class="'+((marked?'marked ':'')+(idea.length?'idea46':''))+'">'+d+'</button>';
    }).join('');
    const monthGrid='<div class="month42"><div><button data-month42="-1" aria-label="Bulan sebelumnya">‹</button><b>'+month.toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'UTC'})+'</b><button data-month42="0">Hari ini</button><button data-month42="1" aria-label="Bulan berikutnya">›</button></div>'+
    '<div class="days42">'+['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat((month.getUTCDay()+6)%7)+cells+'</div><p role="status">Pilih tanggal · Emas untuk agenda dan hari penting'+(y===2027?' · Biru untuk usulan':'')+'</p></div>';
    var bdayToday = getTodayBdayWarga();

    var bdayCelebration = bdayToday.length
      ? '<div class="grp" style="margin-bottom:14px;border:1px solid rgba(255,214,51,.35);background:linear-gradient(135deg,#FFD63322,#101827)">' +
          '<div class="rw">' +
            '<div>' +
              '<b style="color:#FFD633">🎉 Lagi Ultah Hari Ini!</b>' +
              '<small>' + bdayToday.map(function (w) { return C.esc(w.name); }).join(', ') + ' — yuk kasih ucapan di grup!</small>' +
            '</div>' +
            '<span style="font-size:22px">🥳</span>' +
          '</div>' +
        '</div>'
      : '';

    var filteredEvents = events.filter(function (ev) {
      if (eventFilter === 'ALL') return true;
      var tp = (ev.type || '').toUpperCase();
      if (eventFilter === 'MABAR') return /MABAR|OS|VOICE|GAME|EVENT/.test(tp);
      if (eventFilter === 'AWARD') return /AWARD|GIVEAWAY|LOMBA/.test(tp);
      return true;
    });

    var filterChips =
      '<div class="chips filters43">' +
        '<button class="chip' + (eventFilter === 'ALL' ? ' on' : '') + '" data-act="kl-filter" data-val="ALL">Mendatang</button>' +
        '<button class="chip' + (eventFilter === 'MABAR' ? ' on' : '') + '" data-act="kl-filter" data-val="MABAR">Mabar</button>' +
        '<button class="chip' + (eventFilter === 'AWARD' ? ' on' : '') + '" data-act="kl-filter" data-val="AWARD">Lomba & hadiah</button>' +
      '<button class="chip' + (eventFilter === 'PAST' ? ' on' : '') + '" data-act="kl-filter" data-val="PAST">Selesai</button>'+
      '</div>';

    return (
      monthGrid+(y===2026&&m===11||y===2027&&m===0?'<button class="headline42 season42" data-w41="snow"><small>24 DES 2026 — 1 JAN 2027</small>December Afterglow ›</button>':'')+calendar+'<div class="link4"><button data-open-event-center>Acara warga ›</button><button data-open-festival>Kompetisi</button></div>'+
      bdayCelebration +
      '<div class="grp birth43">' +
        '<div class="rw">' +
          '<div>' +
            '<b>Ulang tahun</b>' +
            '<small>' + (u.birthday ? C.esc(u.birthday) + ' · Perayaan otomatis' : 'Atur kalau ingin dirayakan bersama warga.') + '</small>' +
          '</div>' +
          '<button class="pill" data-act="kl-bday-sheet">' + (u.birthday ? 'Ubah' : 'Atur tanggal') + '</button>' +
        '</div>' +
      '</div>' +

      '<h3 class="gh agenda43">Agenda Markas <small>'+filteredEvents.length+' acara</small></h3>' +
      filterChips +
      '<div class="grp">' +
        (filteredEvents.length
          ? filteredEvents.map(function (ev) {
              var isJoined = Boolean(ev.joined);
              return (
                '<div class="rw event35" style="flex-direction:column;align-items:flex-start">' +
                  '<div style="display:flex;justify-content:space-between;width:100%;align-items:center">' +
                    '<b style="font-size:15px">' + C.esc(ev.title) + '</b>' +
                    '<span class="role-tag" style="background:#5AC8FA33;color:#8FC7FF">' + C.esc(ev.type || 'EVENT') + '</span>' +
                  '</div>' +
                  '<small style="margin-top:4px">' + C.esc(ev.dateText||(epoch(ev.startsAt)?new Date(epoch(ev.startsAt)).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB':'Jadwal menyusul')) + ' · ' + (ev.rsvpCount || 0) + ' warga</small>' +
                  (ev.description ? '<div style="font-size:13.5px;margin:6px 0;color:#dbe4f6">' + C.esc(ev.description) + '</div>' : '') +
                  '<div style="display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:6px">' +
                    '<small style="color:var(--yel)">' + C.esc(ev.rewardText || '') + '</small>' +
                    '<button class="pill" style="' + (isJoined ? '' : 'background:#34C759;color:#000;font-weight:800') + '" data-act="kl-rsvp" data-id="' + C.esc(ev.id) + '"' + (ended(ev)||isJoined ? ' disabled' : '') + '>' + (ended(ev)?'Selesai':isJoined?'Terdaftar':'Ikut acara') + '</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('')
          : '<div class="empty43"><b>Belum ada acara di sini</b><button data-open-event-center>Lihat acara warga ↗</button></div>') +
      '</div>'+(y===2027?plans46(m+1):y===2026?plans46(0):'')
    );
  }

  function renderKapsul() {
    return renderCapsuleForm('kl');
  }

  function openBirthdaySheet() {
    C.sheet(
      '<h2>Ulang tahun</h2>' +
      '<p class="sub">Opsional & sukarela. Pas hari H, <i>PUNKSHIT</i> bakal ngucapin selamat ulang tahun dan ngirim bonus PSC ke dompet lo.</p>' +
      '<label>TANGGAL ULANG TAHUN (DD-MM)</label>' +
      '<input id="bd-val" placeholder="contoh: 17-08" maxlength="5" value="' + C.esc((S.user && S.user.birthday) || '') + '">' +
      '<button class="btn" data-act="kl-bday-save">Simpan tanggal</button>'
    );
  }

  C.renderCapsuleForm = renderCapsuleForm;
  C.Views.event = renderKalender;
  C.Views.kapsul = renderKapsul;

  if (window.__punkKalenderBound) return;
  window.__punkKalenderBound = true;

  document.addEventListener('click', async function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var act = t.getAttribute('data-act');

    if (act === 'kl-filter') {
      eventFilter = t.getAttribute('data-val') || 'ALL';
      C.refresh();
    } else if (act === 'kl-bday-sheet') {
      openBirthdaySheet();
    } else if (act === 'kl-bday-save') {
      var val = (document.getElementById('bd-val').value || '').trim();
      if (!/^\d{2}-\d{2}$/.test(val)) {
        C.notify('PUNKSHIT', 'Cek Format Tanggal', 'Gunakan format DD-MM ya cuy, contoh: 24-11');
        return;
      }
      t.disabled = true;
      try {
        var res = await API.post('/api/profile/birthday', { birthday: val });
        S.user = res.user;
        C.shut();
        C.refresh();
        C.notify('PUNKSHIT', 'Birthday Club 🎂', 'Sip, tanggal ultah ' + val + ' udah dicatat rapi!');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      }
    } else if (act === 'kl-rsvp') {
      var id = t.getAttribute('data-id');
      t.disabled = true;
      try {
        var rRes = await API.post('/api/events/rsvp', { eventId: id });
        if (rRes.events) S.events = rRes.events;
        C.refresh();
        C.notify('PUNKSHIT', 'RSVP Tercatat 🙌', 'Mantap! Nama lo udah masuk daftar peserta event.');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info Event', err.message);
      }
    } else if (act === 'tc-preset') {
      var pref = t.getAttribute('data-prefix') || 'kl';
      var days = Number(t.getAttribute('data-days')) || 30;
      var dateInp = document.getElementById(pref + '-tc-date');
      if (dateInp) dateInp.value = getFutureDateStr(days);
    } else if (act === 'tc-save') {
      var pfx = t.getAttribute('data-prefix') || 'kl';
      var dtEl = document.getElementById(pfx + '-tc-date');
      var msgEl = document.getElementById(pfx + '-tc-msg');
      var dt = dtEl ? dtEl.value.trim() : '';
      var msg = msgEl ? msgEl.value.trim() : '';
      if (!dt || msg.length < 5) {
        C.notify('PUNKSHIT', 'Cek Isian', 'Pilih tanggal buka dan tulis pesan minimal 5 huruf ya cuy.');
        return;
      }
      t.disabled = true;
      try {
        await API.post('/api/capsule', { unlockDate: dt, message: msg });
        if (msgEl) msgEl.value = '';
        C.notify('PUNKSHIT', 'Kapsul Terkunci 🔒', 'Sip, pesan masa depan lo dikunci aman sampai ' + dt + '!');
      } catch (err) {
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      } finally {
        t.disabled = false;
      }
    }
  });
})();
