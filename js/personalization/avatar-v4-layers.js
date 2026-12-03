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

  function p(points,c,outline=true){
    return `<polygon points="${points}" fill="${c}"
      ${outline?'stroke="'+O+'" stroke-width="1"':''}/>`;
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

    s+=p(
      '30,18 39,11 49,9 60,12 65,17 54,14 43,16 34,23',
      l,false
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
    const d=shade(c,-28);
    const l=shade(c,24);

    let s=p(
      female
        ?'34,14 62,14 69,23 70,35 65,44 57,50 39,50 31,44 26,35 28,23'
        :'34,14 62,14 69,23 70,36 65,45 60,50 36,50 30,44 26,36 28,23',
      c
    );

    s+=r(29,31,3,8,d);
    s+=r(64,31,3,8,d);
    s+=r(38,46,20,2,d);
    s+=r(37,22,18,3,l);

    for(const x of [35,53]){
      s+=r(x-1,29,10,2,shade(h,-18));

      if(a.expression==='sleepy'){
        s+=r(x,35,8,2,O);
        s+=r(x+2,37,5,1,O);
      }else{
        s+=r(x,32,8,10,O);
        s+=r(x+1,33,6,8,'#fff3e8');
        s+=r(x+3,33,4,8,
          female?'#54758a':'#66524e');
        s+=r(x+4,33,2,5,O);
        s+=r(x+3,34,2,2,'#ffffff');

        if(female)s+=r(x-1,32,2,3,O);
      }
    }

    s+=r(47,41,2,2,d);

    if(female){
      s+=r(31,43,5,2,shade(c,-18));
      s+=r(60,43,5,2,shade(c,-18));
    }

    if(a.expression==='smile'){
      s+=r(44,45,8,2,O);
      s+=r(46,47,4,1,O);
      s+=r(46,45,4,1,'#fff3e8');
    }else{
      s+=r(45,46,6,1,shade(c,-48));
    }

    return s;
  }

  function bottom(a,c,skin){
    const d=shade(c,-25);
    const l=shade(c,22);
    const h=a.bottom;

    let s=p(
      '33,82 63,82 64,101 63,119 51,119 48,98 45,119 33,119',
      skin
    );

    if(['skirt','pleated'].includes(h)){
      s+=p('34,83 62,83 72,104 24,104',c);
      s+=r(35,84,26,3,d);

      for(const x of [32,40,48,56,64]){
        s+=p(`${x},89 ${x+2},89 ${x+3},103 ${x},103`,d,false);
      }

      if(h==='pleated')s+=r(28,101,40,2,l);
      return s;
    }

    const wide=['baggy','wide_leg'].includes(h);
    const end=h==='shorts'?103:119;
    const w=wide?4:0;

    s+=p(
      `32,84 64,84 ${66+w},103 ${65+w},${end} 50,${end} 48,96 46,${end} ${30-w},${end} ${30-w},101`,
      c
    );

    s+=r(34,88,10,3,l);
    s+=r(52,88,10,3,l);
    s+=r(35,93,2,end-96,l);
    s+=r(53,93,2,end-96,l);
    s+=r(34,end-3,11,2,d);
    s+=r(52,end-3,11,2,d);

    if(h==='cargo'){
      s+=p('29,96 40,96 40,108 29,108',d);
      s+=p('56,96 67,96 67,108 56,108',d);
      s+=r(31,97,7,2,l);
      s+=r(58,97,7,2,l);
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

    let s=p('42,47 54,47 54,58 42,58',skin);

    s+=r(43,49,10,3,shade(skin,-30));

    s+=p('23,64 32,64 31,85 26,90 21,86',skin);
    s+=p('64,64 73,64 75,86 70,90 65,85',skin);

    s+=p(
      `38,54 58,54 ${69+wide},59 ${75+wide},66 ${75+wide},${short?72:82} 65,${short?75:84} 61,70 63,${hem} 33,${hem} 35,70 31,${short?75:84} ${21-wide},${short?72:82} ${21-wide},66 ${shoulder-wide},59`,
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

    return s;
  }

  function shoes(a,c){
    let s='';
    const l=shade(c,32);
    const d=shade(c,-27);

    const tall=['boots','high_top'].includes(a.shoes);

    for(const x of [28,50]){
      s+=p(
        `${x+3},${tall?110:116} ${x+15},${tall?110:116} ${x+17},119 ${x+19},121 ${x+19},125 ${x},125 ${x},121`,
        c
      );

      s+=r(x+3,118,12,2,l);
      s+=r(x+2,123,15,2,
        a.shoes==='platform'?'#bbb8b5':d);

      if(a.shoes==='loafers'){
        s+=r(x+4,119,10,2,d);
      }else{
        s+=r(x+6,120,7,1,'#dedbd5');
      }

      if(tall)s+=r(x+5,112,9,2,l);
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
      const female=a.base==='female';

      const skin=color(a.skin,'#f3cfb1');
      const hair=color(a.hairColor,'#24242d');
      const shirt=color(a.topColor,'#eeeae2');
      const pants=color(a.bottomColor,'#292c36');
      const shoe=color(a.shoesColor,'#22242c');

      return [
        hairBack(a,hair),
        bottom(a,pants,skin),
        shoes(a,shoe),
        top(a,shirt,skin,female),
        face(a,skin,hair,female),
        hairFront(a,hair),
        accessory(a)
      ].join('');
    }
  };
})();
