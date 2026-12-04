import Database from 'better-sqlite3';
import assert from 'node:assert/strict';

import {
  initMissionTracking,
  missionProgress,
  missionPeriod
} from '../src/services/activity/missionTracking.js';

const db=new Database(':memory:');

db.exec(`
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    last_absen TEXT
  );

  CREATE TABLE arcade_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    status TEXT
  );

  INSERT INTO users VALUES('member-a','');
  INSERT INTO users VALUES('member-b','');
`);

initMissionTracking(db);
initMissionTracking(db);

const {day}=missionPeriod();

db.prepare(`
  UPDATE users SET last_absen=? WHERE id=?
`).run(day,'member-a');

assert.equal(
  missionProgress(db,'member-a').attendanceToday,true
);

assert.equal(
  missionProgress(db,'member-b').attendanceToday,false
);

console.log('PASS: Attendance and account isolation');

db.prepare(`
  UPDATE users SET last_absen=? WHERE id=?
`).run(day,'member-a');

assert.equal(
  missionProgress(db,'member-a').attendanceDays,1
);

console.log('PASS: Duplicate attendance protection');

db.exec(`
  INSERT INTO arcade_sessions
  VALUES('session-a','member-a','active');
`);

assert.equal(
  missionProgress(db,'member-a').arcadeToday,false
);

db.exec(`
  UPDATE arcade_sessions
  SET status='finished'
  WHERE id='session-a';
`);

assert.equal(
  missionProgress(db,'member-a').arcadeToday,true
);

db.exec(`
  DELETE FROM arcade_sessions;

  INSERT INTO arcade_sessions
  VALUES('session-b','member-a','active');

  UPDATE arcade_sessions
  SET status='finished'
  WHERE id='session-b';
`);

assert.equal(
  missionProgress(db,'member-a').arcadeDays,1
);

console.log('PASS: Persistent arcade activity');
console.log('PASS: Unique daily progress');

assert.equal(
  missionPeriod(
    Date.parse('2026-12-06T17:00:00Z')
  ).week,
  '2026-12-07'
);

assert.equal(
  missionPeriod(
    Date.parse('2026-12-06T16:59:59Z')
  ).week,
  '2026-11-30'
);

console.log('PASS: WIB weekly reset');

db.close();

console.log('ALL MISSION TRACKING TESTS PASSED');
