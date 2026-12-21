const DAY=86400000;
const staff=new Set(['owner','admin','moderator']);
export function wantedList55(db,user,now=Date.now()){
 return db.prepare(`SELECT w.id,w.author_id AS authorId,w.author_name AS authorName,w.category,w.slots,w.note,
  w.created_at + ${DAY} AS expires,(SELECT count(*) FROM wanted_joins j WHERE j.wanted_id=w.id) AS joined,
  EXISTS(SELECT 1 FROM wanted_joins j WHERE j.wanted_id=w.id AND j.user_id=@user) AS mine
  FROM wanted w WHERE w.created_at>@cutoff ORDER BY w.created_at DESC LIMIT 15`)
  .all({user:String(user),cutoff:now-DAY}).map(r=>({...r,mine:!!r.mine}));
}
export function changeWanted55(db,{kind,id,user,role},now=Date.now()){
 const who=String(user),tx=db.transaction(()=>{
  const post=db.prepare('SELECT author_id,slots,created_at FROM wanted WHERE id=?').get(id);
  if(!post)return {status:404,error:'Ajakan tidak tersedia.'};
  if(kind==='delete'){
   if(String(post.author_id)!==who&&!staff.has(role))return {status:403,error:'Hanya pembuat atau pengurus yang bisa menghapus ajakan.'};
   db.prepare('DELETE FROM wanted_joins WHERE wanted_id=?').run(id);
   db.prepare('DELETE FROM wanted WHERE id=?').run(id);
   return {status:200};
  }
  if(kind!=='join')return {status:400,error:'Aksi tidak tersedia.'};
  if(post.created_at+DAY<=now)return {status:410,error:'Ajakan sudah kedaluwarsa.'};
  if(db.prepare('SELECT 1 FROM wanted_joins WHERE wanted_id=? AND user_id=?').get(id,who))return {status:200};
  const count=db.prepare('SELECT count(*) n FROM wanted_joins WHERE wanted_id=?').get(id).n;
  if(count>=post.slots)return {status:409,error:'Slot sudah penuh.'};
  db.prepare('INSERT INTO wanted_joins(wanted_id,user_id,joined_at) VALUES(?,?,?)').run(id,who,now);
  return {status:200};
 });
 return tx.immediate();
}
