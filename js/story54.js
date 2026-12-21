(()=>{
 const local=/^\/uploads\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:jpe?g|png|webp|gif)(?:\?v=\d+)?$/i;
 const fromTelegram=s=>{
  try{
   const u=new URL(s);
   return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
    ((u.hostname==='t.me'&&u.pathname.startsWith('/i/userpic/'))||/^cdn\d+\.telegram-cdn\.org$/.test(u.hostname))?u.href:'';
  }catch{return ''}
 };
 window.storyAvatar54=(slot,row={},label='')=>{
  const name=label.trim().replace(/^@/,'');
  slot.setAttribute('aria-hidden','true');
  slot.textContent=Array.from(name).slice(0,slot.tagName==='I'?2:1).join('').toUpperCase()||'•';
  if(row.source)return;
  const path=row.authorPhoto||'';
  const cached=typeof path==='string'&&local.test(path)?window.PunkAPI?.assetUrl(path):'';
  const direct=row.mine?fromTelegram(row.telegramPhoto):'';
  const sources=[...new Set(/\/pfp-/.test(path)?[direct,cached]:[cached,direct])].filter(Boolean);
  if(!sources.length)return;
  const img=document.createElement('img');img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
  let pos=0;
  img.onload=()=>{img.classList.add('ready54')};
  img.onerror=()=>{img.classList.remove('ready54');if(pos<sources.length)img.src=sources[pos++];else img.remove()};
  slot.append(img);img.src=sources[pos++];
 };
})();
