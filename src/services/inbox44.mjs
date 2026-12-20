// Read-only projection. No message, sender, media or unpublished issue leaves the server.
export function hidden44(db, key, tables=['connection_blocks']){
  const clauses=tables.map(t=>'NOT EXISTS (SELECT 1 FROM '+t+' b WHERE (b.user_id=@me AND b.blocked_id='+key+') OR (b.blocked_id=@me AND b.user_id='+key+'))');
  return clauses.join(' AND ');
}
export function inbox44(db,uid,now=Date.now()){
  const me=String(uid);
  const blocks=hidden44(db,'d.sender_id',['connection_blocks','post_blocks','studio_gift_blocks','avatar_social_blocks']);
  function summary(table,extra=''){
    return db.prepare('SELECT count(*) AS n,max(d.created_at) AS latest FROM '+table+' d WHERE d.recipient_id=@me AND d.opened_at IS NULL AND '+blocks+extra).get({me});
  }
  return {
    owner:me,
    letters:summary('post_letters',' AND NOT EXISTS (SELECT 1 FROM post_archive a WHERE a.user_id=@me AND a.letter_id=d.id)'),
    gifts:summary('studio_gift_deliveries'),
    issue:db.prepare('SELECT id,title,published FROM issues41 WHERE withdrawn=0 AND published<=? ORDER BY published DESC,id DESC LIMIT 1').get(now)||null
  };
}
