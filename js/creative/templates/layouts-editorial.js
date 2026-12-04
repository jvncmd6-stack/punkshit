(function(){
  const {
    X,I,rect,text,fit,photo,footer
  }=window.PunkCompositionHelpers;

  function editorial(ctx,W,H,s){
    const m=W*.055;

    fit(
      ctx,s.title,W/2,H*.105,W*.9,W*.116,
      s.ink,
      {font:'Georgia,serif',align:'center',weight:'700'}
    );

    text(
      ctx,'PERSONAL EDITION',
      m,H*.149,W*.019,s.ink
    );

    text(
      ctx,'VOL. 01',
      W-m,H*.149,W*.019,s.ink,
      {align:'right'}
    );

    photo(
      ctx,s,0,m,H*.18,
      W-m*2,H*.65
    );

    rect(
      ctx,m,H*.72,W*.30,H*.08,s.paper
    );

    fit(
      ctx,s.name,m+W*.018,H*.77,W*.264,
      W*.043,s.ink,
      {font:'Georgia,serif'}
    );

    fit(
      ctx,s.caption,m,H*.89,W*.89,W*.036,
      s.ink,{font:'Georgia,serif'}
    );

    footer(ctx,W,H,s,'THE EDITORIAL');
  }

  function desktop(ctx,W,H,s){
    const g=ctx.createLinearGradient(0,0,W,H);

    g.addColorStop(0,s.paper);
    g.addColorStop(1,s.accent);

    rect(ctx,0,0,W,H,g);

    const x=W*.075;
    const y=H*.12;
    const w=W*.85;
    const h=H*.73;

    rect(ctx,x+10,y+10,w,h,'#1e3c4c30');
    rect(ctx,x,y,w,h,'#e7e8e3');

    ctx.strokeStyle='#6f858b';
    ctx.lineWidth=3;
    ctx.strokeRect(x,y,w,h);

    rect(ctx,x+4,y+4,w-8,H*.047,s.ink);

    fit(
      ctx,s.title,x+18,y+H*.035,w*.72,
      W*.026,'#ffffff',
      {font:'monospace',weight:'700'}
    );

    for(let i=0;i<3;i++){
      const bx=x+w-38-i*39;

      rect(ctx,bx,y+10,29,28,'#d9dcd7');

      text(
        ctx,['×','□','–'][i],
        bx+14,y+31,22,'#334354',
        {align:'center'}
      );
    }

    const gap=W*.018;
    const start=x+W*.035;
    const cellW=(w-W*.07-gap)/2;
    const cellH=h*.34;

    for(let i=0;i<4;i++){
      const col=i%2;
      const row=Math.floor(i/2);

      const px=start+col*(cellW+gap);
      const py=y+H*.071+row*(cellH+gap);

      rect(
        ctx,px-3,py-3,
        cellW+6,cellH+6,'#ffffff'
      );

      photo(
        ctx,s,i,px,py,cellW,cellH,
        {bg:'#c5d3d8'}
      );
    }

    fit(
      ctx,s.name,start,y+h*.92,w-W*.07,
      W*.039,s.ink,
      {font:'monospace',weight:'700'}
    );

    rect(ctx,W*.08,H*.035,W*.045,H*.035,'#d9b45a');
    rect(ctx,W*.08,H*.046,W*.067,H*.043,'#edcf7f');

    text(
      ctx,'PROFILE',
      W*.113,H*.101,W*.016,s.ink,
      {align:'center',font:'monospace'}
    );

    fit(
      ctx,s.caption,W*.08,H*.905,W*.84,
      W*.026,s.ink,{font:'monospace'}
    );

    rect(ctx,0,H*.95,W,H*.05,'#e0e3dd');
    rect(ctx,W*.012,H*.956,W*.19,H*.038,'#a9c6a2');

    text(
      ctx,s.brand?'PUNKSHIT':'START',
      W*.03,H*.982,W*.023,s.ink,
      {font:'monospace',weight:'700'}
    );

    text(
      ctx,'PROFILE SAVED',
      W*.965,H*.982,W*.018,s.ink,
      {font:'monospace',align:'right'}
    );
  }

  function about(ctx,W,H,s){
    const m=W*.05;
    const gap=W*.018;
    const cols=3;
    const rows=4;
    const cw=(W-2*m-gap*(cols-1))/cols;
    const ch=H*.183;
    const labelH=ch*.18;

    fit(
      ctx,s.title,W/2,H*.083,W*.9,W*.063,
      s.ink,
      {font:'Georgia,serif',align:'center'}
    );

    fit(
      ctx,s.name,W/2,H*.12,W*.85,W*.028,
      s.ink,{align:'center'}
    );

    for(let i=0;i<12;i++){
      const x=m+(i%cols)*(cw+gap);
      const y=H*.15+Math.floor(i/cols)*(ch+gap);

      photo(
        ctx,s,i,x,y,cw,ch-labelH,
        {bg:s.accent}
      );

      rect(
        ctx,x,y+ch-labelH,cw,labelH,s.paper
      );

      fit(
        ctx,s.labels[i]||'MEMORY',
        x+cw/2,y+ch-labelH*.28,
        cw*.94,W*.023,s.ink,
        {align:'center',weight:'600'}
      );
    }

    footer(ctx,W,H,s,'GET TO KNOW ME');
  }


  window.PunkEditorialLayouts={
    editorial,desktop,about
  };
})();
