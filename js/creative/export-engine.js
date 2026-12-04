(function(){
  async function image(svg){
    const parser=new DOMParser();

    const doc=parser.parseFromString(
      svg,'image/svg+xml'
    );

    if(doc.querySelector('parsererror')){
      throw new Error('Artwork tidak valid.');
    }

    const root=doc.documentElement;

    root.setAttribute('xmlns','http://www.w3.org/2000/svg');

    const url=URL.createObjectURL(
      new Blob([
        new XMLSerializer().serializeToString(root)
      ],{type:'image/svg+xml'})
    );

    try{
      const img=new Image();
      img.src=url;

      await img.decode();

      return img;
    }finally{
      URL.revokeObjectURL(url);
    }
  }

  function contain(ctx,img,x,y,w,h){
    const ratio=Math.min(
      w/img.naturalWidth,h/img.naturalHeight
    );

    const dw=img.naturalWidth*ratio;
    const dh=img.naturalHeight*ratio;

    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';

    ctx.drawImage(
      img,x+(w-dw)/2,y+(h-dh)/2,dw,dh
    );
  }

  function fitText(ctx,value,x,y,maxWidth,size,
    family,color,weight='400',align='left'){

    let current=size;

    ctx.textAlign=align;
    ctx.textBaseline='alphabetic';
    ctx.fillStyle=color;

    do{
      ctx.font=weight+' '+current+'px '+family;

      if(ctx.measureText(value).width<=maxWidth){
        break;
      }

      current-=1;
    }while(current>14);

    ctx.fillText(value,x,y,maxWidth);
  }

  function text(ctx,value,x,y,size,color,align='left'){
    ctx.font='500 '+size+'px Arial,sans-serif';
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.textBaseline='alphabetic';
    ctx.fillText(value,x,y);
  }

  function download(canvas,name,valid=()=>true){
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>{
        if(!blob){
          reject(new Error('Export PNG gagal.'));
          return;
        }

        if(!valid()){
          reject(new Error('Preview berubah. Coba ulangi export.'));
          return;
        }

        const url=URL.createObjectURL(blob);
        const a=document.createElement('a');

        a.href=url;
        a.download=name+'.png';

        document.body.appendChild(a);
        a.click();
        a.remove();

        setTimeout(()=>URL.revokeObjectURL(url),30000);

        resolve();

      },'image/png');
    });
  }

  window.PunkCreativeExport={
    image,contain,fitText,text,download
  };
})();
