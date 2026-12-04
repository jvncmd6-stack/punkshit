export function initMissionTracking(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS mission_activity_days (
      user_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      day TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY(user_id,kind,day)
    );

    CREATE INDEX IF NOT EXISTS idx_mission_activity_day
      ON mission_activity_days(kind,day);

    CREATE TRIGGER IF NOT EXISTS mission_track_attendance
    AFTER UPDATE OF last_absen ON users
    WHEN NEW.last_absen IS NOT NULL
      AND NEW.last_absen != COALESCE(OLD.last_absen,'')
      AND NEW.last_absen = date('now','+7 hours')
    BEGIN
      INSERT OR IGNORE INTO mission_activity_days
        (user_id,kind,day,created_at)
      VALUES(
        NEW.id,'attendance',NEW.last_absen,
        CAST(strftime('%s','now') AS INTEGER)*1000
      );
    END;

    CREATE TRIGGER IF NOT EXISTS mission_track_arcade
    AFTER UPDATE OF status ON arcade_sessions
    WHEN OLD.status='active'
      AND NEW.status='finished'
    BEGIN
      INSERT OR IGNORE INTO mission_activity_days
        (user_id,kind,day,created_at)
      VALUES(
        NEW.user_id,'arcade',date('now','+7 hours'),
        CAST(strftime('%s','now') AS INTEGER)*1000
      );
    END;
  `);

  // Only backfill attendance dates supported by data.
  db.exec(`
    INSERT OR IGNORE INTO mission_activity_days
      (user_id,kind,day,created_at)
    SELECT id,'attendance',last_absen,
      CAST(strftime('%s','now') AS INTEGER)*1000
    FROM users
    WHERE last_absen BETWEEN
      date('now','+7 hours','-6 days')
      AND date('now','+7 hours')
  `);
}

export function missionPeriod(now=Date.now()){
  const t=new Date(now+7*3600000);

  const day=t.toISOString().slice(0,10);

  t.setUTCDate(
    t.getUTCDate()-((t.getUTCDay()+6)%7)
  );

  return {
    day,
    week:t.toISOString().slice(0,10)
  };
}

export function missionProgress(db,userId,now=Date.now()){
  const {day,week}=missionPeriod(now);

  const rows=db.prepare(`
    SELECT kind,COUNT(*) AS days
    FROM mission_activity_days
    WHERE user_id=?
      AND day BETWEEN ? AND ?
    GROUP BY kind
  `).all(String(userId),week,day);

  const weekly=Object.fromEntries(
    rows.map(r=>[r.kind,r.days])
  );

  const daily=new Set(
    db.prepare(`
      SELECT kind
      FROM mission_activity_days
      WHERE user_id=? AND day=?
    `).all(String(userId),day)
      .map(r=>r.kind)
  );

  return {
    day,week,
    attendanceToday:daily.has('attendance'),
    arcadeToday:daily.has('arcade'),
    attendanceDays:weekly.attendance||0,
    arcadeDays:weekly.arcade||0
  };
}
