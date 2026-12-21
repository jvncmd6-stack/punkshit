(function () {
  var C = window.PunkCore;
  var API = window.PunkAPI;
  var S = C.S;

  var eventFilter = 'ALL';

  function getFutureDateStr(days) {
    var d = new Date(Date.now() + days * 86400000 + 7 * 3600000);
    return d.toISOString().slice(0, 10);
  }

  let club=null,lastClub=0,waiting='',generation=0;
  function loadClub(){
    const id=String(S.user?.id||'');
    if(!id||!API?.get||waiting===id||club?.owner===id&&Date.now()-lastClub<60000)return;
    waiting=id;const g=++generation;
    Promise.resolve().then(()=>API.get('/api/birthday/calendar')).then(r=>{
      if(g!==generation||r?.owner!==id||String(S.user?.id)!==id)return;
      club=r;lastClub=Date.now();
      if(S.curApp==='event')C.refresh();
    }).catch(()=>{if(g===generation&&S.curApp==='event'){
      const wait=document.querySelector?.('.party50 p');if(wait)wait.textContent='Kalender belum sinkron. Buka lagi untuk mencoba ulang.';
    }}).finally(()=>{if(g===generation)waiting=''});
  }
  window.addEventListener?.('pulse47',()=>{if(S.curApp==='event')loadClub()});
  let event53={owner:'',items:[],at:0},loading53=''
  function loadEvents53(force=false){
   const id=String(S.user?.id||'')
   if(!id||loading53===id||!force&&event53.owner===id&&Date.now()-event53.at<60000)return
   loading53=id
   Promise.resolve().then(()=>API.get('/api/community/events')).then(r=>{
    if(String(S.user?.id)!==id)return
    event53={owner:id,items:Array.isArray(r.events)?r.events.filter(e=>Number.isSafeInteger(e.id)&&Number.isFinite(e.startsAt)&&!['cancelled'].includes(e.phase)).map(e=>({...e,type:({gaming:'MABAR',creative:'LOMBA',hangout:'EVENT'})[e.category]||'EVENT',status:e.phase,rsvpCount:e.joinedCount,structured53:true})):[],at:Date.now()}
    if(Array.isArray(r.events)&&S.curApp==='event')C.refresh()
   }).catch(()=>{}).finally(()=>{if(loading53===id)loading53=''})
  }
  const all53=()=>[...(S.events||[]),...(event53.owner===String(S.user?.id)?event53.items:[])]
  window.addEventListener?.('events53',()=>{event53.at=0;if(S.curApp==='event')loadEvents53(true)})
  window.setInterval?.(()=>{if(!document.hidden&&S.curApp==='event'){loadClub();loadEvents53()}},60000);
  function list50(rows,id){
   return rows.map(r=>'<article><span><b>'+C.esc(r.name||'Warga')+'</b><small>'+(r.birthday===club?.today?'Hari ini':r.birthday===club?.tomorrow?'Besok':r.birthday)+'</small></span>'+
    (String(r.id)===id?'<small>Gue</small>':'<button data-open-post-office data-peer="'+C.esc(r.id)+'">Surat</button><button data-open-gift-studio data-peer="'+C.esc(r.id)+'">Kado</button>')+'</article>').join('');
  }

  // Komponen Terpadu Time Capsule (dipakai oleh Kalender & Museum)
  function renderCapsuleForm(prefix) {
    var minDate = getFutureDateStr(1);
    return (
      '<div class="grp" style="margin-bottom:14px">' +
        '<div class="rw"><div><b>Kapsul waktu</b><small>Tulis pesan privat untuk diri lu. Kapsul bisa dibuka pukul 09.00 WIB pada tanggal pilihan.</small></div></div>' +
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

  let offset42=0, selected55=null, calendarOwner55='';
  const epoch55=t=>!t?0:Number.isFinite(Number(t))?Number(t)*(Number(t)<1e11?1000:1):Date.parse(t)||0;
  const onDay55=(e,at)=>e&&!e.cancelled&&!/draft|cancel/i.test(e.status||'')&&epoch55(e.startsAt)>0&&
    epoch55(e.startsAt)<at+86400000&&(e.endsAt?epoch55(e.endsAt)>at:epoch55(e.startsAt)>=at);
  function dayContent55(at,date,winter,people,owner){
    const rows=people.filter(r=>r.birthday===date);
    const events=all53().filter(e=>onDay55(e,at));
    const ended=e=>/ended|closed|archived|completed/i.test(e.status||e.phase||'')||Boolean(epoch55(e.endsAt)&&epoch55(e.endsAt)<=Date.now());
    return list50(rows,owner)+events.map(v=>{
      const action=v.structured53?'<button data-open-event-center data-focus-event="'+C.esc(v.id)+'">'+(v.joined&&v.phase==='upcoming'?'Kelola RSVP':'Detail')+'</button>':
        '<button data-act="kl-rsvp" data-id="'+C.esc(v.id)+'"'+(v.joined||ended(v)?' disabled':'')+'>'+(ended(v)?'Selesai':v.joined?'Terdaftar':'Ikut acara')+'</button>';
      return '<article><span><b>'+C.esc(v.title)+'</b><small class="agendaMeta54">'+(ended(v)?'Selesai':v.joined?'RSVP tersimpan':v.phase==='live'?'Sedang berjalan':'Acara Markas')+'</small></span>'+action+'</article>';
    }).join('')+
      (winter?'<article><span><b>December Afterglow</b><small class="agendaMeta54">Musim dingin · Snowman</small></span><button data-w41="snow">Buka</button></article>':'')+
      (!rows.length&&!events.length&&!winter?'<small class="emptyDay54">Tidak ada aksi tambahan untuk tanggal ini.</small>':'');
  }
  document.addEventListener('click',e=>{
    const day=e.target.closest('[data-day42]');
    if(day&&S.curApp==='event'){
      selected55=Number(day.dataset.time53);
      const position=day.dataset.time53;
      C.refresh();
      document.querySelector?.('[data-time53="'+position+'"]')?.focus?.({preventScroll:true});
      return;
    }
    const b=e.target.closest('[data-month42]');
    if(!b||S.curApp!=='event')return;
    offset42=b.dataset.month42==='0'?0:offset42+Number(b.dataset.month42);
    selected55=null;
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
    const row=([m,a,b,title,body])=>'<details><summary><time>'+a+(a===b?'':'–'+b)+' '+months[m-1]+'</time><b>'+title+'</b></summary><p>'+body+'</p>'+
       (['owner','admin','moderator'].includes(S.user?.role)?(Date.UTC(2027,m-1,a,12)>Date.now()+60000&&Date.UTC(2027,m-1,a,12)<Date.now()+90*86400000?'<button data-open-event-center data-preset53="'+C.esc(JSON.stringify({title,description:body,start:'2027-'+String(m).padStart(2,'0')+'-'+String(a).padStart(2,'0')+'T19:00',end:'2027-'+String(m).padStart(2,'0')+'-'+String(b).padStart(2,'0')+'T21:00'}))+'">Siapkan acara ›</button>':'<small>Jadwal resmi dapat dibuat sampai 90 hari sebelumnya.</small>'):'')+'</details>';
    const picked=month?slate46.filter(x=>x[0]===month):slate46.slice(0,1);
    return '<section class="plans46"><div class="heading46"><h3>Ide acara 2027</h3><small>USULAN</small></div><p>Pilih judul untuk lihat aktivitas. Jadwal resmi dan pendaftaran ada di Agenda Markas.</p><div>'+picked.map(row).join('')+'</div><details class="full46"><summary>Lihat 18 ide sepanjang tahun</summary>'+slate46.map(row).join('')+'</details></section>';
  }
  function renderKalender() {
    var u = S.user || {};
    const viewer55=String(u.id||'');
    if(viewer55!==calendarOwner55){calendarOwner55=viewer55;offset42=0;selected55=null;eventFilter='ALL'}
    loadClub();loadEvents53();
    const id50=String(u.id||''),people=club?.owner===id50?club.people:(u.birthday?[{name:u.name,id:id50,birthday:u.birthday}]:[]);
    const now=Date.now();
    const epoch=epoch55;
    const ended=e=>/ended|closed|archived|completed/i.test(e.status||'')||!!epoch(e.endsAt||e.startsAt)&&epoch(e.endsAt||e.startsAt)<now;
    const events=all53().filter(e=>e&&!e.cancelled&&!/draft|cancel/i.test(e.status||''))
      .filter(e=>ended(e)===(eventFilter==='PAST'))
      .sort((a,b)=>((epoch(a.startsAt)||Infinity)-(epoch(b.startsAt)||Infinity))*(eventFilter==='PAST'?-1:1));
    const today=new Date(now+7*3600000),year=today.getUTCFullYear();
    const todayAt55=Date.UTC(year,today.getUTCMonth(),today.getUTCDate())-25200000;
    const focus55=window.calendarFocus55;
    if(focus55){
      window.calendarFocus55=null;
      const md=/^(\d{2})-(\d{2})$/.exec(String(focus55.date||''));
      if(focus55.owner===viewer55&&md){
        const asAt=y=>Date.UTC(y,Number(md[2])-1,Number(md[1]))-25200000;
        const date=new Date(asAt(year)+25200000);
        if(date.getUTCDate()===Number(md[1])&&date.getUTCMonth()===Number(md[2])-1){
          const targetYear=asAt(year)<todayAt55?year+1:year;
          const target=new Date(asAt(targetYear)+25200000);
          if(target.getUTCDate()===Number(md[1])){
            offset42=(targetYear-year)*12+target.getUTCMonth()-today.getUTCMonth();
            selected55=asAt(targetYear);
          }
        }
      }
    }
    const stamps=[[0,1,'Tahun Baru'],[7,17,'Kemerdekaan RI'],[11,25,'Natal']];
    const holidays=[year,year+1].flatMap(y=>stamps.map(([m,d,t])=>[Date.UTC(y,m,d)-7*3600000,t]))
      .filter(([time])=>time+86400000>now).slice(0,2);
    const calendar='<section class="dates4"><small>Tanggal penting · WIB</small>'+holidays.map(([time,t])=>
      '<div><strong>'+t+'</strong><span>'+new Date(time).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',year:'numeric'})+'</span></div>').join('')+'</section>';
    const month=new Date(Date.UTC(year,today.getUTCMonth()+offset42,1));
    const y=month.getUTCFullYear(),m=month.getUTCMonth();
    const selectedAt55=selected55??(offset42===0?todayAt55:null);
    let chosen55='',status55='Pilih tanggal · WIB';
    const cells=Array.from({length:new Date(Date.UTC(y,m+1,0)).getUTCDate()},(_,k)=>{
      const d=k+1,midnight=Date.UTC(y,m,k+1)-25200000;
      const dayEvents=all53().filter(e=>onDay55(e,midnight));
      const names=stamps.filter(([mm,dd])=>mm===m&&dd===d).map(r=>r[2]).concat(dayEvents.map(e=>e.title));
      const birthdays=people.filter(r=>r.birthday===String(d).padStart(2,'0')+'-'+String(m+1).padStart(2,'0'));
      birthdays.forEach(r=>names.push('Ultah · '+r.name));
      const winter=midnight>=Date.parse('2026-12-23T17:00Z')&&midnight<Date.parse('2027-01-01T17:00Z');
      if(winter)names.push('December Afterglow');
      const idea=y===2027?slate46.filter(([mo,a,b])=>mo===m+1&&d>=a&&d<=b):[];
      const marked=names.length;
      idea.forEach(row=>names.push('Usulan · '+row[3]));
      const selected=selectedAt55===midnight;
      if(selected){
        status55=new Date(midnight).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'})+' · '+(names.join(' · ')||'Belum ada agenda tercatat');
        chosen55=dayContent55(midnight,String(d).padStart(2,'0')+'-'+String(m+1).padStart(2,'0'),winter,people,id50);
      }
      return '<button aria-pressed="'+String(selected)+'" data-time53="'+midnight+'" data-date52="'+String(d).padStart(2,'0')+'-'+String(m+1).padStart(2,'0')+'" data-day42="'+d+'" '+(now>=midnight&&now<midnight+86400000?'aria-current="date" ':'')+'data-label="'+C.esc(names.join(' · ')||'Belum ada agenda tercatat')+'" class="'+((birthdays.length?'cake50 ':'')+(marked?'marked ':'')+(idea.length?'idea46 ':'')+(winter?'winter54':''))+'">'+d+(birthdays.length?'<small class="name52">'+C.esc(birthdays[0].name||'Warga')+(birthdays.length>1?' +'+(birthdays.length-1):'')+'</small>':'')+'</button>';
    }).join('');
    const monthGrid='<div class="month42"><div><button data-month42="-1" aria-label="Bulan sebelumnya">‹</button><b>'+month.toLocaleDateString('id-ID',{month:'long',year:'numeric',timeZone:'UTC'})+'</b><button data-month42="0">Hari ini</button><button data-month42="1" aria-label="Bulan berikutnya">›</button></div>'+
    '<div class="days42">'+['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat((month.getUTCDay()+6)%7)+cells+'</div><p role="status">'+C.esc(status55)+'</p><section class="chosen52 party50">'+chosen55+'</section></div>';
    const current50=club?.owner===id50?club:null;
    const soon=people.filter(r=>r.birthday===current50?.today||r.birthday===current50?.tomorrow);
    const month50=people.filter(r=>r.birthday?.slice(-2)===String(m+1).padStart(2,'0')&&!soon.includes(r)&&Number(r.birthday.slice(0,2))<=new Date(Date.UTC(y,m+1,0)).getUTCDate()).sort((a,b)=>a.birthday.localeCompare(b.birthday));
    const today52=soon.filter(r=>r.birthday===current50?.today)
    const todayCard=today52.length?'<section class="party50 now52"><small>HARI INI · WIB</small><h3>Selamat ulang tahun</h3>'+list50(today52,id50)+'</section>':''
    const bdayCelebration='<section class="party50"><small>BIRTHDAY CLUB · WIB</small><h3>Besok &amp; bulan pilihan</h3>'+
      list50([...soon.filter(r=>!today52.includes(r)),...month50],id50)+(soon.length===today52.length&&!month50.length?'<p>'+(current50?'Belum ada ulang tahun lain yang dibagikan.':'Menyinkronkan kalender…')+'</p>':'')+'</section>';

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
      todayCard+monthGrid+bdayCelebration+(y===2026&&m===11||y===2027&&m===0?'<button class="headline42 season42" data-w41="snow"><small>24 DES 2026 — 1 JAN 2027</small>December Afterglow ›</button>':'')+calendar+'<div class="link4"><button data-open-event-center>Acara warga ›</button><button data-open-festival>Kompetisi</button></div>'+
      '<div class="link4"><button data-act="app" data-id="kapsul">Kapsul Waktu · Arsip privat</button></div>'+

      '<div class="grp birth43">' +
        '<div class="rw">' +
          '<div>' +
            '<b>Ulang tahun</b>' +
            '<small>' + (u.birthday ? C.esc(u.birthday) + (current50?.share?' · Dibagikan':' · Privat') : 'Atur kalau ingin dirayakan bersama warga.') + '</small>' +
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
                    (ev.structured53?'<button class="pill" data-open-event-center data-focus-event="'+ev.id+'">'+(ended(ev)?'Lihat hasil':isJoined?'Detail RSVP':'Buka acara')+'</button>':'<button class="pill" style="' + (isJoined ? '' : 'background:#34C759;color:#000;font-weight:800') + '" data-act="kl-rsvp" data-id="' + C.esc(ev.id) + '"' + (ended(ev)||isJoined ? ' disabled' : '') + '>' + (ended(ev)?'Selesai':isJoined?'Terdaftar':'Ikut acara') + '</button>') +
                  '</div>' +
                '</div>'
              );
            }).join('')
          : '<div class="empty43"><b>Belum ada acara di sini</b><button data-open-event-center>Lihat acara warga ↗</button></div>') +
      '</div>'+(y===2027?plans46(m+1):y===2026?plans46(0):'')
    );
  }

  let capsules55=null,capsuleLoading55='',capsuleEpoch55=0;
  function loadCapsules55(force=false){
    const owner=String(S.user?.id||'');
    if(!owner||capsuleLoading55===owner||!force&&capsules55?.owner===owner&&Date.now()-capsules55.at<60000)return;
    capsuleLoading55=owner;
    const version=++capsuleEpoch55;
    Promise.resolve().then(()=>API.get('/api/capsule')).then(data=>{
      if(version!==capsuleEpoch55||String(S.user?.id||'')!==owner||data.owner!==owner)return;
      capsules55={owner,items:Array.isArray(data.items)?data.items:[],at:Date.now()};
      if(S.curApp==='kapsul')paintCapsules55();
    }).catch(()=>{
      if(version!==capsuleEpoch55||String(S.user?.id||'')!==owner)return;
      capsules55={owner,error:true,at:Date.now()};
      if(S.curApp==='kapsul')paintCapsules55();
    }).finally(()=>{if(version===capsuleEpoch55)capsuleLoading55=''});
  }
  function capsuleRows55(){
    const data=capsules55?.owner===String(S.user?.id||'')?capsules55:null;
    if(!data)return '<p aria-live="polite">Memuat arsip privat…</p>';
    if(data.error)return '<p>Arsip belum bisa dibuka.</p><button data-act="tc-retry55">Coba lagi</button>';
    if(!data.items.length)return '<p>Belum ada kapsul. Tulis yang pertama di bawah.</p>';
    return data.items.map(item=>{
      const label=typeof item.unlockDate==='string'?C.esc(item.unlockDate):'';
      return item.ready?'<details><summary>Siap dibuka · '+label+'</summary><p class="paper52">'+C.esc(item.message||'')+'</p></details>':
        '<p>Tersegel sampai '+label+' · 09.00 WIB</p>';
    }).join('');
  }
  function paintCapsules55(){
    const archive=document.querySelector?.('[data-capsules55]');if(archive)archive.innerHTML=capsuleRows55();
  }
  function renderKapsul() {
    loadCapsules55();
    return '<section class="vpanel museum4 capsule55"><div class="cover51"><small>MUSEUM / CUMA LU</small><strong>Kapsul Waktu</strong>Pesan untuk diri lu di masa depan.</div><div class="link4"><button data-act="app" data-id="museum">Kembali ke Museum</button><button data-act="app" data-id="event">Kalender</button></div><h3>Arsip kapsul</h3><div data-capsules55>'+capsuleRows55()+'</div><h3>Segel pesan baru</h3>'+renderCapsuleForm('kl')+'</section>';
  }

  function openBirthdaySheet() {
    const ready=club?.owner===String(S.user?.id);
    C.sheet(
      '<h2>Ulang tahun</h2>' +
      '<p class="sub">Opsional & sukarela. Hadiah tahunan 150 PSC dan 5 Cred otomatis mulai pukul 08.00 WIB. Hadiah yang sudah masuk tahun ini tidak diulang.</p>' +
      '<label>TANGGAL ULANG TAHUN (DD-MM)</label>' +
      '<input id="bd-val" placeholder="contoh: 17-08" maxlength="5" value="' + C.esc((S.user && S.user.birthday) || '') + '">' +
      '<label class="share50"><input type="checkbox" id="share50" '+(!ready?'disabled':club.share?'checked':'')+'> Tampilkan di kalender warga dan rayakan di grup</label>'+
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
        const actor=S.user.id;
        var res = await API.post('/api/profile/birthday', { birthday: val,share:document.getElementById('share50').disabled?undefined:document.getElementById('share50').checked });
        if(actor!==S.user?.id)return;
        club=null;waiting='';generation++;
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
        const actor=String(S.user?.id||'');
        var rRes = await API.post('/api/events/rsvp', { eventId: id });
        if(actor!==String(S.user?.id||''))return;
        if (rRes.events) S.events = rRes.events;
        C.refresh();
        C.notify('PUNKSHIT', 'RSVP Tercatat 🙌', 'Mantap! Nama lo udah masuk daftar peserta event.');
      } catch (err) {
        t.disabled = false;
        C.notify('PUNKSHIT', 'Info Event', err.message);
      }
    } else if (act === 'tc-retry55') {
      loadCapsules55(true);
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
        const actor=String(S.user?.id||'');
        await API.post('/api/capsule', { unlockDate: dt, message: msg });
        if(actor!==String(S.user?.id||''))return;
        if (msgEl) msgEl.value = '';
        capsules55=null;capsuleLoading55='';loadCapsules55(true);
        C.notify('PUNKSHIT', 'Kapsul Terkunci 🔒', 'Sip, pesan masa depan lo dikunci aman sampai ' + dt + '!');
      } catch (err) {
        C.notify('PUNKSHIT', 'Belum Berhasil', err.message);
      } finally {
        t.disabled = false;
      }
    }
  });
})();
