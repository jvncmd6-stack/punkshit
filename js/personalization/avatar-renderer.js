(function(){
  const P=window.PunkPersonalization=
    window.PunkPersonalization||{};

  const outline='#252631';

  function color(v,fallback){
    return /^#[0-9a-f]{6}$/i.test(v||'')?v:fallback;
  }

  function shade(c,n){
    return '#'+[1,3,5].map(i=>
      Math.max(0,Math.min(255,
        parseInt(c.slice(i,i+2),16)+n
      )).toString(16).padStart(2,'0')
    ).join('');
  }

  function rect(x,y,w,h,c){
    return `<rect x="${x}" y="${y}" width="${w}"
      height="${h}" fill="${c}"/>`;
  }

  function path(d,c){
    return `<path d="${d}" fill="${c}"/>`;
  }

  P.renderAvatar=function(a={}){
    const female=a.base==='female';
    const skin=color(a.skin,'#f3cfb1');
    const hair=color(a.hairColor,'#24242d');
    const shirt=color(a.topColor,'#eeeae2');
    const pants=color(a.bottomColor,'#292c36');
    const shoe=color(a.shoesColor,'#22242c');

    const sk=shade(skin,-24);
    const hl=shade(hair,23);
    const sd=shade(shirt,-25);
    const pd=shade(pants,-24);

    let s='';

    const fashionContext={
      rect,path,shade,skin,hair,shirt,pants,shoe,outline
    };

    const fashion=layer=>
      P.renderFashion(layer,a,fashionContext);


    // Ground shadow
    s+=`<ellipse cx="32" cy="91" rx="20"
      ry="4" fill="#111827" opacity=".18"/>`;

    // Back hair
    if(a.hair==='long'){
      s+=rect(13,12,38,39,outline);
      s+=rect(15,13,34,36,hair);
      s+=rect(16,25,5,23,hl);
    }

    // Legs
    s+=rect(20,62,24,22,outline);
    s+=rect(22,63,9,20,pants);
    s+=rect(33,63,9,20,pants);
    s+=rect(29,65,2,17,pd);
    s+=rect(40,65,2,17,pd);

    if(a.bottom==='shorts'){
      s+=rect(22,73,9,10,skin);
      s+=rect(33,73,9,10,skin);
    }

    if(a.bottom==='cargo'){
      s+=rect(22,68,6,7,pd);
      s+=rect(36,68,6,7,pd);
    }

    s+=fashion('bottom');

    // Shoes
    const sy=['boots','high_top'].includes(a.shoes)
      ?78:a.shoes==='platform'?81:83;
    s+=rect(17,sy,15,90-sy,outline);
    s+=rect(33,sy,15,90-sy,outline);
    s+=rect(19,sy+1,11,87-sy,shoe);
    s+=rect(35,sy+1,11,87-sy,shoe);
    s+=rect(19,87,11,2,shade(shoe,45));
    s+=rect(35,87,11,2,shade(shoe,45));

    s+=fashion('shoes');

    // Torso
    s+=female
      ?path('M23 42H41V46H44V54H41V59H45V65H19V59H23V54H20V46H23Z',outline)
      :rect(19,42,26,23,outline);
    s+=female
      ?path('M24 43H40V47H42V53H39V59H43V64H21V59H25V53H22V47H24Z',shirt)
      :rect(21,43,22,21,shirt);
    s+=rect(21,59,22,5,sd);

    // Arms
    s+=rect(12,44,9,20,outline);
    s+=rect(43,44,9,20,outline);
    s+=rect(14,45,6,17,skin);
    s+=rect(44,45,6,17,skin);
    s+=rect(14,45,7,8,shirt);
    s+=rect(43,45,7,8,sd);

    if(a.top!=='tee'){
      s+=rect(14,50,6,9,shirt);
      s+=rect(44,50,6,9,sd);
      s+=rect(14,57,6,2,shade(shirt,-40));
      s+=rect(44,57,6,2,shade(shirt,-40));
    }

    // Outfit details
    if(a.top==='hoodie'){
      s+=path('M21 43H43L37 49H27Z',sd);
      s+=rect(27,49,1,8,'#e9e7e1');
      s+=rect(36,49,1,8,'#e9e7e1');
      s+=rect(25,56,14,5,sd);
    }

    if(a.top==='jacket'){
      s+=rect(29,44,6,20,'#d9d7d0');
      s+=rect(31,44,2,20,outline);
      s+=path('M21 43H30L25 52Z',sd);
      s+=path('M43 43H34L39 52Z',sd);
      s+=rect(23,55,5,1,shade(shirt,40));
    }

    if(a.top==='sweater'){
      for(let y=48;y<59;y+=4)
        s+=rect(22,y,20,1,sd);
    }

    s+=fashion('top');

    // Neck
    s+=rect(27,37,10,7,outline);
    s+=rect(29,38,6,6,sk);

    // Head silhouette
    s+=path(
      'M19 8H45V12H49V31H46V38H40V41H24V38H18V31H15V12H19Z',
      outline
    );

    // Face
    s+=path(
      'M20 12H44V15H47V30H44V36H39V39H25V36H20V30H17V15H20Z',
      skin
    );

    s+=rect(43,24,4,8,sk);
    s+=rect(26,37,12,2,sk);
    s+=rect(13,23,4,9,outline);
    s+=rect(14,25,3,5,skin);
    s+=rect(47,23,4,9,outline);
    s+=rect(47,25,3,5,sk);

    // Character-specific facial details
    if(female){
      s+=rect(19,31,5,2,'#e5a2a4');
      s+=rect(40,31,5,2,'#e5a2a4');
      s+=rect(24,36,2,1,shade(skin,-12));
      s+=rect(38,36,2,1,shade(skin,-12));
    }

    // Facial details
    s+=rect(22,22,7,2,shade(hair,12));
    s+=rect(35,22,7,2,shade(hair,12));

    if(a.expression==='sleepy'){
      s+=rect(23,28,6,1,outline);
      s+=rect(35,28,6,1,outline);
    }else{
      s+=rect(23,26,6,4,'#f7f5ef');
      s+=rect(35,26,6,4,'#f7f5ef');
      s+=rect(25,26,3,4,outline);
      s+=rect(37,26,3,4,outline);
      s+=rect(25,26,1,1,'#ffffff');
      s+=rect(37,26,1,1,'#ffffff');
    }

    s+=rect(31,29,2,3,sk);
    s+=rect(20,32,4,1,shade(skin,-12));
    s+=rect(40,32,4,1,shade(skin,-12));

    if(a.expression==='smile'){
      s+=rect(28,33,8,2,'#925a50');
      s+=rect(30,35,4,1,'#925a50');
    }else{
      s+=rect(29,34,6,1,'#925a50');
    }

    if(female && a.expression!=='sleepy'){
      s+=rect(21,25,3,1,outline);
      s+=rect(40,25,3,1,outline);
      s+=rect(22,26,1,3,outline);
      s+=rect(41,26,1,3,outline);
    }

    // Denim seams and clothing folds
    if(a.bottom==='jeans' || a.bottom==='cargo'){
      s+=rect(23,65,5,1,shade(pants,22));
      s+=rect(36,65,5,1,shade(pants,22));
      s+=rect(23,74,1,6,shade(pants,15));
      s+=rect(35,76,4,1,shade(pants,15));
    }

    s+=rect(23,46,3,1,shade(shirt,25));
    s+=rect(38,53,3,2,sd);
    s+=rect(23,57,4,1,sd);

    // Hair layers
    s+=rect(19,7,26,7,outline);
    s+=rect(17,10,30,9,hair);
    s+=rect(20,8,24,5,hair);
    s+=rect(22,9,17,2,hl);

    if(a.hair==='buzz'){
      s+=rect(18,13,28,5,hair);
    }

    if(a.hair==='short'){
      s+=path('M17 14H46V19H26V23H17Z',hair);
    }

    if(a.hair==='middle'){
      s+=path('M17 13H31V18H27V23H19Z',hair);
      s+=path('M33 13H47V23H40V18H33Z',hair);
      s+=rect(30,9,3,9,hl);
    }

    if(a.hair==='messy'){
      s+=path('M15 12H21V6H29V9H35V5H41V9H49V17H45V23H39V17H32V21H26V17H20V25H15Z',hair);
      s+=rect(22,8,5,2,hl);
      s+=rect(35,8,5,2,hl);
    }

    if(a.hair==='long'){
      s+=rect(16,16,6,23,hair);
      s+=rect(42,16,6,23,hair);
      s+=rect(18,21,2,15,hl);
    }

    if(female && a.hair==='long'){
      s+=path('M15 30H21V42H24V49H20V55H16V45H13V34H15Z',hair);
      s+=path('M43 30H49V42H51V51H45V56H42V44H40V35H43Z',hair);
      s+=rect(16,35,2,9,hl);
      s+=rect(45,39,2,8,hl);
    }

    s+=fashion('hair');

    // Accessories
    if(a.accessory==='glasses'){
      s+=`<path d="M20 25H30V31H20ZM34 25H44V31H34ZM30 27H34"
        fill="none" stroke="${outline}" stroke-width="1.5"/>`;
    }

    if(['headphone','studio_headphone'].includes(a.accessory)){
      s+=path('M14 23V10H20V5H44V10H50V23H46V12H42V9H22V12H18V23Z',outline);
      s+=rect(11,22,8,13,outline);
      s+=rect(45,22,8,13,outline);
      s+=rect(13,24,4,9,(a.accessory==='studio_headphone'?'#d2b66c':'#65758b'));
      s+=rect(47,24,4,9,(a.accessory==='studio_headphone'?'#d2b66c':'#65758b'));
    }

    if(a.accessory==='cap'){
      s+=path('M16 18V8H22V4H43V8H48V18Z','#354c78');
      s+=rect(16,17,38,4,outline);
      s+=rect(17,17,36,2,'#5c739a');
    }

    s+=fashion('accessory');

    return `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 96"
      shape-rendering="crispEdges"
      style="display:block;width:100%;height:100%">
      ${s}</svg>`;
  };
})();
