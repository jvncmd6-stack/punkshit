import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {MomentError} from './moments36.js';
const run=promisify(execFile);
export async function encode41(bytes){
 const dir=await mkdtemp(tmpdir()+'/story-');
 try{
  const src=dir+'/raw',out=dir+'/out';
  if(!bytes.length||bytes.length>16*1024*1024)throw Error();
  const hex=bytes.subarray(0,12).toString('hex');
  const fmt=hex.startsWith('ffd8ff')?'jpeg_pipe':hex.startsWith('89504e470d0a1a0a')?'png_pipe':
   hex.startsWith('52494646')&&hex.endsWith('57454250')?'webp_pipe':
   hex.slice(8,16)==='66747970'?'mov':hex.startsWith('1a45dfa3')?'matroska':'';
  if(!fmt)throw Error();
  const video=['mov','matroska'].includes(fmt);
  await writeFile(src,bytes,{mode:0o600});
  const input=['-v','error','-protocol_whitelist','file','-f',fmt,'-i',src];
  const probe=async args=>JSON.parse((await run('ffprobe',[...args,'-show_entries','stream=codec_type,width,height,codec_name:format=duration','-of','json'],{timeout:6000})).stdout);
  const info=await probe(input),v=info.streams.filter(s=>s.codec_type==='video');
  if(v.length!==1||!(v[0].width*v[0].height<=20000000))throw Error();
  if(video&&(!['h264','hevc','vp8','vp9','av1'].includes(v[0].codec_name)||!(+info.format.duration>0&&+info.format.duration<=30.1)))throw Error();
  const n=video?720:1080;
  const filter="scale='min("+n+",iw)':'min("+n+",ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1";
  await run('ffmpeg',['-nostdin','-threads','2',...input,'-map','0:v:0','-map_metadata','-1','-map_chapters','-1','-sn','-dn','-vf',filter,'-threads','2',
   ...(video?['-map','0:a:0?','-t','30','-r','24','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-crf','25','-maxrate','950k','-bufsize','1500k','-c:a','aac','-b:a','80k','-movflags','+faststart','-f','mp4']:['-frames:v','1','-c:v','libwebp','-quality','80','-f','webp']),out],{timeout:45000,killSignal:'SIGKILL'});
  const data=await readFile(out);
  if(!data.length||data.length>(video?4500000:600000))throw Error();
  return {mime:video?'video/mp4':'image/webp',data};
 }catch{throw new MomentError('Media gagal diproses. Coba JPG, PNG, WebP atau video MP4/MOV/WebM maksimal 30 detik dan 16 MB.')}
 finally{await rm(dir,{recursive:true,force:true})}
}
