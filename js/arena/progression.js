(function(){
  var A=window.PunkArena;
  var C=window.PunkCore;
  var API=window.PunkAPI;
  var S=C.S;

  if(!A || !A.renderArena || A.progressionBound)return;
  A.progressionBound=true;

  var games={
    trivia:'Brain Battle',
    react:'Reaction Rush',
    whack:'Gebuk Siapa?',
    memory:'Adu Ingatan'
  };

  var state={
    tab:'leaderboard',
    game:'trivia',
    period:'daily',
    data:null,
    loading:false,
    error:'',
    request:0,
    owner:''
  };

  function esc(v){
    return C.esc(String(v==null?'':v));
  }

  function identity(){
    return String(S.user && S.user.id || '');
  }

  function num(v){
    return Number(v||0).toLocaleString('id-ID');
  }

  function date(v){
    if(!v)return '-';
    return new Date(v).toLocaleString('id-ID',{
      timeZone:'Asia/Jakarta',
      day:'numeric',month:'short',
      hour:'2-digit',minute:'2-digit'
    });
  }

  function syncOwner(){
    var id=identity();
    if(state.owner!==id){
      state.owner=id;
      state.data=null;
      state.loading=false;
      state.error='';
      state.request++;
    }
  }

  function refresh(){
    if(S.curApp==='arena')C.refresh();
  }

  function button(text,action,value,active){
    return '<button type="button" data-ap="'+action+
      '" data-value="'+esc(value)+
      '" style="border:1px solid '+(active?'#5ce1ff':'#8885')+
      ';background:'+(active?'#5ce1ff22':'transparent')+
      ';color:inherit;border-radius:12px;padding:9px 12px;'+
      'font-size:11px;font-weight:700;cursor:pointer">'+
      esc(text)+'</button>';
  }

  function empty(msg){
    return '<div style="padding:24px;text-align:center;opacity:.65;'+
      'font-size:12px">'+esc(msg)+'</div>';
  }

  async function load(){
    syncOwner();

    var id=++state.request;
    var owner=state.owner;
    var tab=state.tab;

    state.loading=true;
    state.error='';
    state.data=null;
    refresh();

    var endpoint='/api/arena/'+tab;

    if(tab==='leaderboard'){
      endpoint+='?game='+encodeURIComponent(state.game)+
        '&period='+encodeURIComponent(state.period);
    }

    try{
      var data=await API.get(endpoint);

      if(id!==state.request || owner!==identity())return;

      state.data=data;
    }catch(e){
      if(id!==state.request || owner!==identity())return;

      state.error=e.message||'Gagal memuat data.';
    }finally{
      if(id===state.request && owner===identity()){
        state.loading=false;
        refresh();
      }
    }
  }

  function leaderboard(){
    var html='<div style="display:flex;gap:6px;flex-wrap:wrap">';

    Object.keys(games).forEach(function(g){
      html+=button(games[g],'game',g,state.game===g);
    });

    html+='</div><div style="display:flex;gap:6px;margin:12px 0">';

    [['daily','Hari Ini'],['weekly','Minggu Ini'],
      ['all','All-Time']].forEach(function(p){
      html+=button(p[1],'period',p[0],state.period===p[0]);
    });

    html+='</div>';

    if(!state.data)return html;
    var rows=state.data.rows||[];

    if(!rows.length)return html+empty('Belum ada skor tercatat.');

    html+='<small style="opacity:.6">RANK / PLAYER / SCORE</small>';

    rows.forEach(function(r){
      var rank=r.rank===1?'🥇':r.rank===2?'🥈':
        r.rank===3?'🥉':'#'+num(r.rank);

      html+='<div style="display:flex;align-items:center;gap:12px;'+
        'padding:12px 8px;border-bottom:1px solid #8882;'+
        'background:'+(r.isMe?'#5ce1ff12':'transparent')+'">'+
        '<b style="min-width:32px">'+rank+'</b>'+
        '<div style="flex:1;min-width:0;overflow-wrap:anywhere">'+
          '<b>'+esc(r.name||'Member')+
          (r.isMe?' · YOU':'')+'</b>'+
          '<small style="display:block;opacity:.6">'+
          num(r.plays)+' permainan</small>'+
        '</div>'+
        '<b style="color:#5ce1ff">'+num(r.score)+
          (state.game==='react'?' ms':'')+'</b>'+
      '</div>';
    });

    return html;
  }

  function achievements(){
    var data=state.data;
    if(!data)return '';

    var pct=data.total?
      Math.round(data.unlocked/data.total*100):0;

    var html='<div style="padding:12px;background:#8881;'+
      'border-radius:14px;margin-bottom:12px">'+
      '<b>ACHIEVEMENT COLLECTION</b>'+
      '<div style="font-size:22px;font-weight:900;margin:6px 0">'+
      num(data.unlocked)+' / '+num(data.total)+'</div>'+
      '<div style="height:6px;background:#8883;border-radius:8px">'+
      '<div style="height:6px;border-radius:8px;background:#5ce1ff;'+
      'width:'+Math.max(0,Math.min(100,pct))+'%"></div></div></div>';

    html+='<div style="display:grid;grid-template-columns:'+
      'repeat(2,minmax(0,1fr));gap:8px">';

    (data.items||[]).forEach(function(a){
      var progress=Math.min(100,Math.max(0,
        a.target?Math.round(a.progress/a.target*100):0));

      html+='<div style="padding:12px;border-radius:14px;'+
        'border:1px solid '+(a.unlocked?'#5ce1ff66':'#8883')+
        ';background:'+(a.unlocked?'#5ce1ff0d':'#8881')+'">'+
        '<div style="font-size:30px;opacity:'+
          (a.unlocked?'1':'.45')+'">'+esc(a.icon)+'</div>'+
        '<b style="display:block;margin:8px 0;font-size:12px">'+
          esc(a.name)+'</b>'+
        '<small style="opacity:.7">'+
          (a.unlocked?'UNLOCKED':'LOCKED')+'</small>'+
        '<div style="height:4px;background:#8883;'+
          'border-radius:8px;margin:8px 0">'+
          '<div style="height:4px;background:#5ce1ff;'+
          'border-radius:8px;width:'+progress+'%"></div></div>'+
        '<small>'+num(a.progress)+' / '+num(a.target)+'</small>'+
        (a.unlocked?'<small style="display:block;opacity:.6">'+
          esc(date(a.unlockedAt))+'</small>':'')+
      '</div>';
    });

    return html+'</div>';
  }

  function history(){
    var items=state.data && state.data.items||[];

    if(!items.length)return empty('Belum ada riwayat skor.');

    return items.map(function(r){
      return '<div style="display:flex;align-items:center;gap:10px;'+
        'padding:12px 4px;border-bottom:1px solid #8882">'+
        '<span style="font-size:20px">🎮</span>'+
        '<div style="flex:1;min-width:0">'+
          '<b>'+esc(games[r.game]||r.game)+'</b>'+
          '<small style="display:block;opacity:.6">'+
            esc(r.mode)+' · '+esc(date(r.createdAt))+'</small>'+
        '</div>'+
        '<b style="color:#5ce1ff">'+num(r.score)+
          (r.game==='react'?' ms':'')+'</b>'+
      '</div>';
    }).join('');
  }

  function render(){
    syncOwner();

    var html='<section class="grp" style="margin-top:14px;padding:14px">'+
      '<div style="display:flex;align-items:center;justify-content:space-between">'+
        '<div><small style="color:#5ce1ff;font-weight:800">ARENA PROGRESSION</small>'+
        '<h3 style="margin:4px 0 12px">Player Dashboard</h3></div>'+
        button('Refresh','refresh','',false)+
      '</div>'+
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">';

    [['leaderboard','Ranking'],['achievements','Badge'],
      ['history','History']].forEach(function(t){
      html+=button(t[1],'tab',t[0],state.tab===t[0]);
    });

    html+='</div>';

    if(state.tab==='leaderboard')html+=leaderboard();

    if(state.loading){
      html+=empty('Lagi memuat data Arena...');
    }else if(state.error){
      html+=empty(state.error)+button('Coba Lagi','refresh','',false);
    }else if(!state.data){
      html+=button('Muat Dashboard','refresh','',true);
    }else if(state.tab==='achievements'){
      html+=achievements();
    }else if(state.tab==='history'){
      html+=history();
    }

    return html+'</section>';
  }

  var original=A.renderArena;

  A.renderArena=function(){
    return original.apply(A,arguments)+render();
  };

  document.addEventListener('click',function(e){
    var btn=e.target.closest('[data-ap]');
    if(!btn || S.curApp!=='arena')return;

    var act=btn.getAttribute('data-ap');
    var value=btn.getAttribute('data-value');

    if(act==='tab' &&
       ['leaderboard','achievements','history'].includes(value)){
      state.tab=value;
    }else if(act==='game' && games[value]){
      state.game=value;
    }else if(act==='period' &&
      ['daily','weekly','all'].includes(value)){
      state.period=value;
    }else if(act!=='refresh'){
      return;
    }

    load();
  });
})();
