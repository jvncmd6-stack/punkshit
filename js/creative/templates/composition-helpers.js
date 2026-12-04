(function(){
  const X=window.PunkCreativeExport;
  const I=window.PunkTemplateImages;

  function rect(ctx,x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }

  function text(ctx,v,x,y,size,color,options={}){
    ctx.fillStyle=color;
    ctx.textAlign=options.align||'left';
    ctx.textBaseline='alphabetic';

    ctx.font=[
      options.weight||'500',
      size+'px',
      options.font||'Arial,sans-serif'
    ].join(' ');

    ctx.fillText(String(v||''),x,y);
  }

  function fit(ctx,v,x,y,w,size,color,options={}){
    X.fitText(
      ctx,String(v||''),x,y,w,size,
      options.font||'Arial,sans-serif',
      color,
      options.weight||'500',
      options.align||'left'
    );
  }

  function photo(ctx,s,index,x,y,w,h,options={}){
    const img=s.images[index];

    rect(
      ctx,x,y,w,h,
      options.bg||s.accent
    );

    if(img){
      ctx.save();

      if(options.mono){
        ctx.filter='grayscale(1) contrast(1.03)';
      }

      I.cover(
        ctx,img,x,y,w,h,
        s.positions[index]
      );

      ctx.restore();

    }else if(s.placeholders){
      ctx.save();

      ctx.globalAlpha=.35;

      const cx=x+w/2;
      const cy=y+h/2;
      const size=Math.min(w,h)*.16;

      ctx.strokeStyle=s.ink;
      ctx.lineWidth=2;

      ctx.strokeRect(
        cx-size,cy-size,
        size*2,size*1.6
      );

      ctx.beginPath();
      ctx.arc(
        cx+size*.4,cy-size*.5,
        size*.22,0,Math.PI*2
      );

      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx-size,cy+size*.4);
      ctx.lineTo(cx-size*.3,cy-size*.2);
      ctx.lineTo(cx+size*.2,cy+size*.25);
      ctx.lineTo(cx+size,cy-size*.1);
      ctx.stroke();

      ctx.restore();
    }
  }

  function footer(ctx,W,H,s,label){
    fit(
      ctx,s.subtitle||label,
      W*.055,H*.956,W*.88,W*.023,
      s.ink
    );

    if(s.brand){
      text(
        ctx,'PUNKSHIT.OS',
        W*.945,H*.982,W*.014,s.ink,
        {align:'right'}
      );
    }
  }


  window.PunkCompositionHelpers={
    X,I,rect,text,fit,photo,footer
  };
})();
