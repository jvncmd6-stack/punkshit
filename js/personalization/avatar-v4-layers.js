(function(){
  const O='#302b35';
  function color(v,fallback){
    return /^#[0-9a-f]{6}$/i.test(v||'')
      ?v:fallback;
  }
  function shade(c,n){
    return '#'+[1,3,5].map(i=>
      Math.max(0,Math.min(255,
        parseInt(c.slice(i,i+2),16)+n
      )).toString(16).padStart(2,'0')
    ).join('');
  }
  function r(x,y,w,h,c){
    return `<rect x="${x}" y="${y}" width="${w}"
      height="${h}" fill="${c}"/>`;
  }
  let renderId=0;
  let prefix='';
  let defs=[];
  let materials=new Map();
  function material(c){
    if(materials.has(c))return materials.get(c);
    const id=prefix+'m'+materials.size;
    materials.set(c,id);
    defs.push(`<linearGradient id="${id}"
      x1="0%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stop-color="${shade(c,26)}"/>
      <stop offset="45%" stop-color="${c}"/>
      <stop offset="100%" stop-color="${shade(c,-29)}"/>
    </linearGradient>`);
    return id;
  }
  function rounded(points,radius=2.5){
    const pts=points.trim().split(/ +/).map(
      pair=>pair.split(',').map(Number)
    );
    const nodes=pts.map((v,i)=>{
      const prev=pts[(i+pts.length-1)%pts.length];
      const next=pts[(i+1)%pts.length];
      const corner=q=>{
        const dx=q[0]-v[0];
        const dy=q[1]-v[1];
        const len=Math.hypot(dx,dy)||1;
        const d=Math.min(radius,len*.25);
        return [
          v[0]+dx/len*d,
          v[1]+dy/len*d
        ].map(n=>n.toFixed(2)).join(' ');
      };
      return {v:v.join(' '),a:corner(prev),b:corner(next)};
    });
    return nodes.map((n,i)=>
      `${i?'L':'M'}${n.a}Q${n.v} ${n.b}`
    ).join('')+'Z';
  }
  function path(d,c,outline=true){
    const fill=/^#[0-9a-f]{6}$/i.test(c)
      ?`url(#${material(c)})`:c;
    return `<path d="${d}" fill="${fill}"
      ${outline?`stroke="${O}" stroke-width="0.9"`:''}
      stroke-linecap="round"
      stroke-linejoin="round"/>`;
  }
  function line(d,c,w=1,opacity=1){
    return `<path d="${d}" fill="none"
      stroke="${c}" stroke-width="${w}"
      stroke-linejoin="round"
      stroke-linecap="round"
      opacity="${opacity}"/>`;
  }
  function oval(x,y,rx,ry,c,opacity=1){
    return `<ellipse cx="${x}" cy="${y}"
      rx="${rx}" ry="${ry}"
      fill="${c}" opacity="${opacity}"/>`;
  }
  function p(points,c,outline=true){
    return path(
      rounded(points,outline?2.5:1.3),
      c,outline
    );
  }
  function hairBack(a,c){
    const h=a.hair;
    const d=shade(c,-30);
    const shapes={
      long:'25,22 71,22 74,78 62,82 49,68 32,81 21,76',
      wavy:'25,19 70,19 73,43 68,53 76,67 70,79 57,74 47,60 36,77 22,79 18,67 25,53',
      bob:'25,18 71,18 74,53 65,61 30,61 22,52',
      wolf_cut:'25,18 71,18 72,45 78,59 66,58 70,71 48,62 25,71 28,59 18,60',
      mullet:'27,19 69,19 72,47 77,64 62,69 33,69 20,63',
      middle:'26,20 70,20 73,51 64,58 32,58 23,51',
      ponytail:'57,15 77,13 83,25 79,47 85,65 73,70 66,53 70,30 58,26',
      twintail:'25,18 13,18 8,32 14,48 9,67 22,73 31,48 65,48 74,73 87,67 82,48 88,32 83,18 71,18'
    };
    return shapes[h]?p(shapes[h],d):'';
  }
  function hairFront(a,c){
    const h=a.hair;
    const l=shade(c,29);
    const d=shade(c,-25);
    const shapes={
      short:'25,34 25,19 32,11 43,7 57,7 68,14 72,24 70,34 61,24 50,22 39,27 29,35',
      middle:'25,35 25,19 35,9 48,6 62,9 71,19 73,36 64,39 58,23 48,15 39,23 31,40',
      long:'24,34 25,17 35,8 48,5 62,8 72,18 73,36 65,44 60,22 49,16 38,24 31,44',
      messy:'25,32 22,19 31,13 33,7 43,10 54,4 68,11 73,22 70,34 63,25 55,28 48,20 39,30 32,26 29,37',
      buzz:'27,27 29,17 38,12 57,12 66,17 69,27 61,23 35,23',
      wolf_cut:'24,32 22,19 31,10 44,6 57,6 72,15 75,29 66,36 60,25 52,30 43,20 34,30 29,45 23,43',
      mullet:'24,30 25,16 37,8 57,6 70,16 72,33 62,28 52,20 43,27 32,24 28,42',
      curtain:'25,37 24,20 35,9 47,6 61,8 71,20 72,37 62,43 57,27 48,15 39,27 32,43',
      wavy:'24,36 22,23 28,13 38,6 51,8 60,5 72,13 75,24 71,39 62,35 60,23 52,19 42,24 37,34 29,41',
      bob:'24,37 24,18 35,8 60,8 72,19 73,39 64,44 60,26 36,26 31,44',
      ponytail:'25,35 25,18 37,8 58,7 70,18 72,35 64,29 56,19 41,24 31,38',
      twintail:'24,35 25,18 36,7 59,7 71,18 73,35 64,38 58,24 50,19 41,25 32,40'
    };
    let s=p(shapes[h]||shapes.messy,c);
    if(h==='buzz'){
      s+=r(35,17,25,2,l);
      return s;
    }
    s+=line(
      'M30 20Q36 11 48 12Q59 9 65 17',
      l,2.1,.8
    );
    s+=line(
      'M34 18Q39 14 44 14',
      shade(c,45),.8,.65
    );
    s+=line(
      'M51 13Q59 13 64 19',
      shade(c,42),1,.7
    );
    s+=p('27,27 32,25 32,35 28,39',d,false);
    s+=p('65,23 69,27 68,35 64,30',d,false);
    if(['long','wavy','wolf_cut'].includes(h)){
      s+=p('25,33 32,35 33,49 29,61 33,73 24,69 22,58',c);
      s+=p('65,32 71,31 70,49 75,65 70,74 63,65 66,49',c);
      s+=r(26,47,2,13,l);
      s+=r(68,47,2,13,l);
    }
    return s;
  }
  function face(a,c,h,female){
    const dark=shade(c,-40);
    const light=shade(c,22);
    const iris=female?'#54758a':'#66524e';
    let s='';
    s+=path(
      'M29 30C20 27 21 43 30 43Z',c
    );
    s+=path(
      'M67 30C76 27 75 43 66 43Z',c
    );
    s+=line('M26 34Q29 33 29 38',dark,.8);
    s+=line('M70 34Q67 33 67 38',dark,.8);
    const head=female
      ?'M32 15Q48 7 64 15Q72 23 68 38Q65 49 48 52Q31 49 28 38Q24 23 32 15Z'
      :'M32 14Q48 7 64 14Q72 23 68 39Q62 51 48 51Q34 51 28 39Q24 23 32 14Z';
    s+=path(head,c);
    s+=line(
      'M31 39Q33 46 42 48',
      light,1.6,.7
    );
    s+=oval(34,42,4,2.1,'#df848b',.23);
    s+=oval(62,42,4,2.1,'#df848b',.23);
    s+=line('M34 28Q39 25 44 28',
      shade(h,-8),1.5);
    s+=line('M52 28Q57 25 62 28',
      shade(h,-8),1.5);
    if(a.expression==='sleepy'){
      s+=line('M34 35Q39 40 44 35',O,1.6);
      s+=line('M52 35Q57 40 62 35',O,1.6);
    }else{
      for(const x of [39,57]){
        s+='<g data-avatar-eye="1">';
        s+=`<ellipse cx="${x}" cy="35"
          rx="5.6" ry="7.1"
          fill="#fff8ef"
          stroke="${O}" stroke-width=".95"/>`;
        s+=oval(x+.6,35.5,3.9,5.5,
          shade(iris,-25));
        s+=oval(x+.6,36.3,3.1,4.2,iris);
        s+=oval(x+.6,35,2.2,3.8,'#201d28');
        s+=oval(x-.8,32.8,1.6,1.7,'#fff');
        s+=oval(x+2.2,38,0.8,0.9,'#fff',.8);
        if(female){
          s+=line(
            `M${x-5} 31q-2 -1 -2 -3`,
            O,1.2
          );
        }
        s+='</g>';
      }
    }
    s+=line('M48 38q-2 3 1 3',
      dark,.8,.8);
    if(a.expression==='smile'){
      s+=path(
        'M43 44Q48 46 53 44Q52 49 48 49Q44 49 43 44Z',
        '#97565a'
      );
      s+=line('M45 45Q48 46 51 45',
        '#fff5ed',1.1);
    }else{
      s+=line('M45 46Q48 47.5 51 46',
        shade(c,-58),.9);
    }
    return s;
  }
  function bottom(a,c,skin){
    const d=shade(c,-26);
    const l=shade(c,22);
    const h=a.bottom;
    // Shared leg anatomy.
    let s=p(
      '33,82 63,82 63,100 62,119 51,119 48,99 45,119 34,119 33,100',
      skin
    );
    if(h==='skirt'){
      s+=p('34,83 62,83 66,94 69,104 27,104 30,94',c);
      s+=r(35,84,26,3,d);
      s+=p('34,89 39,89 35,101 31,101',l,false);
      s+=r(30,101,36,2,d);
      return s;
    }
    if(h==='pleated'){
      s+=p('34,83 62,83 73,103 23,103',c);
      s+=r(35,84,26,3,d);
      for(const x of [34,42,50,58]){
        s+=p(
          `${x},88 ${x+2},88 ${x+4},101 ${x-2},101`,
          d,false
        );
      }
      s+=r(28,100,40,2,l);
      return s;
    }
    const silhouettes={
      jeans:'32,84 64,84 65,100 64,119 51,119 48,98 45,119 32,119 31,100',
      cargo:'31,84 65,84 67,100 66,119 51,119 48,98 45,119 30,119 29,100',
      shorts:'32,84 64,84 65,103 50,103 48,96 46,103 31,103',
      baggy:'31,84 65,84 69,96 68,110 64,119 51,119 48,98 45,119 32,119 28,110 27,96',
      wide_leg:'32,84 64,84 67,98 72,119 51,119 48,98 45,119 24,119 29,98'
    };
    s+=p(silhouettes[h]||silhouettes.jeans,c);
    s+=r(34,85,28,3,d);
    s+=r(47,85,2,9,d);
    for(const x of [35,53]){
      s+=r(x,89,8,2,l);
      if(h!=='shorts'){
        s+=r(x,96,2,15,l);
        s+=r(x-1,115,11,2,d);
      }else{
        s+=r(x-2,100,12,2,l);
      }
    }
    if(h==='cargo'){
      for(const x of [29,56]){
        s+=p(
          `${x},96 ${x+11},96 ${x+11},108 ${x},108`,
          d
        );
        s+=r(x+2,97,7,2,l);
      }
    }
    if(h==='baggy'){
      s+=r(30,108,12,2,d);
      s+=r(54,108,12,2,d);
      s+=r(33,116,11,2,l);
      s+=r(52,116,11,2,l);
    }
    if(h==='wide_leg'){
      s+=p('31,94 34,94 29,116 26,116',l,false);
      s+=p('62,94 65,94 70,116 67,116',d,false);
    }
    return s;
  }
  function top(a,c,skin,female){
    const l=shade(c,26);
    const d=shade(c,-28);
    const short=['tee','striped'].includes(a.top);
    const hem=a.top==='crop_jacket'?77:87;
    const wide=a.top==='oversized'?3:0;
    const shoulder=female?29:27;
    const rightShoulder=96-shoulder;
    const waist=female?4:0;
    let s=p('42,47 54,47 54,58 42,58',skin);
    s+=r(43,49,10,3,shade(skin,-30));
    if(a.top==='crop_jacket'){
      s+=p(
        '37,58 59,58 61,85 35,85',
        '#e3e0da'
      );
    }
    s+=path(
      'M23 64Q28 62 32 66L31 83Q33 87 29 89Q26 93 22 89Q19 86 21 80Z',
      skin
    );
    s+=path(
      'M64 66Q68 62 73 64L75 80Q77 86 74 89Q70 93 67 89Q63 87 65 83Z',
      skin
    );
    s+=line('M25 86l1 3',
      shade(skin,-28),.7);
    s+=line('M71 86l-1 3',
      shade(skin,-28),.7);
    s+=p(
      `38,54 58,54 ${rightShoulder+wide},59 ${75+wide},66 ${75+wide},${short?72:82} 65,${short?75:84} 61,70 ${63-waist},${hem} ${33+waist},${hem} 35,70 31,${short?75:84} ${21-wide},${short?72:82} ${21-wide},66 ${shoulder-wide},59`,
      c
    );
    s+=r(34,62,3,11,l);
    s+=r(60,62,3,11,d);
    s+=r(36,hem-4,24,3,d);
    if(a.top==='hoodie'){
      s+=p('37,54 42,52 48,59 54,52 59,54 54,63 42,63',d);
      s+=r(41,63,2,10,l);
      s+=r(53,63,2,10,l);
      s+=p('39,75 57,75 55,82 41,82',d);
      s+=r(42,76,12,3,c);
    }else if(['jacket','varsity','cardigan','crop_jacket','flannel'].includes(a.top)){
      s+=p(`40,54 48,60 56,54 54,${hem} 42,${hem}`,l);
      s+=r(47,60,2,hem-60,d);
      for(let y=64;y<hem-2;y+=6){
        s+=r(48,y,2,2,'#d7d1c6');
      }
      if(a.top==='varsity'){
        s+=p('29,60 35,64 32,79 23,79',l,false);
        s+=p('61,64 68,60 73,79 64,79',l,false);
      }
      if(a.top==='flannel'){
        for(let y=65;y<hem-3;y+=6){
          s+=r(35,y,8,2,d);
          s+=r(53,y,8,2,d);
        }
      }
      if(a.top==='cardigan'){
        s+=r(37,65,2,hem-68,l);
        s+=r(57,65,2,hem-68,l);
      }
    }else{
      s+=p('40,54 48,59 56,54 53,61 43,61',d);
      if(a.top==='striped'){
        for(let y=64;y<84;y+=6){
          s+=r(36,y,24,3,l);
        }
      }
      if(a.top==='sweater'){
        for(let x=37;x<61;x+=5){
          s+=r(x,65,1,16,l);
        }
      }
    }
    s+=line(
      `M36 66Q38 73 37 ${hem-5}`,
      d,.8,.65
    );
    s+=line(
      `M59 66Q57 73 59 ${hem-5}`,
      d,.8,.65
    );
    s+=line(
      `M39 ${hem-3}Q48 ${hem-1} 57 ${hem-3}`,
      l,.85,.7
    );
    s+=line(
      'M29 62Q33 61 36 58',
      l,1.1,.7
    );
    s+=line(
      'M60 58Q65 61 69 62',
      d,.85,.6
    );
    return s;
  }
  function shoes(a,c){
    let s='';
    const l=shade(c,32);
    const d=shade(c,-27);
    for(const x of [28,50]){
      if(a.shoes==='boots'){
        s+=p(
          `${x+3},109 ${x+15},109 ${x+16},118 ${x+19},120 ${x+19},125 ${x},125 ${x},120`,
          c
        );
        s+=r(x+4,110,10,3,d);
        s+=r(x+5,115,9,2,l);
        s+=r(x+2,122,15,3,d);
        s+=r(x+6,115,2,2,'#c8b39a');
      }else if(a.shoes==='high_top'){
        s+=p(
          `${x+3},112 ${x+15},112 ${x+16},119 ${x+19},121 ${x+19},125 ${x},125 ${x},120`,
          c
        );
        s+=r(x+4,113,10,2,l);
        for(const y of [116,118,120]){
          s+=r(x+6,y,7,1,'#e9e6df');
        }
        s+=r(x+2,123,15,2,'#d4d1cb');
      }else if(a.shoes==='platform'){
        s+=p(
          `${x+3},115 ${x+15},115 ${x+19},119 ${x+19},125 ${x},125 ${x},119`,
          c
        );
        s+=r(x+3,117,12,2,l);
        s+=r(x+1,121,17,4,'#d0ccc6');
        s+=r(x+1,124,17,1,d);
      }else if(a.shoes==='loafers'){
        s+=p(
          `${x+3},117 ${x+15},117 ${x+19},121 ${x+19},125 ${x},125 ${x},121`,
          c
        );
        s+=r(x+4,118,11,3,l);
        s+=r(x+5,119,9,2,d);
        s+=r(x+2,123,15,2,d);
      }else{
        s+=p(
          `${x+3},116 ${x+15},116 ${x+19},121 ${x+19},125 ${x},125 ${x},121`,
          c
        );
        s+=r(x+3,118,12,2,l);
        s+=r(x+6,120,7,1,'#e0ddd7');
        s+=r(x+1,123,17,2,'#d0cdc6');
      }
    }
    return s;
  }
  function accessory(a){
    let s='';
    switch(a.accessory){
      case 'glasses':
      case 'round_glasses':
        for(const x of [32,51]){
          s+=`<rect x="${x}" y="31"
            width="14" height="12"
            rx="${a.accessory==='round_glasses'?5:2}"
            fill="none" stroke="${O}" stroke-width="2"/>`;
        }
        s+=r(46,35,5,2,O);
        break;
      case 'headphone':
      case 'studio_headphone':
        s+=p('23,30 23,17 31,7 65,7 73,17 73,30 69,30 69,19 63,12 33,12 27,19 27,30','#373d4c');
        s+=p('21,28 29,28 29,43 21,43','#69778e');
        s+=p('67,28 75,28 75,43 67,43','#69778e');
        if(a.accessory==='studio_headphone'){
          s+=r(23,31,3,9,'#b5d575');
          s+=r(70,31,3,9,'#b5d575');
        }
        break;
      case 'cap':
        s+=p('24,21 27,10 37,4 58,4 70,11 73,23 51,23 49,28 20,28 17,24','#333b49');
        s+=r(36,10,23,3,'#596777');
        break;
      case 'beanie':
        s+=p('23,24 25,13 34,5 61,5 71,13 73,24','#647187');
        s+=p('22,21 74,21 74,28 22,28','#a6b2c2');
        s+=r(30,23,36,2,'#d1d7df');
        break;
      case 'ribbon':
        s+=p('57,8 71,4 69,13 73,22 57,17 45,22 49,13 45,4','#b85f79');
        s+=r(55,10,6,7,'#e0a4b4');
        break;
      case 'chain':
        s+=p('38,56 42,63 48,66 54,63 58,56 56,56 52,61 48,63 44,61 40,56','#d8b66a',false);
        break;
      case 'earrings':
        s+=r(27,42,3,7,'#e3c47c');
        s+=r(66,42,3,7,'#e3c47c');
        break;
      case 'hairpin':
        s+=p('28,22 40,17 41,20 29,25','#e7c5d8',false);
        break;
    }
    return s;
  }
  window.PunkAvatarV4Layers={
    render(a={}){
      prefix='av5_'+(++renderId)+'_';
      defs=[];
      materials=new Map();
      const female=a.base==='female';
      const skin=color(a.skin,'#f3cfb1');
      const hair=color(a.hairColor,'#24242d');
      const shirt=color(a.topColor,'#eeeae2');
      const pants=color(a.bottomColor,'#292c36');
      const shoe=color(a.shoesColor,'#22242c');
      const layers=[
        hairBack(a,hair),
        bottom(a,pants,skin),
        shoes(a,shoe),
        top(a,shirt,skin,female),
        face(a,skin,hair,female),
        hairFront(a,hair),
        accessory(a)
      ].join('');
      return '<defs>'+defs.join('')+'</defs>'+layers;
    }
  };
})();
