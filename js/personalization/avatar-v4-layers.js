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
      <stop offset="0%" stop-color="${shade(c,20)}"/>
      <stop offset="45%" stop-color="${c}"/>
      <stop offset="100%" stop-color="${shade(c,-24)}"/>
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
      ${outline?`stroke="${O}" stroke-width="0.72"`:''}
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
      rounded(points,outline?3.2:1.5),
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
      'M29 22C33 12 40 10 47 12',
      l,1.8,.65
    );

    s+=line(
      'M34 19C38 14 42 14 45 14',
      shade(c,42),.85,.55
    );

    s+=line(
      'M51 11C58 11 65 15 67 22',
      l,1.4,.65
    );

    s+=line(
      'M31 23Q34 18 37 17',
      shade(c,-15),.7,.6
    );

    s+=line(
      'M57 16Q63 18 65 24',
      shade(c,-19),.8,.6
    );

    s+=p('27,27 32,25 32,35 28,39',d,false);
    s+=p('65,23 69,27 68,35 64,30',d,false);
    if(['long','wavy','wolf_cut'].includes(h)){
      s+=p('25,33 32,35 33,49 29,61 33,73 24,69 22,58',c);
      s+=p('65,32 71,31 70,49 75,65 70,74 63,65 66,49',c);
      s+=line('M27 44Q25 53 28 63',l,1.1,.65);
      s+=line('M69 44Q67 54 70 64',l,1.1,.65);
    }
    return s;
  }
  function face(a,c,h,female){
    return window.PunkAvatarFaceV6(
      a,c,h,female,
      {shade,path,line,oval}
    );
  }

  function bottom(a,c,skin){
    return window.PunkBottomwearV7.render(
      a,c,skin,{path,line,r,p,shade}
    );
  }

  function top(a,c,skin,female){
    return window.PunkFashionArtV7.render(
      a,c,skin,{p,r,path,line,shade},prefix
    );
  }

  function shoes(a,c){
    return window.PunkFootwearV7.render(
      a,c,{path,line,r,shade}
    );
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
            fill="none" stroke="${O}" stroke-width="1.35"/>`;
        }
        s+=line('M46 35Q48.5 33.8 51 35',O,1.15);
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
      const group=(name,art)=>
        '<g data-avatar-part="'+name+'">'+art+'</g>';

      const layers=[
        group('hair-back',hairBack(a,hair)),
        group('lower-body',bottom(a,pants,skin)),
        group('footwear',shoes(a,shoe)),
        group('upper-body',top(a,shirt,skin,female)),
        group('face',face(a,skin,hair,female)),
        group('hair-front',hairFront(a,hair)),
        group('accessory',accessory(a))
      ].join('');

      return '<defs>'+defs.join('')+'</defs>'+layers;
    }
  };
})();
