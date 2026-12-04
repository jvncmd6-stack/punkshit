(function(){
  const X=window.PunkCreativeExport;

  const templates=[
    {
      id:'signature',
      name:'Signature',
      desc:'Quiet luxury · Ivory & forest'
    },
    {
      id:'magazine',
      name:'The Cover',
      desc:'Editorial · Fashion magazine'
    },
    {
      id:'desktop',
      name:'Desktop 98',
      desc:'Retro OS · Y2K nostalgia'
    }
  ];

  function rounded(ctx,x,y,w,h,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  }

  function signature(ctx,W,H,img,u,caption,brand){
    ctx.fillStyle='#ece7da';
    ctx.fillRect(0,0,W,H);

    const m=W*.065;

    X.text(ctx,'MEMBER COLLECTION',m,H*.075,W*.021,'#6c7668');

    X.fitText(
      ctx,u.name,m,H*.15,W-m*2,W*.087,
      'Georgia,serif','#293c30'
    );

    const y=H*.21;
    const h=H*.60;

    rounded(ctx,m,y,W-m*2,h,14,'#293d32');

    const gradient=ctx.createRadialGradient(
      W*.53,y+h*.35,10,
      W*.53,y+h*.45,W*.55
    );

    gradient.addColorStop(0,'#6f8975');
    gradient.addColorStop(1,'#293d32');

    rounded(ctx,m+3,y+3,W-m*2-6,h-6,12,gradient);

    ctx.fillStyle='#142b2040';
    ctx.beginPath();
    ctx.ellipse(
      W*.5,y+h*.91,W*.20,H*.018,
      0,0,Math.PI*2
    );
    ctx.fill();

    X.contain(ctx,img,m,y+h*.04,W-m*2,h*.87);

    X.fitText(
      ctx,caption,m,H*.875,W-m*2,W*.038,
      'Georgia,serif','#334d3b','400'
    );

    X.text(
      ctx,u.memberNo||'MEMBER',
      m,H*.945,W*.022,'#697469'
    );

    if(brand){
      X.text(
        ctx,'PUNKSHIT.OS',
        W-m,H*.945,W*.022,'#697469','right'
      );
    }
  }

  function magazine(ctx,W,H,img,u,caption,brand){
    ctx.fillStyle='#d7c4ac';
    ctx.fillRect(0,0,W,H);

    X.fitText(
      ctx,'OFF THE RECORD',W*.5,H*.13,W*.88,
      W*.10,'Georgia,serif','#302c25','700','center'
    );

    X.text(ctx,'THE MEMBER ISSUE',W*.5,H*.17,W*.022,'#5b5146','center');

    const y=H*.22;
    const h=H*.62;

    ctx.fillStyle='#bda88e';
    ctx.fillRect(W*.13,y,W*.74,h);

    ctx.fillStyle='#cbb79c';
    ctx.fillRect(W*.13,y,W*.37,h);

    X.contain(ctx,img,W*.15,y,W*.70,h*.94);

    X.fitText(
      ctx,u.name,W*.065,H*.88,W*.87,W*.083,
      'Georgia,serif','#292722','400'
    );

    X.fitText(
      ctx,caption,W*.07,H*.925,W*.86,W*.024,
      'Arial,sans-serif','#554c41'
    );

    if(brand){
      X.text(
        ctx,'PUNKSHIT EDITORIAL',
        W*.07,H*.97,W*.018,'#665b4d'
      );
    }
  }

  function desktop(ctx,W,H,img,u,caption,brand){
    const bg=ctx.createLinearGradient(0,0,W,H);

    bg.addColorStop(0,'#abd4e1');
    bg.addColorStop(.52,'#c7e3d1');
    bg.addColorStop(1,'#88a5a1');

    ctx.fillStyle=bg;
    ctx.fillRect(0,0,W,H);

    const x=W*.075,y=H*.12,w=W*.85,h=H*.72;

    ctx.fillStyle='#52656455';
    ctx.fillRect(x+12,y+12,w,h);

    ctx.fillStyle='#e8e8e0';
    ctx.fillRect(x,y,w,h);

    ctx.strokeStyle='#666f73';
    ctx.lineWidth=3;
    ctx.strokeRect(x,y,w,h);

    const bar=ctx.createLinearGradient(x,y,x+w,y);

    bar.addColorStop(0,'#263f83');
    bar.addColorStop(1,'#749cbe');

    ctx.fillStyle=bar;
    ctx.fillRect(x+4,y+4,w-8,H*.048);

    X.text(
      ctx,'MEMBER_PROFILE.EXE',
      x+17,y+H*.034,W*.022,'#fff'
    );

    for(let i=0;i<3;i++){
      const bx=x+w-37-i*39;

      ctx.fillStyle='#e8e8e0';
      ctx.fillRect(bx,y+12,29,29);

      ctx.strokeStyle='#798182';
      ctx.lineWidth=1.5;
      ctx.strokeRect(bx,y+12,29,29);

      X.text(
        ctx,['×','□','–'][i],
        bx+14,y+33,22,'#3a4145','center'
      );
    }

    const py=y+H*.075;

    ctx.fillStyle='#b9c8d1';
    ctx.fillRect(x+22,py,w-44,h*.67);

    ctx.strokeStyle='#82999f';
    ctx.lineWidth=2;
    ctx.strokeRect(x+22,py,w-44,h*.67);

    X.contain(ctx,img,x+28,py+10,w-56,h*.64);

    X.fitText(
      ctx,u.name,x+24,y+h*.87,w-48,W*.048,
      'monospace','#263c4d','700'
    );

    X.fitText(
      ctx,caption,x+24,y+h*.94,w-48,W*.024,
      'monospace','#53696e'
    );

    ctx.fillStyle='#d9ddd8';
    ctx.fillRect(0,H*.945,W,H*.055);

    ctx.fillStyle='#9eb69d';
    ctx.fillRect(12,H*.95,W*.19,H*.043);

    X.text(
      ctx,brand?'PUNKSHIT':'START',
      W*.035,H*.98,W*.023,'#324b3c'
    );

    X.text(
      ctx,'PROFILE SAVED',
      W*.95,H*.98,W*.02,'#3f5557','right'
    );
  }

  const layouts={signature,magazine,desktop};

  function draw(canvas,template,img,user,caption,brand,format){
    const formats={
      square:[1080,1080],
      portrait:[1080,1350],
      story:[1080,1920]
    };

    const [W,H]=formats[format]||formats.portrait;

    canvas.width=W;
    canvas.height=H;

    const ctx=canvas.getContext('2d');

    const layout=layouts[template]||signature;

    layout(
      ctx,W,H,img,user,
      String(caption||'').slice(0,60),
      Boolean(brand)
    );
  }

  window.PunkCreativeCards={templates,draw};
})();
