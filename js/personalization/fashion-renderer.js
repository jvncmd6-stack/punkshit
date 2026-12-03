(function(){
  const P=window.PunkPersonalization;

  P.renderFashion=function(layer,a,c){
    const {rect:r,path:p,shade}=c;
    const {skin,hair,shirt,pants,shoe,outline}=c;

    const hl=shade(hair,25);
    const pd=shade(pants,-24);
    const sd=shade(shirt,-25);

    let s='';

    if(layer==='bottom'){
      if(['baggy','wide_leg'].includes(a.bottom)){
        s+=p(
          'M19 63H45V71H46V81H48V86H33V78H31V86H16V81H18V71Z',
          outline
        );
        s+=p('M21 64H31V80H29V84H18V79H20Z',pants);
        s+=p('M33 64H43L44 79H46V84H35V81H33Z',pants);

        s+=r(22,68,6,5,pd);
        s+=r(36,69,6,5,pd);
        s+=r(20,80,8,2,pd);
        s+=r(37,80,8,2,pd);
        s+=r(23,75,2,4,shade(pants,16));
        s+=r(39,76,2,4,shade(pants,16));
      }

      if(['skirt','pleated'].includes(a.bottom)){
        s+=r(22,72,9,12,skin);
        s+=r(33,72,9,12,skin);
        s+=p('M20 62H44L48 76H16Z',outline);
        s+=p('M22 64H42L45 74H19Z',pants);

        if(a.bottom==='pleated'){
          for(let x=22;x<44;x+=5)
            s+=r(x,65,2,9,pd);
        }

        s+=r(22,64,20,2,shade(pants,20));
      }
    }

    if(layer==='top'){
      if(a.top==='varsity'){
        s+=r(14,46,6,12,'#e4e0d4');
        s+=r(44,46,6,12,'#c7c4bc');
        s+=r(21,59,22,3,'#e4e0d4');
        s+=r(31,44,2,16,outline);
        s+=r(24,48,5,6,'#e4e0d4');
        s+=r(25,49,3,4,shirt);

        for(let y=48;y<58;y+=4)
          s+=r(33,y,1,1,'#ddd7ca');
      }

      if(a.top==='cardigan'){
        s+=r(29,44,6,17,'#eee8dc');
        s+=r(22,44,7,18,shirt);
        s+=r(35,44,7,18,shirt);

        for(let y=48;y<61;y+=3){
          s+=r(25,y,1,1,sd);
          s+=r(36,y,1,1,'#d6c4a9');
        }
      }

      if(a.top==='oversized'){
        s+=p('M19 44H45L47 50V64H17V50Z',shirt);
        s+=r(18,61,28,3,sd);
        s+=r(21,48,6,1,shade(shirt,20));
        s+=r(26,51,12,4,'#eee8db');
        s+=r(28,52,8,2,outline);
      }

      if(['striped','flannel'].includes(a.top)){
        for(let y=47;y<61;y+=5)
          s+=r(21,y,22,2,sd);

        if(a.top==='flannel'){
          for(let x=23;x<43;x+=6)
            s+=r(x,46,2,16,sd);
        }
      }

      if(a.top==='crop_jacket'){
        s+=r(21,57,22,6,skin);
        s+=r(29,44,6,13,'#eeeae2');
        s+=r(21,55,8,2,sd);
        s+=r(35,55,8,2,sd);
      }
    }

    if(layer==='hair'){
      if(a.hair==='wolf_cut'){
        s+=p(
          'M15 14H22V7H43V11H49V25H44V33H48V41H40V36H37V18H30V23H23V32H19V41H12V32H16Z',
          hair
        );
        s+=r(20,12,8,2,hl);
        s+=r(37,10,5,2,hl);
        s+=r(15,30,3,6,hl);
      }

      if(a.hair==='mullet'){
        s+=p(
          'M16 12H22V7H43V11H49V19H40V24H34V17H26V20H18V30H15V40H10V30H14Z',
          hair
        );
        s+=r(45,28,7,14,hair);
        s+=r(23,10,15,2,hl);
      }

      if(a.hair==='curtain'){
        s+=p('M15 13H29V20H24V25H18V28H14Z',hair);
        s+=p('M35 12H48V28H43V23H38V19H35Z',hair);
        s+=r(22,12,5,2,hl);
        s+=r(38,12,5,2,hl);
      }

      if(a.hair==='wavy'){
        for(const x of [12,44]){
          s+=p(
            `M${x} 18h7v12h3v8h-3v8h2v10h-8v-9h-3v-9h3v-8h-1Z`,
            hair
          );
          s+=r(x+2,31,2,7,hl);
        }
      }

      if(a.hair==='bob'){
        s+=r(13,15,9,24,hair);
        s+=r(42,15,9,24,hair);
        s+=r(16,18,2,16,hl);
        s+=r(45,18,2,16,hl);
      }

      if(a.hair==='ponytail'){
        s+=p(
          'M45 12H53V17H57V35H54V48H47V35H49V24H45Z',
          hair
        );
        s+=r(47,14,5,3,'#bd777c');
        s+=r(51,23,2,13,hl);
      }

      if(a.hair==='twintail'){
        s+=r(8,18,9,24,hair);
        s+=r(47,18,9,24,hair);
        s+=r(10,18,7,3,'#c9959b');
        s+=r(47,18,7,3,'#c9959b');
        s+=r(11,24,2,13,hl);
        s+=r(51,24,2,13,hl);
      }
    }

    if(layer==='accessory'){
      if(a.accessory==='beanie'){
        s+=p('M15 15V8H20V4H44V8H49V19H15Z',outline);
        s+=p('M17 15V9H22V6H42V9H47V17H17Z','#526078');
        s+=r(16,16,32,6,'#77849b');

        for(const x of [20,26,39])
          s+=r(x,17,3,4,'#a3b0c0');
      }

      if(a.accessory==='ribbon'){
        s+=p('M39 10L49 5V15L39 12L30 17V7Z','#b84663');
        s+=r(36,9,6,5,'#ea9bb1');
      }

      if(a.accessory==='chain'){
        s+=p(
          'M24 44L27 49H37L40 44H38L35 47H29L26 44Z',
          '#dfbf6b'
        );
      }

      if(a.accessory==='earrings'){
        s+=r(14,30,2,5,'#e0c477');
        s+=r(48,30,2,5,'#e0c477');
      }

      if(a.accessory==='hairpin'){
        s+=r(17,17,9,2,'#e4adb9');
        s+=r(17,20,7,2,'#e4d5ac');
      }

      if(a.accessory==='round_glasses'){
        s+=`<circle cx="26" cy="28" r="5.5"
          fill="none" stroke="${outline}" stroke-width="1.5"/>
          <circle cx="38" cy="28" r="5.5"
          fill="none" stroke="${outline}" stroke-width="1.5"/>
          <path d="M31.5 28H32.5"
          stroke="${outline}" stroke-width="1.5"/>`;
      }
    }

    if(layer==='shoes'){
      if(a.shoes==='high_top'){
        s+=r(21,80,6,1,'#eeeae2');
        s+=r(37,80,6,1,'#eeeae2');
        s+=r(21,83,6,1,'#eeeae2');
        s+=r(37,83,6,1,'#eeeae2');
      }

      if(a.shoes==='platform'){
        s+=r(17,87,15,3,'#d4d1ca');
        s+=r(33,87,15,3,'#d4d1ca');
      }

      if(a.shoes==='loafers'){
        s+=r(21,84,7,2,shade(shoe,45));
        s+=r(37,84,7,2,shade(shoe,45));
      }
    }

    return s;
  };
})();
