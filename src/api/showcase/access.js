export function showcaseAccess(db,owners=[]){
  const ownerIds=new Set(owners.map(String));

  function fail(message,status=400){
    throw Object.assign(new Error(message),{status});
  }

  function member(uid){
    return db.prepare(`
      SELECT id,name,role FROM users
      WHERE id=? AND COALESCE(is_frozen,0)=0
    `).get(uid);
  }

  function guard(uid){
    const user=member(uid);

    if(!user)fail('Akun dibatasi.',403);

    return user;
  }

  function staff(uid){
    const user=guard(uid);

    return user.role==='admin'||ownerIds.has(uid);
  }

  function requireStaff(uid){
    if(!staff(uid))fail('Akses ditolak.',403);
  }

  function blocked(a,b){
    if(a===b)return false;

    for(const table of [
      'connection_blocks',
      'avatar_social_blocks',
      'studio_gift_blocks',
      'post_blocks'
    ]){
      if(!db.prepare(`
        SELECT 1 FROM sqlite_master
        WHERE type='table' AND name=?
      `).get(table))continue;

      if(db.prepare(`
        SELECT 1 FROM ${table}
        WHERE (user_id=? AND blocked_id=?)
           OR (user_id=? AND blocked_id=?)
      `).get(a,b,b,a))return true;
    }

    return false;
  }

  return {fail,member,guard,staff,requireStaff,blocked};
}
