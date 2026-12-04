import sharp from 'sharp';

export async function prepareArtwork(buffer){
  const image=sharp(buffer,{
    limitInputPixels:12000000,
    failOn:'error'
  });

  const meta=await image.metadata();

  if(!['jpeg','png','webp'].includes(meta.format)||
     (meta.pages||1)!==1){
    throw Object.assign(
      new Error('Gunakan JPG, PNG atau WebP statis.'),
      {status:400}
    );
  }

  for(const quality of [85,72,60]){
    const result=await image.clone()
      .rotate()
      .resize(1080,1600,{
        fit:'inside',
        withoutEnlargement:true
      })
      .webp({quality})
      .toBuffer();

    if(result.length<=600*1024)return result;
  }

  throw Object.assign(
    new Error('Gambar terlalu besar setelah kompresi.'),
    {status:400}
  );
}
