(function(){
  const {
    X,I,rect,text,fit,photo,footer
  }=window.PunkCompositionHelpers;

  function together(ctx,W,H,s){
    fit(
      ctx,s.title,W/2,H*.12,W*.9,W*.073,
      s.ink,
      {font:'Georgia,serif',align:'center'}
    );

    const w=W*.415;
    const h=H*.49;

    for(let i=0;i<2;i++){
      const x=W*.5+(i===0?-W*.24:W*.24);
      const y=H*.46;

      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(i===0?-.055:.055);

      rect(
        ctx,-w/2+8,-h/2+12,
        w,h,'#182c2520'
      );

      rect(ctx,-w/2,-h/2,w,h,'#fffdf5');

      photo(
        ctx,s,i,-w/2+15,-h/2+15,
        w-30,h*.80
      );

      fit(
        ctx,i===0?s.name:s.partner,
        0,h*.43,w*.86,W*.031,
        '#39473b',
        {align:'center',font:'Georgia,serif'}
      );

      ctx.restore();
    }

    fit(
      ctx,s.caption,W/2,H*.81,W*.85,W*.039,
      s.ink,
      {font:'Georgia,serif',align:'center'}
    );

    if(s.detail){
      fit(
        ctx,s.detail,W/2,H*.875,W*.85,
        W*.027,s.ink,{align:'center'}
      );
    }

    footer(ctx,W,H,s,'SHARED MEMORIES');
  }

  function zine(ctx,W,H,s){
    fit(
      ctx,s.title,W*.05,H*.14,W*.90,W*.155,
      s.ink,{weight:'900'}
    );

    ctx.save();

    ctx.translate(W*.51,H*.48);
    ctx.rotate(-.035);

    rect(
      ctx,-W*.43,-H*.275,
      W*.86,H*.55,'#101d40'
    );

    photo(
      ctx,s,0,-W*.415,-H*.26,
      W*.83,H*.52
    );

    ctx.restore();

    const y=H*.69;

    for(let i=1;i<=2;i++){
      const x=i===1?W*.07:W*.58;

      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(i===1?-.07:.045);

      rect(ctx,-8,-8,W*.365,H*.185,s.accent);

      photo(
        ctx,s,i,0,0,
        W*.35,H*.17
      );

      ctx.restore();
    }

    ctx.save();

    ctx.translate(W*.55,H*.195);
    ctx.rotate(.06);

    rect(ctx,0,0,W*.38,H*.066,s.ink);

    fit(
      ctx,'OFFLINE / ONLINE',
      W*.19,H*.044,W*.34,
      W*.024,s.paper,
      {weight:'900',align:'center'}
    );

    ctx.restore();

    fit(
      ctx,s.name,W*.055,H*.90,W*.89,W*.057,
      s.ink,{weight:'800'}
    );

    footer(ctx,W,H,s,s.caption||'ORIGINAL CIRCLE');
  }

  function film(ctx,W,H,s){
    fit(
      ctx,s.title,W*.08,H*.08,W*.84,W*.046,
      s.ink,{font:'monospace'}
    );

    const x=W*.13;
    const w=W*.74;
    const gap=H*.018;
    const h=H*.25;

    for(let i=0;i<3;i++){
      const y=H*.115+i*(h+gap);

      rect(
        ctx,x-16,y-7,w+32,h+14,'#111210'
      );

      photo(
        ctx,s,i,x,y,w,h,
        {mono:true,bg:'#55554f'}
      );

      text(
        ctx,'0'+(i+1),x+12,y+h-12,
        W*.022,'#ffffff',
        {font:'monospace'}
      );

      for(let j=0;j<7;j++){
        const py=y+j*h/7+4;

        rect(
          ctx,W*.065,py,
          W*.026,h*.063,s.accent
        );

        rect(
          ctx,W*.91,py,
          W*.026,h*.063,s.accent
        );
      }
    }

    fit(
      ctx,s.caption,W*.08,H*.925,W*.84,
      W*.026,s.ink,{font:'monospace'}
    );

    footer(ctx,W,H,s,'FILM COLLECTION');
  }

  function spark(ctx,W,H,s){
    fit(
      ctx,s.title,W/2,H*.11,W*.86,W*.071,
      s.ink,
      {font:'Georgia,serif',align:'center'}
    );

    const g=ctx.createRadialGradient(
      W*.5,H*.37,10,
      W*.5,H*.37,W*.52
    );

    g.addColorStop(0,'#d9bd7e');
    g.addColorStop(.45,s.accent);
    g.addColorStop(1,s.paper);

    rect(ctx,W*.09,H*.17,W*.82,H*.43,g);

    if(s.images[0]){
      X.contain(
        ctx,s.images[0],
        W*.11,H*.19,W*.78,H*.39
      );
    }else{
      ctx.save();

      ctx.translate(W*.5,H*.39);

      const r=Math.min(W,H)*.16;
      ctx.scale(r/100,r/100);

      ctx.fillStyle=s.ink;
      ctx.beginPath();

      ctx.moveTo(0,-110);

      ctx.bezierCurveTo(
        30,-60,-15,-50,45,-20
      );

      ctx.bezierCurveTo(
        100,25,70,95,0,95
      );

      ctx.bezierCurveTo(
        -80,95,-95,20,-40,-35
      );

      ctx.bezierCurveTo(
        -10,-25,-18,-75,0,-110
      );

      ctx.fill();

      ctx.restore();
    }

    fit(
      ctx,s.detail,W/2,H*.71,W*.9,W*.098,
      s.ink,
      {font:'Georgia,serif',align:'center'}
    );

    fit(
      ctx,s.name+' & '+s.partner,
      W/2,H*.79,W*.85,W*.04,
      s.ink,{align:'center'}
    );

    fit(
      ctx,s.caption,W/2,H*.87,W*.85,W*.027,
      s.ink,{align:'center'}
    );

    footer(ctx,W,H,s,'SPARK CHRONICLE');
  }


  window.PunkMemoryLayouts={
    together,zine,film,spark
  };
})();
