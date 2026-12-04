export function evolutionView(db,uid,item,activity){
  if(item.identity!=='verified')return item;

  const peer=item.partner.id;

  const progress=activity(
    uid,peer,item.streak
  );

  const session=db.prepare(`
    SELECT a_id,b_id,a_ok,b_ok
    FROM spark_journal_sessions
    WHERE pair_id=?
  `).get(item.pairId);

  const participants=session&&
    session.a_id!==session.b_id&&
    [session.a_id,session.b_id].includes(uid)&&
    [session.a_id,session.b_id].includes(peer);

  const active=Boolean(
    participants&&session.a_ok&&session.b_ok
  );

  let memories=null;

  if(active){
    const notes=db.prepare(`
      SELECT COUNT(*) n
      FROM spark_journal_entries
      WHERE pair_id=? AND kind='note'
    `).get(item.pairId).n;

    const capsules=db.prepare(`
      SELECT COUNT(*) n
      FROM spark_journal_entries
      WHERE pair_id=? AND kind='capsule'
    `).get(item.pairId).n;

    const photos=db.prepare(`
      SELECT COUNT(*) n
      FROM spark_journal_photos
      WHERE pair_id=?
    `).get(item.pairId).n;

    memories={notes,capsules,photos};
  }

  const friendship=db.prepare(`
    SELECT status,connected_at
    FROM member_connections
    WHERE a_id=? AND b_id=?
      AND status='accepted'
  `).get(...[uid,peer].sort());

  return {
    ...item,
    evolution:progress.evolution,
    next:progress.next,
    milestones:progress.milestones,
    quests:progress.quests,
    daily:progress.daily,
    weekly:progress.weekly,
    journalActive:active,
    memories,
    friendshipSince:friendship?.connected_at||null
  };
}
