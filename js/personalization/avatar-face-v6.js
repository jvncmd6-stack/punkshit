(function(){
  window.PunkAvatarFaceV6=function(
    a,c,h,female,tools
  ){
    const {shade,path,line,oval}=tools;

    const outline='#302b35';
    const shadow=shade(c,-30);
    const blush=shade(c,-15);
    const iris=female?'#546b78':'#51423b';
    const brow=shade(h,-12);

    let s='';

    // Ears and inner anatomy.
    s+=path(
      'M29 30C20 27 21 42 30 43Z',c
    );

    s+=path(
      'M67 30C76 27 75 42 66 43Z',c
    );

    s+=line(
      'M26 33Q23 37 28 39',
      shadow,.85,.8
    );

    s+=line(
      'M70 33Q73 37 68 39',
      shadow,.85,.8
    );

    // Softer jaw and cheek silhouette.
    const head=female
      ?'M31 15C39 7 57 7 65 15C72 23 70 36 66 43Q59 51 48 52Q37 51 30 43C26 36 24 23 31 15Z'
      :'M31 15C39 7 57 7 65 15C71 23 70 35 66 43L56 50Q48 53 40 50L30 43C26 35 25 23 31 15Z';

    s+=path(head,c);

    s+=line(
      'M30 37Q32 45 41 48',
      shade(c,24),1.4,.6
    );

    s+=oval(34,41,female?4.5:3.2,female?1.9:1.1,blush,female?.55:.17);
    s+=oval(62,41,female?4.5:3.2,female?1.9:1.1,blush,female?.55:.17);

    // Eyebrows.
    s+=line(
      female
        ?'M34 28Q39 25.5 43 28'
        :'M33 28L39 26.5 44 28',
      brow,female?1.25:1.7
    );

    s+=line(
      female
        ?'M53 28Q57 25.5 62 28'
        :'M52 28L57 26.5 63 28',
      brow,female?1.25:1.7
    );

    // Individual eye groups for animation.
    for(const x of [39,57]){
      s+='<g data-avatar-eye="1">';

      if(a.expression==='sleepy'){
        s+=line(
          `M${x-5} 35Q${x} 38 ${x+5} 35`,
          outline,1.4
        );
      }else{
        const height=female?4.2:2.5;

        s+=path(
          `M${x-5.1} 35
          Q${x-4} ${35-height} ${x} ${35-height}
          Q${x+4} ${35-height} ${x+5.1} 35
          Q${x+3} 39 ${x} 39.5
          Q${x-3} 39 ${x-5.1} 35Z`,
          '#fff8f0',false
        );

        s+=oval(
          x+.3,35.1,female?3.1:2.8,
          female?3.5:2.3,
          shade(iris,-20)
        );

        s+=oval(x+.3,female?36:35.5,female?2.6:2.2,female?2.8:1.9,iris);
        s+=oval(x+.4,34.8,female?1.85:1.65,female?2.6:2.1,'#211f29');
        s+=oval(x-.8,female?32.9:33.8,female?1.1:.7,female?1:.65,'#fff');
        s+=oval(x+1.8,37,.5,.5,'#fff',female?.7:.35);

        s+=line(
          `M${x-5.1} 35
          Q${x-4} ${35-height-0.4}
          ${x} ${35-height}
          Q${x+4} ${35-height}
          ${x+5.1} 35`,
          outline,female?1.25:1.05
        );

        s+=line(
          `M${x-3.5} 38.1
          Q${x} 40 ${x+3.5} 38.1`,
          shadow,.65,.8
        );

        if(female){
          s+=line(
            `M${x-4.8} 33.5l-1.6-1.7`,
            outline,.95
          );
        }
      }

      s+='</g>';
    }

    // Minimal nose shading.
    s+=line(
      'M48 35.5Q46.6 39 48.4 40',
      shadow,.8,.75
    );

    s+=oval(
      48.5,40.7,1.4,.6,
      shade(c,18),.65
    );

    // Expression layer.
    s+='<g data-avatar-mouth="1">';

    if(a.expression==='smile'){
      s+=path(
        'M43.5 44Q48 46 52.5 44Q51.5 48 48 48Q44.5 48 43.5 44Z',
        '#9b5d61',false
      );

      s+=line(
        'M45.5 45Q48 46 50.5 45',
        '#fff7ef',1
      );

    }else if(a.expression==='sleepy'){
      s+=line(
        'M46 46Q48 45.5 50 46',
        shade(c,-48),.9
      );

    }else{
      s+=line(
        'M45 45.5Q48 46.8 51 45.5',
        shade(c,-52),.95
      );
    }

    s+='</g>';

    return s;
  };
})();
