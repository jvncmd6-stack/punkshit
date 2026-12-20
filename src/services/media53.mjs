import sharp from 'sharp'
import {encode41} from './media41.js'
export async function media53(bytes){
 if(!bytes?.length||bytes.length>10485760)throw Error('Ukuran maksimal 10 MB.')
 const gif=/^GIF8[79]a$/.test(bytes.subarray(0,6).toString())
 if(gif){
  const img=sharp(bytes,{animated:true,limitInputPixels:12000000,failOn:'warning'})
  const meta=await img.metadata()
  if(!meta.pages||meta.pages>120||meta.width*meta.height>12000000)throw Error('GIF terlalu panjang atau besar.')
  const media=await img.resize({width:720,height:720,fit:'inside',withoutEnlargement:true}).gif().toBuffer()
  const thumb=await sharp(media).resize(256,256,{fit:'inside',withoutEnlargement:true}).webp({quality:60}).toBuffer()
  return {mime:'image/gif',media,thumb}
 }
 const result=await encode41(bytes)
 const thumb=result.mime==='image/webp'?await sharp(result.data).resize(256,256,{fit:'inside',withoutEnlargement:true}).webp({quality:60}).toBuffer():null
 return {mime:result.mime,media:result.data,thumb}
}
