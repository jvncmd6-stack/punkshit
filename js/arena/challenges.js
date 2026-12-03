(function(){
  var A=window.PunkArena;
  var C=window.PunkCore;
  var API=window.PunkAPI;
  var S=C.S;

  if(!A || !A.renderArena || A.challengeBound)return;
  A.challengeBound=true;

  var st={
    owner:'',open:false,loading:false,error:'',
    data:null,daily:null,members:[],admin:null,
    game:'trivia',mode:'easy',target:'',request:0
  };

  var names={
    trivia:'Brain Battle',
    react:'Reaction Rush',
    whack:'Gebuk Siapa?',
    memory:'Adu Ingatan'
  };

  function esc(v){
    return C.esc(String(v==null?'':v));
  }

  function uid(){
    return String(S.user && S.user.id || '');
  }

  function staff(){
    return ['admin','owner'].includes(S.user && S.user.role);
  }

  function sync(){
    if(st.owner!==uid()){
      Object.assign(st,{
        owner:uid(),open:false,data:null,daily:null,
        members:[],admin:null,error:'',loading:false,
        target:'',request:st.request+1
      });
    }
  }

  function refresh(){
    if(S.curApp==='arena')C.refresh();
  }

  function button(text,act,id){
    return '<button type="button" data-ac="'+act+
      '" data-id="'+esc(id||'')+'" '+
      (st.loading?'disabled ':'')+
      'style="padding:9px 12px;border-radius:10px;'+
      'background:#5ce1ff15;border:1px solid #5ce1ff44;'+
      'color:inherit;font-weight:700">'+esc(text)+'</button>';
  }

  async function load(){
    sync();
    var id=++st.request;
    var owner=uid();

    st.loading=true;
    st.error='';
    refresh();

    try{
      var result=await Promise.all([
        API.get('/api/arena/challenges'),
        API.get('/api/arena/daily-challenge'),
        API.get('/api/arena/challenges/members')
      ]);

      if(id!==st.request || owner!==uid())return;

      st.data=result[0];
      st.daily=result[1];
      st.members=result[2].items||[];

      if(staff()){
        var admin=await API.get('/api/admin/arena/control')
          .catch(function(){return null});

        if(id===st.request && owner===uid())st.admin=admin;
      }
    }catch(e){
      if(id===st.request)st.error=e.message||'Gagal memuat.';
    }finally{
      if(id===st.request && owner===uid()){
        st.loading=false;
        refresh();
      }
    }
  }

  function select(id,options,value){
    return '<select data-ac-field="'+id+
      '" style="width:100%;padding:10px;border-radius:10px;'+
      'background:var(--bg,#222);color:inherit;margin:4px 0">'+
      options.map(function(o){
        return '<option value="'+esc(o.value)+'" '+
          (String(o.value)===String(value)?'selected':'')+
          '>'+esc(o.label)+'</option>';
      }).join('')+'</select>';
  }

  function render(){
    sync();

    var html='<section class="grp" style="padding:14px;margin-top:12px">'+
      '<small style="color:#5ce1ff;font-weight:800">ARENA CHALLENGE</small>'+
      '<h3 style="margin:6px 0">Challenge Board</h3>'+
      '<small style="opacity:.7">Adu skor tanpa taruhan PSC.</small>'+
      '<div style="margin:10px 0">'+
      button(st.open?'Refresh':'Buka Challenge','load')+'</div>';

    if(!st.open)return html+'</section>';

    if(st.error)html+='<p style="color:#ff8181">'+esc(st.error)+'</p>';
    if(st.loading)html+='<small>Lagi memuat...</small>';

    if(st.daily){
      var d=st.daily;
      var pct=Math.max(0,Math.min(100,
        d.target?d.progress/d.target*100:0));

      html+='<div style="padding:12px;background:#8881;'+
        'border-radius:12px;margin:10px 0">'+
        '<small>DAILY CHALLENGE</small>'+
        '<h4>'+esc(d.title)+'</h4>'+
        '<small>'+esc(names[d.game]||d.game)+'</small>'+
        '<div style="height:6px;background:#8883;'+
        'border-radius:10px;margin:10px 0">'+
        '<div style="height:6px;background:#5ce1ff;'+
        'border-radius:10px;width:'+pct+'%"></div></div>'+
        '<b>'+esc(d.progress)+' / '+esc(d.target)+'</b>'+
        (d.done?' · COMPLETE':'')+'</div>';
    }

    if(st.data && st.data.enabled){
      var games=st.data.games||{};
      var modes=games[st.game]||[];

      if(!modes.includes(st.mode))st.mode=modes[0]||'easy';

      html+='<h4>Buat Challenge</h4>'+
        select('target',[{value:'',label:'Pilih member'}]
          .concat(st.members.map(function(m){
            return {value:m.id,label:m.name};
          })),st.target)+
        select('game',Object.keys(games).map(function(g){
          return {value:g,label:names[g]||g};
        }),st.game)+
        select('mode',modes.map(function(m){
          return {value:m,label:m.toUpperCase()};
        }),st.mode)+
        '<div style="margin:8px 0">'+
        button('Kirim Challenge','create')+'</div>';
    }

    var items=st.data && st.data.items||[];

    html+='<h4>Match History & Invitations</h4>';

    if(!items.length)html+='<small>Belum ada challenge.</small>';

    items.forEach(function(c){
      html+='<div style="padding:12px;margin:8px 0;'+
        'background:#8881;border-radius:12px">'+
        '<b>'+esc(c.opponent)+'</b>'+
        '<small style="display:block;opacity:.7">'+
        esc(names[c.game]||c.game)+' · '+esc(c.mode)+'</small>'+
        '<p>'+esc(c.status.toUpperCase())+
        (c.result?' · '+esc(c.result.toUpperCase()):'')+'</p>';

      if(c.status==='active'||c.status==='finished'){
        html+='<p>Skor lu: '+esc(c.myScore??'-')+
          ' | Lawan: '+esc(c.opponentScore??'-')+'</p>';
      }

      if(c.status==='pending'){
        html+='<div style="display:flex;gap:6px">';

        if(c.incoming){
          html+=button('Terima','accept',c.id)+
            button('Tolak','decline',c.id);
        }else{
          html+=button('Batalkan','cancel',c.id);
        }

        html+='</div>';
      }

      html+='</div>';
    });

    if(staff() && st.admin){
      html+='<h4>Arena Control</h4>'+
        '<p>Challenge: '+(st.admin.enabled?'ON':'OFF')+
        ' · Active: '+esc(st.admin.active)+'</p>'+
        button(st.admin.enabled?'Nonaktifkan':'Aktifkan','toggle');
    }

    return html+'</section>';
  }

  var original=A.renderArena;

  A.renderArena=function(){
    return original.apply(A,arguments)+render();
  };

  document.addEventListener('change',function(e){
    var field=e.target.getAttribute('data-ac-field');

    if(['target','game','mode'].includes(field)){
      st[field]=e.target.value;
      if(field==='game')refresh();
    }
  });

  document.addEventListener('click',async function(e){
    var t=e.target.closest('[data-ac]');
    if(!t || st.loading || S.curApp!=='arena')return;

    var act=t.getAttribute('data-ac');
    var id=t.getAttribute('data-id');

    if(act==='load'){
      st.open=true;
      return load();
    }

    var owner=uid();
    st.loading=true;
    st.error='';
    refresh();

    try{
      if(act==='create'){
        if(!st.target)throw new Error('Pilih member dulu cuy.');

        await API.post('/api/arena/challenges/create',{
          recipientId:st.target,game:st.game,mode:st.mode
        });
      }else if(['accept','decline','cancel'].includes(act)){
        await API.post('/api/arena/challenges/respond',{
          id:id,decision:act
        });
      }else if(act==='toggle' && staff() && st.admin){
        await API.post('/api/admin/arena/control',{
          enabled:!st.admin.enabled
        });
      }

      if(owner===uid())await load();

    }catch(err){
      if(owner===uid()){
        st.loading=false;
        st.error=err.message||'Aksi gagal.';
        refresh();
      }
    }
  });
})();
