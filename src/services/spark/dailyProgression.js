export function createDailyProgression(db,engine,clock=Date.now){
  function process(event){
    if(!event||!['chat','social'].includes(event.kind)){
      return [];
    }

    const uid=String(event.userId||'');
    const source=String(event.sourceId||'');

    if(!uid||!source)return [];

    const now=clock();
    const day=engine.dayAt(now);

    const accepted=db.prepare(`
      SELECT id,created_at,peer_id
      FROM community_activity_events
      WHERE user_id=? AND kind=?
        AND source_id=? AND day=?
    `).get(uid,event.kind,source,day);

    if(!accepted)return [];

    const results=[];

    for(const p of engine.list(uid)){
      if(p.mine)continue;

      const imported=db.prepare(`
        SELECT imported_at
        FROM spark_v2_pairs
        WHERE id=?
      `).get(p.pairId);

      if(!imported)continue;

      const activity=db.prepare(`
        SELECT
          COALESCE(SUM(kind='chat'),0) AS chats,
          COALESCE(SUM(
            kind='social' AND peer_id=?
          ),0) AS interactions
        FROM community_activity_events
        WHERE user_id=? AND day=?
          AND created_at>=?
          AND created_at<=?
      `).get(
        p.partner.id,
        uid,
        day,
        imported.imported_at,
        now
      );

      if(activity.chats<5||
         activity.interactions<1){
        continue;
      }

      const result=engine.record(uid,p.pairId);

      results.push({
        pairId:p.pairId,
        duplicate:result.duplicate,
        qualified:result.state.qualified
      });
    }

    return results;
  }

  return {process};
}
