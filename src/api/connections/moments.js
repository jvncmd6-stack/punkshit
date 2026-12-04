export function sharedMoments(db,uid,peer){
  const rows=db.prepare(`
    WITH moments AS (
      SELECT 'letter' AS kind,opened_at AS timestamp
      FROM post_letters
      WHERE opened_at IS NOT NULL
        AND (
          (sender_id=? AND recipient_id=?)
          OR
          (sender_id=? AND recipient_id=?)
        )

      UNION ALL

      SELECT 'gift',opened_at
      FROM studio_gift_deliveries
      WHERE opened_at IS NOT NULL
        AND (
          (sender_id=? AND recipient_id=?)
          OR
          (sender_id=? AND recipient_id=?)
        )

      UNION ALL

      SELECT kind,created_at
      FROM avatar_social_sessions
      WHERE status='accepted'
        AND (
          (sender_id=? AND recipient_id=?)
          OR
          (sender_id=? AND recipient_id=?)
        )
    )

    SELECT kind,timestamp FROM moments
    ORDER BY timestamp DESC
    LIMIT 100
  `).all(
    uid,peer,peer,uid,
    uid,peer,peer,uid,
    uid,peer,peer,uid
  );

  return {
    items:rows.map(r=>({
      kind:r.kind,
      timestamp:r.timestamp
    })),
    limited:rows.length===100
  };
}
