const wib55=now=>new Date(now+7*3600000).toISOString();

export function validateCapsule55(unlockDate,message,now=Date.now()){
  if(typeof unlockDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(unlockDate)||
     typeof message!=='string'||message.trim().length<5)return false;
  const dt=new Date(unlockDate+'T00:00:00Z');
  return Number.isFinite(dt.valueOf())&&dt.toISOString().slice(0,10)===unlockDate&&
    unlockDate>wib55(now).slice(0,10);
}

export function capsuleArchive55(db,owner,now=Date.now()){
  const time=wib55(now).slice(0,16);
  const rows=db.prepare('SELECT id, unlock_date AS unlockDate, created_at AS createdAt, message FROM capsules WHERE user_id=? ORDER BY id DESC LIMIT 50').all(String(owner));
  return {owner:String(owner),items:rows.map(({message,...row})=>{
    const ready=row.unlockDate+'T09:00'<=time;
    return ready?{...row,ready,message}:{...row,ready};
  })};
}
