(function(){
  const MAX_BYTES=10*1024*1024;
  const MAX_PIXELS=24000000;
  const MAX_EDGE=1800;

  async function decode(file){
    if(!file||![
      'image/jpeg',
      'image/png',
      'image/webp'
    ].includes(file.type)){
      throw new Error('Gunakan foto JPG, PNG, atau WebP.');
    }

    if(file.size>MAX_BYTES){
      throw new Error('Ukuran foto maksimal 10 MB.');
    }

    const url=URL.createObjectURL(file);

    try{
      const img=new Image();
      img.src=url;

      await img.decode();

      const w=img.naturalWidth;
      const h=img.naturalHeight;

      if(!w||!h||w*h>MAX_PIXELS){
        throw new Error('Resolusi foto terlalu besar.');
      }

      const scale=Math.min(1,MAX_EDGE/Math.max(w,h));
      const canvas=document.createElement('canvas');

      canvas.width=Math.max(1,Math.round(w*scale));
      canvas.height=Math.max(1,Math.round(h*scale));

      const ctx=canvas.getContext('2d');

      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';

      ctx.drawImage(
        img,0,0,canvas.width,canvas.height
      );

      return canvas;

    }finally{
      URL.revokeObjectURL(url);
    }
  }

  function cover(ctx,img,x,y,w,h,position={}){
    if(!img)return;

    const iw=img.naturalWidth||img.width;
    const ih=img.naturalHeight||img.height;

    const zoom=Math.max(
      1,Math.min(2.5,Number(position.zoom)||1)
    );

    const ratio=Math.max(w/iw,h/ih)*zoom;

    const dw=iw*ratio;
    const dh=ih*ratio;

    const px=Math.max(
      0,Math.min(1,Number(position.x??.5))
    );

    const py=Math.max(
      0,Math.min(1,Number(position.y??.5))
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(x,y,w,h);
    ctx.clip();

    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';

    ctx.drawImage(
      img,
      x-(dw-w)*px,
      y-(dh-h)*py,
      dw,dh
    );

    ctx.restore();
  }

  window.PunkTemplateImages={decode,cover};
})();
